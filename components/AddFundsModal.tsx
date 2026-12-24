import React, { useState } from 'react';
import {
    CheckCircleIcon,
    BankIcon,
    GlobeAmericasIcon,
    WalletIcon,
    ArrowsRightLeftIcon,
    ShieldCheckIcon,
    XIcon,
    ChevronRightIcon,
    BrandLogo,
    ArrowLeftIcon,
} from './Icons';
import { useCurrency } from '../contexts/CurrencyContext';
import {
    OfficialPaymentStrip,
    OfficialPaymentMethodId,
    OFFICIAL_PAYMENT_METHODS,
} from './OfficialPaymentLogos';
import { OfficialPaymentHub, OfficialPaymentResult } from './OfficialPaymentHub';
import { CurrencyFlightTransferVisual } from './CurrencyFlightTransferVisual';

interface AddFundsModalProps {
    onClose: () => void;
    onAddFunds: (
        amount: number,
        source: string,
        type: 'CARD' | 'BANK' | 'PAYPAL' | 'CASHAPP' | 'ZELLE' | 'CRYPTO',
        category?: string,
        sourceDescription?: string,
        referenceId?: string,
        alreadySettledOnServer?: boolean,
    ) => Promise<void>;
}

type MethodType = 'CARD' | 'BANK' | 'PAYPAL' | 'CASHAPP' | 'ZELLE' | 'CRYPTO';

const CLASSIC_SOURCES = [
    { id: 'bank', label: 'Bank Transfer (ACH / FedWire)', type: 'BANK' as MethodType, icon: BankIcon, desc: '1-3 Days • Zero Fee' },
    { id: 'cashapp', label: 'Cash App', type: 'CASHAPP' as MethodType, icon: null, logoDomain: 'cash.app', desc: 'Instant • Connect' },
    { id: 'zelle', label: 'Zelle', type: 'ZELLE' as MethodType, icon: null, logoDomain: 'zellepay.com', desc: 'Instant • Mobile' },
    { id: 'crypto', label: 'Crypto Deposit', type: 'CRYPTO' as MethodType, icon: WalletIcon, desc: 'Network Speed' },
];

export const AddFundsModal: React.FC<AddFundsModalProps> = ({ onClose, onAddFunds }) => {
    const { displayCurrency, getCurrencyInfo } = useCurrency();
    const currencySymbol = getCurrencyInfo(displayCurrency)?.symbol || '$';

    const [step, setStep] = useState<'method' | 'official_sdk' | 'amount' | 'connecting' | 'processing' | 'success'>('method');
    const [selectedOfficialMethod, setSelectedOfficialMethod] = useState<OfficialPaymentMethodId>('apple_pay');
    const [selectedMethod, setSelectedMethod] = useState<typeof CLASSIC_SOURCES[0] | null>(null);
    const [amount, setAmount] = useState('500');
    const [sdkResult, setSdkResult] = useState<OfficialPaymentResult | null>(null);

    const [depositCategory, setDepositCategory] = useState<'Inheritance Funds' | 'Real Estate Proceeds' | 'Pension Allowance' | 'Corporate Salary' | 'Default Deposit'>('Default Deposit');
    const [sourceDescription, setSourceDescription] = useState('');
    const [referenceId, setReferenceId] = useState('');
    const [validationError, setValidationError] = useState('');

    const handleSelectOfficialMethod = (methodId: OfficialPaymentMethodId) => {
        setSelectedOfficialMethod(methodId);
        setValidationError('');
        setStep('official_sdk');
    };

    const handleMethodSelect = (method: typeof CLASSIC_SOURCES[0]) => {
        setSelectedMethod(method);
        setValidationError('');
        setStep('connecting');
    };

    const handleSubmitClassic = () => {
        const val = parseFloat(amount);
        if (!val || val <= 0) {
            setValidationError('Please enter a valid deposit amount.');
            return;
        }

        if (depositCategory !== 'Default Deposit') {
            if (!sourceDescription.trim()) {
                setValidationError('A source description / issuing entity is required.');
                return;
            }
            if (!referenceId.trim()) {
                setValidationError('A documentation reference ID is required.');
                return;
            }
        }

        setValidationError('');
        setStep('processing');
        setTimeout(() => {
            onAddFunds(
                val,
                'Linked Account',
                selectedMethod!.type,
                depositCategory === 'Default Deposit' ? undefined : depositCategory,
                sourceDescription,
                referenceId,
                false,
            );

            try {
                window.dispatchEvent(new CustomEvent('APP_REALTIME_ACTIVITY', {
                    detail: {
                        type: 'deposit',
                        message: `Submitted ${currencySymbol}${val.toLocaleString()} deposit request for Customer Care review`,
                        amount: val,
                        name: 'First Pacific Customer Care Queue',
                        country: 'US Compliance Desk',
                        flag: '🏛️',
                    },
                }));
            } catch (_) {}

            setStep('success');
        }, 1600);
    };

    const handleOfficialSdkSuccess = async (res: OfficialPaymentResult) => {
        const mappedType: MethodType =
            res.method === 'paypal' ? 'PAYPAL' : 'CARD';
        const label =
            res.cardLast4 ? `${res.methodLabel} •••• ${res.cardLast4}` : res.methodLabel;
        setSdkResult(res);

        await onAddFunds(
            res.amount,
            label,
            mappedType,
            depositCategory === 'Default Deposit' ? undefined : depositCategory,
            sourceDescription,
            referenceId || res.referenceNumber,
            true,
        );

        try {
            window.dispatchEvent(new CustomEvent('APP_REALTIME_ACTIVITY', {
                detail: {
                    type: 'deposit',
                    message: `Submitted ${currencySymbol}${res.amount.toLocaleString()} via ${label} for Customer Care verification`,
                    amount: res.amount,
                    name: 'First Pacific Customer Care Queue',
                    country: 'US Compliance Desk',
                    flag: '🏛️',
                },
            }));
        } catch (_) {}

        setStep('success');
    };

    React.useEffect(() => {
        if (step === 'connecting') {
            const timer = setTimeout(() => setStep('amount'), 1200);
            return () => clearTimeout(timer);
        }
    }, [step]);

    const parsedAmount = Math.max(0, parseFloat(amount) || 0);
    const activeOfficialMeta = OFFICIAL_PAYMENT_METHODS.find((m) => m.id === selectedOfficialMethod);

    return (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-[80] p-4 animate-fade-in">
            <div className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] animate-fade-in-up">

                <div className="p-6 border-b border-slate-200 dark:border-white/10 flex justify-between items-center bg-slate-50 dark:bg-slate-800/80">
                    <div className="flex items-center gap-3">
                        {step !== 'method' && step !== 'success' && step !== 'processing' && (
                            <button
                                type="button"
                                onClick={() => setStep('method')}
                                className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                            >
                                <ArrowLeftIcon className="w-4 h-4" />
                            </button>
                        )}
                        <div className="p-2 bg-emerald-500/15 rounded-xl border border-emerald-500/25">
                            <ArrowsRightLeftIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400 rotate-90" />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-zinc-950 dark:text-white tracking-tight">Liquidity Injection</h3>
                            <p className="text-[10px] text-slate-600 dark:text-slate-300 font-bold uppercase tracking-widest mt-0.5">
                                {step === 'official_sdk' ? `${activeOfficialMeta?.name} SDK Rail` : 'First Pacific Inbound Gateway'}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer">
                        <XIcon className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar flex-grow">

                    {step === 'method' && (
                        <div className="space-y-6">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2.5 pl-1">
                                    Official Express SDKs &amp; Global Wallets
                                </p>
                                <OfficialPaymentStrip
                                    onSelectMethod={handleSelectOfficialMethod}
                                />
                            </div>

                            <div className="space-y-2.5">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 pl-1">
                                    Direct Clearing &amp; Institutional Transfers
                                </p>
                                {CLASSIC_SOURCES.map(source => (
                                    <button
                                        key={source.id}
                                        type="button"
                                        onClick={() => handleMethodSelect(source)}
                                        className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 hover:border-primary/40 rounded-2xl transition-all group cursor-pointer"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-11 h-11 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center border border-slate-200 dark:border-white/10 shadow-sm">
                                                {source.logoDomain ? (
                                                    <BrandLogo domain={source.logoDomain} name={source.label} fallback={GlobeAmericasIcon} className="w-7 h-7 object-contain" />
                                                ) : (
                                                    source.icon && <source.icon className="w-5 h-5 text-zinc-950 dark:text-white" />
                                                )}
                                            </div>
                                            <div className="text-left">
                                                <p className="font-bold text-sm text-zinc-950 dark:text-white group-hover:text-primary transition-colors">{source.label}</p>
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold">{source.desc}</p>
                                            </div>
                                        </div>
                                        <ChevronRightIcon className="w-5 h-5 text-slate-500 dark:text-slate-400 group-hover:text-primary transition-transform group-hover:translate-x-1" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 'official_sdk' && (
                        <div className="space-y-5 animate-fade-in">
                            <div className="bg-slate-100 dark:bg-slate-800/80 p-5 rounded-2xl border border-slate-200 dark:border-white/10 text-center">
                                <label className="text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest mb-2 block">
                                    Deposit Amount ({displayCurrency})
                                </label>
                                <div className="relative inline-flex items-center justify-center">
                                    <span className="text-2xl text-slate-700 dark:text-slate-200 font-bold mr-1">{currencySymbol}</span>
                                    <input
                                        type="number"
                                        min="1"
                                        step="any"
                                        value={amount}
                                        onChange={(e) => { setAmount(e.target.value); setValidationError(''); }}
                                        className="bg-transparent text-4xl font-black text-zinc-950 dark:text-white text-center outline-none w-44 tabular-nums"
                                        placeholder="500.00"
                                    />
                                </div>
                            </div>

                            <OfficialPaymentHub
                                amount={parsedAmount}
                                currency={displayCurrency || 'USD'}
                                purpose="First Pacific Instant Liquidity Deposit"
                                mode="deposit"
                                initialMethod={selectedOfficialMethod}
                                depositCategory={depositCategory}
                                sourceDescription={sourceDescription}
                                referenceId={referenceId}
                                onSuccess={handleOfficialSdkSuccess}
                                compact={true}
                            />
                        </div>
                    )}

                    {step === 'connecting' && (
                        <div className="text-center py-12 space-y-6">
                            <div className="relative w-24 h-24 mx-auto">
                                <div className="absolute inset-0 border-4 border-slate-200 dark:border-slate-700 rounded-full"></div>
                                <div className="absolute inset-0 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <ShieldCheckIcon className="w-10 h-10 text-zinc-950 dark:text-white" />
                                </div>
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-zinc-950 dark:text-white">Establishing Secure Link</h3>
                                <p className="text-slate-600 dark:text-slate-300 text-sm mt-2">Connecting to {selectedMethod?.label} Gateway...</p>
                            </div>
                        </div>
                    )}

                    {step === 'amount' && (
                        <div className="space-y-6 animate-fade-in">
                            <div className="bg-slate-100 dark:bg-slate-800/80 p-6 rounded-[2rem] border border-slate-200 dark:border-white/10 text-center">
                                <label className="text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest mb-4 block">Injection Amount</label>
                                <div className="relative inline-block">
                                    <span className="absolute left-[-20px] top-1 text-2xl text-slate-700 dark:text-slate-200 font-bold">{currencySymbol}</span>
                                    <input
                                        type="number"
                                        value={amount}
                                        onChange={e => { setAmount(e.target.value); setValidationError(''); }}
                                        className="bg-transparent text-5xl font-black text-zinc-950 dark:text-white text-center outline-none w-48 placeholder-slate-400 dark:placeholder-slate-600 tabular-nums"
                                        placeholder="0.00"
                                        autoFocus
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-700 dark:text-slate-200 uppercase tracking-widest pl-1 block">Deposit Category / Classification</label>
                                <select
                                    value={depositCategory}
                                    onChange={e => {
                                        setDepositCategory(e.target.value as any);
                                        setValidationError('');
                                        if (e.target.value === 'Default Deposit') {
                                            setSourceDescription('');
                                            setReferenceId('');
                                        }
                                    }}
                                    className="w-full bg-slate-50 dark:bg-[#121215] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 p-4 rounded-xl font-bold text-sm outline-none focus:border-indigo-500 transition-all shadow-inner"
                                >
                                    <option value="Default Deposit">Standard Personal Liquid Deposit</option>
                                    <option value="Inheritance Funds">Inheritance Funds (Probate Clearance)</option>
                                    <option value="Real Estate Proceeds">Real Estate Proceeds (Title Escrow Release)</option>
                                    <option value="Pension Allowance">Pension Allowance (Federally Clearing Annuitant)</option>
                                    <option value="Corporate Salary">Corporate Salary (Executive Direct Deposit)</option>
                                </select>
                            </div>

                            {depositCategory !== 'Default Deposit' && (
                                <div className="space-y-4 p-5 bg-indigo-50 dark:bg-indigo-500/15 rounded-3xl border border-indigo-500/20 animate-fade-in">
                                    <p className="text-[10px] font-black text-indigo-700 dark:text-indigo-300 uppercase tracking-widest block mb-1">Compliance Registry Details</p>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-800 dark:text-white uppercase tracking-widest pl-1 block">Source Description / Issuing Entity *</label>
                                        <input
                                            type="text"
                                            value={sourceDescription}
                                            onChange={e => { setSourceDescription(e.target.value); setValidationError(''); }}
                                            placeholder="e.g. Allied Heritage & Estate Distribution Trust"
                                            className="w-full bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white p-3.5 rounded-xl font-semibold text-xs outline-none focus:border-indigo-500 transition-all font-sans"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-800 dark:text-white uppercase tracking-widest pl-1 block">Documentation Reference Tracking ID *</label>
                                        <input
                                            type="text"
                                            value={referenceId}
                                            onChange={e => { setReferenceId(e.target.value); setValidationError(''); }}
                                            placeholder="e.g. TAX-ESTATE-991A-DE"
                                            className="w-full bg-white dark:bg-[#121215] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white p-3.5 rounded-xl font-semibold text-xs outline-none focus:border-indigo-500 font-mono transition-all"
                                        />
                                    </div>
                                </div>
                            )}

                            {validationError && (
                                <p className="text-rose-600 dark:text-rose-400 text-xs font-semibold bg-rose-500/15 p-3 rounded-xl border border-rose-500/20 text-center">
                                    {validationError}
                                </p>
                            )}

                            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-white/10 text-left space-y-1">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">First Pacific Customer Care Verification Steps</p>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                                    1. Request Submitted &rarr; 2. Customer Care Review &rarr; 3. Funds Credited Upon Approval
                                </p>
                            </div>

                            <button type="button" onClick={handleSubmitClassic} className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase tracking-widest rounded-2xl shadow-xl transition-all active:scale-95 cursor-pointer">
                                Submit for Customer Care Review
                            </button>
                        </div>
                    )}

                    {step === 'processing' && (
                        <div className="py-6 space-y-5 animate-fade-in text-center">
                            <CurrencyFlightTransferVisual
                                senderName={selectedMethod?.label || 'External Funding Account'}
                                senderCurrency={displayCurrency || 'USD'}
                                receiverName="First Pacific Bank"
                                receiverBank="Custody Ledger"
                                receiverCurrency={displayCurrency || 'USD'}
                                amount={parsedAmount}
                                rail={selectedMethod?.type || 'BANK'}
                                status="sending"
                                variant="compact"
                                className="w-full text-left"
                            />
                            <div>
                                <h3 className="text-lg font-bold text-zinc-950 dark:text-white">Submitting Deposit Request</h3>
                                <p className="text-slate-600 dark:text-slate-300 text-xs mt-1">Routing instructions to First Pacific Customer Care...</p>
                            </div>
                        </div>
                    )}

                    {step === 'success' && (
                        <div className="text-center py-5 space-y-4 animate-fade-in-up">
                            <CurrencyFlightTransferVisual
                                senderName={sdkResult?.methodLabel || selectedMethod?.label || 'External Source'}
                                senderCurrency={displayCurrency || 'USD'}
                                receiverName="First Pacific Bank"
                                receiverBank="Customer Care Queue"
                                receiverCurrency={displayCurrency || 'USD'}
                                amount={sdkResult?.amount || parsedAmount}
                                rail={sdkResult?.methodLabel || selectedMethod?.type || 'BANK'}
                                status="pending_review"
                                variant="compact"
                                className="w-full text-left"
                            />
                            <div>
                                <h3 className="text-xl font-black text-zinc-950 dark:text-white">Pending Customer Care Approval</h3>
                                <p className="text-slate-600 dark:text-slate-300 mt-1 text-xs">
                                    {sdkResult
                                        ? `Request (${sdkResult.referenceNumber}) submitted via ${sdkResult.methodLabel}. Your balance will be credited once verified and approved by Customer Care.`
                                        : 'Your deposit request has been logged for Customer Care verification. Funds are credited only after human approval.'}
                                </p>
                            </div>
                            <div className="mb-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-white/10 text-left text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                                <div className="font-semibold text-emerald-700 dark:text-emerald-400">1. Request Submitted</div>
                                <div className="font-semibold text-amber-700 dark:text-amber-400">2. Customer Care &amp; Compliance Review (In Queue)</div>
                                <div className="text-slate-500 dark:text-slate-400">3. Funds Credited &amp; Official Email Confirmation</div>
                            </div>
                            <button onClick={onClose} className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold rounded-2xl transition-colors cursor-pointer">
                                Return to Dashboard
                            </button>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};
