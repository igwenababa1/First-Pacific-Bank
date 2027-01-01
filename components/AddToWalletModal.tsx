
import React, { useState, useEffect } from 'react';
import { Card } from '../types';
import {
    XIcon,
    CheckCircleIcon,
    ShieldCheckIcon,
    LockClosedIcon,
    ChevronRightIcon
} from './Icons';
import { ApplePayBrandMark, GooglePayBrandMark } from './OfficialPaymentLogos';
import { checkGooglePayAvailability, isApplePayAvailable } from '../services/paymentSdks';

interface AddToWalletModalProps {
    card: Card;
    onClose: () => void;
}

type Step = 'select_wallet' | 'terms' | 'verifying' | 'success';

export const AddToWalletModal: React.FC<AddToWalletModalProps> = ({ card, onClose }) => {
    const [step, setStep] = useState<Step>('select_wallet');
    const [selectedWallet, setSelectedWallet] = useState<'Apple' | 'Google'>('Apple');
    const [appleReady, setAppleReady] = useState(false);
    const [googleReady, setGoogleReady] = useState(false);

    useEffect(() => {
        setAppleReady(isApplePayAvailable());
        checkGooglePayAvailability('TEST').then((res) => setGoogleReady(res.sdkLoaded)).catch(() => {});
    }, []);

    useEffect(() => {
        if (step === 'verifying') {
            const timer = setTimeout(() => {
                setStep('success');
            }, 2200);
            return () => clearTimeout(timer);
        }
    }, [step]);

    const handleSelect = (wallet: 'Apple' | 'Google') => {
        setSelectedWallet(wallet);
        setStep('terms');
    };

    const handleAcceptTerms = () => {
        setStep('verifying');
    };

    return (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[80] flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden relative animate-fade-in-up border border-slate-200 dark:border-white/10 flex flex-col max-h-[90vh]">

                <div className="p-4 flex justify-between items-center border-b border-slate-100 dark:border-white/10">
                    <h3 className="font-bold text-slate-950 dark:text-white">Add to Digital Wallet</h3>
                    <button onClick={onClose} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                        <XIcon className="w-5 h-5 text-slate-900 dark:text-white" />
                    </button>
                </div>

                <div className="p-6 flex-grow flex flex-col items-center justify-center min-h-[300px]">
                    {step === 'select_wallet' && (
                        <div className="w-full space-y-4">
                            <div className="text-center mb-5">
                                <p className="text-sm text-slate-700 dark:text-slate-300">
                                    Provision tokenized NFC card ending in <span className="font-mono font-bold text-slate-950 dark:text-white">{card.lastFour}</span>.
                                </p>
                            </div>

                            <button onClick={() => handleSelect('Apple')} className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-2xl group transition-all cursor-pointer">
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-11 bg-white rounded-xl flex items-center justify-center px-2 border border-slate-200 shadow-sm">
                                        <ApplePayBrandMark className="h-4 w-auto" />
                                    </div>
                                    <div className="text-left">
                                        <p className="font-bold text-slate-950 dark:text-white">Apple Wallet</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {appleReady ? 'ApplePaySession Verified' : 'iPhone, Apple Watch, Mac'}
                                        </p>
                                    </div>
                                </div>
                                <ChevronRightIcon className="w-5 h-5 text-slate-500 group-hover:text-primary transition-colors" />
                            </button>

                            <button onClick={() => handleSelect('Google')} className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-2xl group transition-all cursor-pointer">
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-11 bg-white rounded-xl flex items-center justify-center px-2 border border-slate-200 shadow-sm">
                                        <GooglePayBrandMark className="h-4 w-auto" />
                                    </div>
                                    <div className="text-left">
                                        <p className="font-bold text-slate-950 dark:text-white">Google Wallet</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {googleReady ? 'Google Pay SDK Ready' : 'Android, Chrome Express'}
                                        </p>
                                    </div>
                                </div>
                                <ChevronRightIcon className="w-5 h-5 text-slate-500 group-hover:text-primary transition-colors" />
                            </button>
                        </div>
                    )}

                    {step === 'terms' && (
                        <div className="w-full flex flex-col h-full">
                            <div className="flex items-center justify-center mb-5">
                                <ShieldCheckIcon className="w-11 h-11 text-primary" />
                            </div>
                            <h4 className="text-lg font-bold text-center text-slate-950 dark:text-white mb-2">Tokenization Terms</h4>
                            <div className="flex-grow bg-slate-50 dark:bg-slate-800 rounded-xl p-4 mb-5 border border-slate-200 dark:border-white/10 overflow-y-auto max-h-40 text-xs text-slate-700 dark:text-slate-300 leading-relaxed space-y-2">
                                <p><strong>1. Digital Wallet Agreement.</strong> Adding your First Pacific Bank card to {selectedWallet} Pay provisions an EMVCo device-specific DPAN token.</p>
                                <p><strong>2. Biometric Security.</strong> Face ID, Touch ID, or device PIN protects every NFC tap and online SDK authorization.</p>
                                <p><strong>3. Instant Control.</strong> Freezing your physical card in Card Management suspends all tokenized {selectedWallet} Pay credentials simultaneously.</p>
                            </div>
                            <button onClick={handleAcceptTerms} className="w-full py-3.5 bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 rounded-xl font-bold shadow-lg transition-all cursor-pointer">
                                Agree &amp; Provision Token
                            </button>
                        </div>
                    )}

                    {step === 'verifying' && (
                        <div className="text-center space-y-6">
                            <div className="relative w-24 h-24 mx-auto">
                                <div className="absolute inset-0 border-4 border-slate-200 dark:border-slate-700 rounded-full"></div>
                                <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <LockClosedIcon className="w-8 h-8 text-primary" />
                                </div>
                            </div>
                            <div>
                                <h4 className="text-lg font-bold text-slate-950 dark:text-white">Contacting Issuer...</h4>
                                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">Provisioning {selectedWallet} Pay DPAN with First Pacific Bank.</p>
                            </div>
                        </div>
                    )}

                    {step === 'success' && (
                        <div className="text-center space-y-6 animate-fade-in-up w-full">
                            <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
                                <CheckCircleIcon className="w-9 h-9 text-white" />
                            </div>
                            <div>
                                <h4 className="text-xl font-bold text-slate-950 dark:text-white">Added to {selectedWallet} Pay</h4>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Your card is ready for tap-to-pay and online SDK checkout.</p>
                            </div>
                            <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-center gap-3 shadow-md">
                                {selectedWallet === 'Apple' ? (
                                    <ApplePayBrandMark className="h-5 w-auto" />
                                ) : (
                                    <GooglePayBrandMark className="h-5 w-auto" />
                                )}
                                <div className="text-left border-l border-slate-200 dark:border-white/10 pl-3">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Token Active</p>
                                    <p className="text-sm font-mono font-bold text-slate-950 dark:text-white">•••• {card.lastFour}</p>
                                </div>
                            </div>
                            <button onClick={onClose} className="w-full py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-950 rounded-xl font-bold shadow-md hover:opacity-90 transition-opacity cursor-pointer">
                                Done
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
