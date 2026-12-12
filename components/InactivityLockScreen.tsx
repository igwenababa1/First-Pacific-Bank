import React, { useState } from 'react';
import {
    Lock,
    Unlock,
    Eye,
    EyeOff,
    ShieldCheck,
    AlertCircle,
    RefreshCw,
    Cpu,
    KeyRound,
} from 'lucide-react';
import { UserProfile } from '../types';
import { db } from '../services/database';
import { loginWithServer, verifyServerPinOrPassword } from '../services/authSession';

interface InactivityLockScreenProps {
    user: UserProfile;
    onUnlock: () => void;
    requireBiometric?: boolean;
}

export const InactivityLockScreen: React.FC<InactivityLockScreenProps> = ({ user, onUnlock }) => {
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [capsLockOn, setCapsLockOn] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isUnlocking, setIsUnlocking] = useState(false);
    const [unlockSuccess, setUnlockSuccess] = useState(false);

    const handleUnlock = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = password.trim();
        if (!trimmed) {
            setError('Enter your verified account password to unlock this session.');
            return;
        }
        setError(null);
        setIsUnlocking(true);

        try {
            const pinOrPassCheck = await verifyServerPinOrPassword({ password: trimmed });
            let verified = pinOrPassCheck.success;

            if (!verified) {
                const loginRes = await loginWithServer({
                    identifier: user.email,
                    password: trimmed,
                });
                verified = Boolean(loginRes.success && loginRes.token);
                if (!verified && !loginRes.mfaRequired) {
                    setError(loginRes.message || 'Credential verification failed. Security vault remains locked.');
                    setIsUnlocking(false);
                    return;
                }
            }

            if (verified) {
                setUnlockSuccess(true);
                await db.logUserAction('auth_unlock', { email: user.email, method: 'Server-Verified Password Resume' });
                setTimeout(() => {
                    setIsUnlocking(false);
                    onUnlock();
                }, 600);
            } else {
                setError('Credential verification failed. Security vault remains locked.');
                setIsUnlocking(false);
            }
        } catch {
            setError('Verification service unavailable. Access remains locked.');
            setIsUnlocking(false);
        }
    };

    return (
        <div id="inactivity-lock-screen" className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 animate-fade-in">
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px] animate-pulse"></div>
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden text-center animate-lock-appear">
                <div className="relative mx-auto w-24 h-24 mb-6 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-dashed border-primary/20 animate-spin-slow"></div>
                    <div className="absolute inset-2 rounded-full border border-emerald-500/20"></div>
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500 shadow-lg ${
                        unlockSuccess
                            ? 'bg-emerald-500/15 border border-emerald-400/50 text-emerald-700 dark:text-emerald-300'
                            : 'bg-primary/10 border border-primary/30 text-primary'
                    }`}>
                        {unlockSuccess ? <Unlock className="w-8 h-8 animate-bounce" /> : <Lock className="w-8 h-8" />}
                    </div>
                </div>

                <div className="space-y-2 mb-6">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-[0.2em] bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/20">
                        <Cpu className="w-3 h-3 animate-pulse" />
                        Inactivity Timeout Secured
                    </span>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Portfolio Frozen</h2>
                    <p className="text-slate-600 dark:text-slate-300 text-xs max-w-sm mx-auto leading-relaxed">
                        To protect your institutional capital and dynamic assets, this ledger session is locked. Enter your verified password to resume.
                    </p>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 p-3.5 rounded-2xl mb-6 text-left">
                    {user.profilePictureUrl ? (
                        <img
                            src={user.profilePictureUrl}
                            alt={user.name}
                            className="w-10 h-10 rounded-full border border-emerald-500/30 object-cover"
                        />
                    ) : (
                        <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-xs font-black text-emerald-700 dark:text-emerald-300">
                            {(user.name || 'FP').slice(0, 2).toUpperCase()}
                        </div>
                    )}
                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-widest">Locked Session</p>
                        <p className="text-sm font-black text-slate-900 dark:text-white truncate">{user.name}</p>
                    </div>
                    <div className="flex flex-col items-end">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                        <span className="text-[8px] font-mono text-slate-500 dark:text-slate-400 uppercase mt-1">AUTH REQUIRED</span>
                    </div>
                </div>

                <form onSubmit={handleUnlock} className="space-y-4 text-left">
                    <div className="space-y-1.5">
                        <label className="text-[10px] text-zinc-950 dark:text-white font-black uppercase tracking-[0.2em] ml-1 flex items-center gap-1.5">
                            <KeyRound className="w-3 h-3 text-emerald-500" />
                            <span>Master Password</span>
                        </label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    if (error) setError(null);
                                }}
                                disabled={isUnlocking || unlockSuccess}
                                placeholder="Enter account password"
                                autoComplete="current-password"
                                autoFocus
                                className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 hover:border-zinc-400 focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white text-black dark:text-white text-sm px-4 py-3.5 pr-11 rounded-xl font-mono tracking-wider transition-all outline-none placeholder-zinc-400 dark:placeholder-zinc-500"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {capsLockOn && (
                            <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 ml-1">
                                Caps Lock is currently active
                            </p>
                        )}
                    </div>

                    {error && (
                        <div className="flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs bg-rose-500/10 border border-rose-500/25 p-3 rounded-xl">
                            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                            <p className="font-semibold leading-normal">{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isUnlocking || !password.trim()}
                        className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-[0.2em] shadow-xl transition-all flex items-center justify-center gap-2 ${
                            unlockSuccess
                                ? 'bg-emerald-600 text-white shadow-[0_0_30px_rgba(16,185,129,0.3)]'
                                : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-[0_4px_24px_rgba(5,150,105,0.25)] disabled:opacity-40'
                        }`}
                    >
                        {isUnlocking ? (
                            <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                Verifying Credentials...
                            </>
                        ) : unlockSuccess ? (
                            <>
                                <ShieldCheck className="w-4 h-4" />
                                Access Restored!
                            </>
                        ) : (
                            <>
                                <Unlock className="w-4 h-4" />
                                Unlock Secure Terminal
                            </>
                        )}
                    </button>
                </form>

                <p className="text-[9px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-center mt-6">
                    Zero-Trust Cryptographic Session Lock · Passwordless Biometric Unlock Disabled
                </p>
            </div>

            <style>{`
                @keyframes lock-appear {
                    0% { opacity: 0; transform: scale(0.95) translateY(10px); }
                    100% { opacity: 1; transform: scale(1) translateY(0); }
                }
                .animate-lock-appear {
                    animation: lock-appear 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                }
                .animate-spin-slow {
                    animation: spin 15s linear infinite;
                }
            `}</style>
        </div>
    );
};
