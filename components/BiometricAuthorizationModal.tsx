import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Lock, CheckCircle2, ArrowRight, KeyRound, AlertTriangle, RefreshCw } from 'lucide-react';
import { triggerSuccessHaptic, triggerFailureHaptic, triggerHaptic } from '../utils/haptics';
import { verifyServerPinOrPassword } from '../services/authSession';

interface TransferSummary {
    recipientName: string;
    bankName?: string;
    amount: number;
    accountNumber?: string;
    currency?: string;
    swiftBic?: string;
}

interface BiometricAuthorizationModalProps {
    isOpen: boolean;
    transferDetails: TransferSummary;
    onApproved: () => void;
    onCancel: () => void;
}

type AuthState = 'pin_entry' | 'verifying' | 'success' | 'locked';

export const BiometricAuthorizationModal: React.FC<BiometricAuthorizationModalProps> = ({
    isOpen,
    transferDetails,
    onApproved,
    onCancel
}) => {
    const [state, setState] = useState<AuthState>('pin_entry');
    const [pin, setPin] = useState('');
    const [password, setPassword] = useState('');
    const [usePasswordFallback, setUsePasswordFallback] = useState(false);
    const [pinError, setPinError] = useState<string | null>(null);
    const [attempts, setAttempts] = useState(0);

    useEffect(() => {
        if (isOpen) {
            setState('pin_entry');
            setPin('');
            setPassword('');
            setUsePasswordFallback(false);
            setPinError(null);
            setAttempts(0);
        }
    }, [isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (state === 'locked' || state === 'verifying') return;

        setPinError(null);
        const trimmedPin = pin.trim();
        const trimmedPassword = password.trim();

        if (!usePasswordFallback && trimmedPin.length < 4) {
            triggerFailureHaptic();
            setPinError('Enter your 4 to 8-digit Security PIN.');
            return;
        }
        if (usePasswordFallback && !trimmedPassword) {
            triggerFailureHaptic();
            setPinError('Enter your verified account password.');
            return;
        }

        triggerHaptic(15);
        setState('verifying');

        const res = await verifyServerPinOrPassword(
            usePasswordFallback ? { password: trimmedPassword } : { pin: trimmedPin }
        );

        if (res.success) {
            triggerSuccessHaptic();
            setState('success');
            setTimeout(() => {
                onApproved();
            }, 700);
        } else {
            triggerFailureHaptic();
            const nextAttempts = attempts + 1;
            setAttempts(nextAttempts);
            if (nextAttempts >= 5) {
                setState('locked');
                setPinError('Too many failed authorization attempts. Transfer verification halted.');
            } else {
                setState('pin_entry');
                setPin('');
                setPassword('');
                setPinError(res.message || `Authorization failed (${5 - nextAttempts} attempts remaining).`);
            }
        }
    };

    if (!isOpen) return null;

    const formattedAmount = (transferDetails.amount || 0).toLocaleString('en-US', {
        style: 'currency',
        currency: transferDetails.currency || 'USD'
    });

    return (
        <AnimatePresence>
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[250] p-4 animate-fade-in">
                <motion.div
                    initial={{ opacity: 0, scale: 0.94, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, y: 16 }}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden relative flex flex-col items-center p-6 sm:p-8 text-center"
                >
                    <div className="flex items-center gap-2 px-3.5 py-1.5 bg-amber-500/15 rounded-full border border-amber-500/30 mb-5">
                        <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-300">
                            Server-Verified Transfer Authorization
                        </span>
                    </div>

                    <div className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 rounded-2xl p-4 mb-6 text-left space-y-2">
                        <div className="flex justify-between items-baseline">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                                Total Wire Authorization
                            </span>
                            <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                                {formattedAmount}
                            </span>
                        </div>
                        <div className="pt-2 border-t border-slate-200 dark:border-white/10 grid grid-cols-2 gap-2 text-xs">
                            <div>
                                <span className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Beneficiary</span>
                                <span className="font-bold text-slate-900 dark:text-white truncate block">{transferDetails.recipientName || 'External Payee'}</span>
                            </div>
                            <div>
                                <span className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Destination Bank</span>
                                <span className="font-bold text-slate-900 dark:text-white truncate block">{transferDetails.bankName || 'Partner Clearing Node'}</span>
                            </div>
                        </div>
                    </div>

                    {state === 'success' ? (
                        <div className="py-6 flex flex-col items-center space-y-3">
                            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
                                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                            </div>
                            <h3 className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white">
                                Authorization Confirmed
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Server cryptographic ledger validated. Dispatching transfer package...
                            </p>
                        </div>
                    ) : state === 'locked' ? (
                        <div className="py-4 space-y-4 w-full">
                            <div className="w-14 h-14 mx-auto rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                                <AlertTriangle className="w-7 h-7 text-rose-500" />
                            </div>
                            <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                                {pinError}
                            </p>
                            <button
                                type="button"
                                onClick={onCancel}
                                className="w-full py-3 bg-slate-900 dark:bg-slate-800 text-white font-bold uppercase text-xs tracking-widest rounded-xl"
                            >
                                Close Authorization
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
                            <div className="text-center mb-1">
                                <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center justify-center gap-1.5">
                                    <KeyRound className="w-4 h-4 text-amber-500" />
                                    <span>{usePasswordFallback ? 'Account Password Verification' : 'Security PIN Authorization'}</span>
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                    {usePasswordFallback
                                        ? 'Enter your account password to authorize this transfer'
                                        : 'Enter your transaction Security PIN (verified on server)'}
                                </p>
                            </div>

                            {usePasswordFallback ? (
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter account password"
                                    autoComplete="current-password"
                                    className="w-full text-center text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-white/15 focus:border-amber-500 rounded-xl py-3.5 px-4 text-slate-900 dark:text-white outline-none"
                                    autoFocus
                                />
                            ) : (
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={8}
                                    value={pin}
                                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                                    placeholder="••••"
                                    className="w-full text-center text-2xl font-mono tracking-[0.5em] bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-white/15 focus:border-amber-500 rounded-xl py-3 text-slate-900 dark:text-white outline-none"
                                    autoFocus
                                />
                            )}

                            {pinError && (
                                <p className="text-xs text-rose-600 dark:text-rose-400 font-bold text-center">
                                    {pinError}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={state === 'verifying'}
                                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black uppercase text-xs tracking-wider rounded-xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                {state === 'verifying' ? (
                                    <>
                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                        <span>Verifying on Server...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Authorize Transfer</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setUsePasswordFallback((prev) => !prev);
                                    setPinError(null);
                                }}
                                className="w-full py-2 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                            >
                                {usePasswordFallback ? 'Use Security PIN Instead' : 'Use Account Password Instead'}
                            </button>

                            <button
                                type="button"
                                onClick={onCancel}
                                className="w-full py-2.5 bg-transparent border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-bold uppercase text-[10px] tracking-widest rounded-xl transition-all"
                            >
                                Cancel Transfer
                            </button>
                        </form>
                    )}

                    <div className="mt-5 flex items-center gap-1.5 text-[9px] text-slate-500 dark:text-slate-400 font-mono uppercase tracking-widest">
                        <Lock className="w-3 h-3" />
                        <span>Protected by Server-Verified Zero-Trust Enclave</span>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};
