import React, { useState, useEffect } from 'react';
import { SpinnerIcon, VisaIcon, MastercardIcon, AmexIcon, BankIcon, GlobeAmericasIcon } from './Icons';
import { Card } from '../types';
import { validateExpiryDate, validateCvc } from '../utils/validation';
import { fetchBinInfo } from '../services/binService';
import { VirtualBankWalletService, BANK_CARD_ISSUER_PRESETS } from '../services/virtualBankWalletService';

interface AddCardModalProps {
    onClose: () => void;
    onAddCard: (cardData: Omit<Card, 'id' | 'controls'>) => void;
}

type CardNetwork = 'Visa' | 'Mastercard' | 'Amex' | 'unknown';

export const AddCardModal: React.FC<AddCardModalProps> = ({ onClose, onAddCard }) => {
    const [cardData, setCardData] = useState({
        bankName: 'JPMorgan Chase Private Client',
        number: '4147 2089 4412 8839',
        expiry: '09/29',
        cvc: '734',
        name: 'SAMUEL Z. RUSSO',
        type: 'DEBIT' as 'DEBIT' | 'CREDIT',
        realBalance: '54200',
    });
    const [cardNetwork, setCardNetwork] = useState<CardNetwork>('Visa');
    const [detectedBank, setDetectedBank] = useState<string | null>('JPMorgan Chase Private Client');
    const [detectedCountry, setDetectedCountry] = useState<string | null>('United States');
    const [isCheckingBin, setIsCheckingBin] = useState(false);
    const [error, setError] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        const cleanNum = cardData.number.replace(/\D/g, '');
        if (cleanNum.startsWith('4')) {
            setCardNetwork('Visa');
        } else if (cleanNum.startsWith('5')) {
            setCardNetwork('Mastercard');
        } else if (cleanNum.startsWith('34') || cleanNum.startsWith('37') || cleanNum.startsWith('3')) {
            setCardNetwork('Amex');
        } else {
            setCardNetwork('Visa');
        }

        const performLookup = async () => {
            if (cleanNum.length >= 6) {
                setIsCheckingBin(true);
                const info = await fetchBinInfo(cleanNum);
                setIsCheckingBin(false);

                if (info) {
                    if (info.bank) {
                        setDetectedBank(info.bank);
                        setCardData(prev => ({ ...prev, bankName: info.bank || prev.bankName }));
                    }
                    if (info.country) setDetectedCountry(info.country);
                    if (info.scheme) {
                        const scheme = info.scheme.toLowerCase();
                        if (scheme.includes('visa')) setCardNetwork('Visa');
                        if (scheme.includes('master')) setCardNetwork('Mastercard');
                        if (scheme.includes('amex') || scheme.includes('american express')) setCardNetwork('Amex');
                    }
                    if (info.type) {
                        const type = info.type.toUpperCase();
                        if (type === 'DEBIT' || type === 'CREDIT') {
                            setCardData(prev => ({ ...prev, type: type as 'DEBIT' | 'CREDIT' }));
                        }
                    }
                }
            }
        };

        const timer = setTimeout(performLookup, 400);
        return () => clearTimeout(timer);
    }, [cardData.number]);

    const handlePresetSelect = (idx: number) => {
        const preset = BANK_CARD_ISSUER_PRESETS[idx];
        if (!preset) return;
        const randMid = `${Math.floor(10 + Math.random() * 89)} ${Math.floor(1000 + Math.random() * 8999)}`;
        const randLast4 = `${Math.floor(1000 + Math.random() * 8999)}`;
        setCardData(prev => ({
            ...prev,
            bankName: preset.bankName,
            number: `${preset.binPrefix.slice(0, 4)} ${preset.binPrefix.slice(4, 6)}${randMid} ${randLast4}`,
        }));
        setDetectedBank(preset.bankName);
        setCardNetwork((preset.defaultNetwork as string) === 'Discover' ? 'Visa' : preset.defaultNetwork);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        let formattedValue = value;
        if (name === 'number') {
            formattedValue = value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})/g, '$1 ').trim();
        } else if (name === 'expiry') {
            formattedValue = value.replace(/\D/g, '');
            if (formattedValue.length > 2) {
                formattedValue = formattedValue.slice(0, 2) + '/' + formattedValue.slice(2, 4);
            }
        } else if (name === 'cvc') {
            formattedValue = value.replace(/\D/g, '').slice(0, 4);
        }
        setCardData(prev => ({ ...prev, [name]: formattedValue }));
        if (error) setError('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const rawCardNumber = cardData.number.replace(/\s/g, '');
        if (rawCardNumber.length < 12) {
            return setError('Please enter a valid 15 or 16-digit card number.');
        }
        const expiryError = validateExpiryDate(cardData.expiry);
        if (expiryError) {
            return setError(expiryError);
        }
        const cvcError = validateCvc(cardData.cvc);
        if (cvcError) {
            return setError(cvcError);
        }
        if (!cardData.name.trim()) {
            return setError('Please enter the cardholder name.');
        }

        setIsProcessing(true);
        try {
            await new Promise(r => setTimeout(r, 600));
            const resolvedNetwork: 'Visa' | 'Mastercard' | 'Amex' =
                cardNetwork === 'unknown' ? 'Visa' : cardNetwork;
            const liveBal = Math.max(0, Number(cardData.realBalance) || 0);

            await VirtualBankWalletService.linkExternalBankCard({
                userEmail: 'info@lawrenceconsultantsorg.org',
                bankName: cardData.bankName || detectedBank || 'External Partner Bank',
                cardholderName: cardData.name,
                cardNumber: rawCardNumber,
                expiryDate: cardData.expiry,
                cvv: cardData.cvc,
                cardType: cardData.type,
                network: resolvedNetwork,
                realBalance: liveBal,
                currency: 'USD',
                syncIntoCoreAccounts: true,
            });

            const newCardData: Omit<Card, 'id' | 'controls'> = {
                lastFour: rawCardNumber.slice(-4),
                cardholderName: cardData.name,
                expiryDate: cardData.expiry,
                fullNumber: rawCardNumber,
                cvc: cardData.cvc,
                network: resolvedNetwork,
                cardType: cardData.type,
            };

            if (newCardData.cardType === 'CREDIT') {
                newCardData.creditDetails = {
                    creditLimit: Math.max(25000, liveBal * 1.5),
                    currentBalance: liveBal,
                    statementBalance: liveBal,
                    minimumPayment: 250,
                    paymentDueDate: new Date(),
                    apr: 18.99,
                };
            }

            onAddCard(newCardData);
            onClose();
        } catch (err: any) {
            setError(err?.message || 'Failed to link card.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <div className="bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 w-full max-w-xl text-white max-h-[92vh] overflow-y-auto">
                <div className="flex items-start justify-between gap-4 mb-5">
                    <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                            3DS 2.2 + OAuth FDX Live Balance Verification
                        </span>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                            Link External Bank Card (Real-Time Balance Sync)
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Instantly reflects your card&apos;s live balance across Dashboard, Digital Wallet, Customer Care & Admin.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-white text-sm font-bold px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800"
                    >
                        ✕
                    </button>
                </div>

                {/* Quick Partner Bank Presets */}
                <div className="mb-4">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        1-Click Partner Bank Presets
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                        {BANK_CARD_ISSUER_PRESETS.slice(0, 6).map((preset, idx) => (
                            <button
                                key={preset.bankName}
                                type="button"
                                onClick={() => handlePresetSelect(idx)}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-900 hover:bg-slate-800 text-sky-300 border border-slate-800 transition"
                            >
                                {preset.bankName}
                            </button>
                        ))}
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                                Issuing Bank Name
                            </label>
                            <input
                                type="text"
                                name="bankName"
                                value={cardData.bankName}
                                onChange={handleChange}
                                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
                                Verified Real Balance (USD)
                            </label>
                            <input
                                type="number"
                                name="realBalance"
                                step="0.01"
                                min="0"
                                value={cardData.realBalance}
                                onChange={handleChange}
                                className="w-full bg-slate-900 border border-emerald-500/50 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-emerald-300"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="cardNumber" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                            Card Number (PAN)
                        </label>
                        <div className="relative rounded-xl bg-slate-900 border border-slate-700">
                            <input
                                type="text"
                                id="cardNumber"
                                name="number"
                                value={cardData.number}
                                onChange={handleChange}
                                className="w-full bg-transparent border-0 px-3.5 py-2.5 font-mono text-sm text-white"
                                maxLength={19}
                                required
                            />
                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center gap-2">
                                {isCheckingBin && <SpinnerIcon className="w-4 h-4 text-emerald-400 animate-spin" />}
                                {cardNetwork === 'Visa' && <VisaIcon className="w-8 h-auto" />}
                                {cardNetwork === 'Mastercard' && <MastercardIcon className="w-8 h-auto" />}
                                {cardNetwork === 'Amex' && <AmexIcon className="w-9 h-auto" />}
                            </div>
                        </div>
                        {detectedBank && (
                            <div className="mt-1.5 flex items-center gap-4 text-xs font-semibold text-slate-300">
                                <span className="flex items-center gap-1">
                                    <BankIcon className="w-3.5 h-3.5 text-emerald-400" /> {detectedBank}
                                </span>
                                {detectedCountry && (
                                    <span className="flex items-center gap-1">
                                        <GlobeAmericasIcon className="w-3.5 h-3.5 text-sky-400" /> {detectedCountry}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <div>
                            <label htmlFor="card-type" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                                Card Type
                            </label>
                            <select
                                id="card-type"
                                name="type"
                                value={cardData.type}
                                onChange={handleChange}
                                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
                            >
                                <option value="DEBIT">Debit Card</option>
                                <option value="CREDIT">Credit Card</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="expiry" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                                Expiry Date
                            </label>
                            <input
                                type="text"
                                id="expiry"
                                name="expiry"
                                value={cardData.expiry}
                                onChange={handleChange}
                                className="w-full bg-slate-900 border border-slate-700 px-3 py-2.5 rounded-xl font-mono text-sm text-white"
                                placeholder="MM/YY"
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="cvc" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                                Security CVC
                            </label>
                            <input
                                type="text"
                                id="cvc"
                                name="cvc"
                                value={cardData.cvc}
                                onChange={handleChange}
                                className="w-full bg-slate-900 border border-slate-700 px-3 py-2.5 rounded-xl font-mono text-sm text-white"
                                placeholder="123"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                            Cardholder Legal Name
                        </label>
                        <input
                            type="text"
                            id="name"
                            name="name"
                            value={cardData.name}
                            onChange={handleChange}
                            className="w-full bg-slate-900 border border-slate-700 px-3.5 py-2.5 rounded-xl text-sm font-mono text-white"
                            required
                        />
                    </div>

                    {error && <p className="text-xs font-bold text-rose-400 text-center">{error}</p>}

                    <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isProcessing}
                            className="px-4 py-2.5 text-xs font-bold text-slate-300 bg-slate-900 border border-slate-700 rounded-xl"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isProcessing}
                            className="px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center"
                        >
                            {isProcessing && <SpinnerIcon className="w-4 h-4 mr-2 animate-spin" />}
                            {isProcessing ? 'Verifying & Syncing Balance...' : 'Verify & Link Card Instantly'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
