import React, { useCallback, useEffect, useState } from 'react';
import {
    SpinnerIcon,
    LockClosedIcon,
    XIcon,
    ShieldCheckIcon,
    ExclamationCircleIcon,
} from './Icons';
import { verifyServerPinOrPassword } from '../services/authSession';

interface LoginModalProps {
    onClose: () => void;
    onLogin: () => void;
    onAuthenticate?: (password: string) => Promise<boolean>;
}

export const LoginModal: React.FC<LoginModalProps> = ({
    onClose,
    onLogin,
    onAuthenticate,
}) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const handleAuthSuccess = useCallback(() => {
        onLogin();
        onClose();
    }, [onLogin, onClose]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        const trimmedPassword = password.trim();

        if (!trimmedPassword) {
            setError('Please enter your password.');
            return;
        }

        setError('');
        setIsProcessing(true);

        if (!navigator.onLine) {
            setError('No internet connection.');
            setIsProcessing(false);
            return;
        }

        try {
            let isVerified = false;

            if (onAuthenticate) {
                isVerified = await onAuthenticate(trimmedPassword);
            } else {
                const res = await verifyServerPinOrPassword({ password: trimmedPassword });
                isVerified = res.success;
                if (!isVerified && res.message) {
                    setError(res.message);
                }
            }

            if (isVerified) {
                handleAuthSuccess();
                return;
            }

            setPassword('');
            setError((prev) => prev || 'Credential verification failed. Please re-enter your password.');
        } catch {
            setError('Unable to verify your login. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="login-modal-title"
                className="relative w-full max-w-sm overflow-y-auto rounded-[2rem] border border-[#D8D8E2] bg-[#F0F0F0] shadow-2xl dark:border-[#3d4145] dark:bg-[#1e2022]"
                onClick={(event) => event.stopPropagation()}
            >
                <button
                    type="button"
                    aria-label="Close login dialog"
                    onClick={onClose}
                    className="absolute right-4 top-4 text-[#656565] transition-colors hover:text-[#000000] dark:text-[#F0F0F0]"
                >
                    <XIcon className="h-6 w-6" />
                </button>

                <div className="p-6 text-center md:p-8">
                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#252729] ring-1 ring-[#96B3CA]/30">
                        <LockClosedIcon className="h-8 w-8 text-[#96B3CA]" />
                    </div>

                    <h3
                        id="login-modal-title"
                        className="text-xl font-black uppercase tracking-tight text-[#000000] dark:text-[#F0F0F0]"
                    >
                        Session Verification
                    </h3>

                    <p className="mt-2 text-sm text-[#656565] dark:text-[#CDD1F6]">
                        Enter your account password to re-verify your encrypted session.
                    </p>

                    <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
                        <div className="space-y-2 text-left">
                            <label
                                htmlFor="login-password"
                                className="pl-1 text-[10px] font-black uppercase tracking-widest text-[#656565] dark:text-[#8C8F89]"
                            >
                                Master Password
                            </label>

                            <input
                                id="login-password"
                                type="password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                onFocus={() => setError('')}
                                className="w-full rounded-xl border border-[#D8D8E2] bg-[#F0F0F0] p-4 text-[#000000] outline-none transition-all focus:ring-2 focus:ring-[#96B3CA] dark:border-[#3d4145] dark:bg-[#1a1c1d] dark:text-[#F0F0F0]"
                                placeholder="Enter password"
                                autoComplete="current-password"
                                autoFocus
                                required
                                aria-invalid={Boolean(error)}
                                aria-describedby={error ? 'login-password-error' : undefined}
                            />

                            {error && (
                                <div
                                    id="login-password-error"
                                    role="alert"
                                    aria-live="polite"
                                    className="mt-2 flex items-center gap-2 text-[#704C4A] dark:text-red-400"
                                >
                                    <ExclamationCircleIcon className="h-4 w-4 shrink-0" />
                                    <p className="text-xs font-bold">{error}</p>
                                </div>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={isProcessing || !password.trim()}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#252729] px-4 py-4 text-xs font-black uppercase tracking-widest text-[#F0F0F0] shadow-lg transition-all hover:bg-[#545657] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#96B3CA] dark:text-[#252729] dark:hover:bg-[#8C8F89]"
                        >
                            {isProcessing ? (
                                <SpinnerIcon className="h-4 w-4 animate-spin" />
                            ) : (
                                <ShieldCheckIcon className="h-4 w-4" />
                            )}
                            {isProcessing ? 'Verifying...' : 'Verify Password'}
                        </button>

                        <p className="text-[10px] font-semibold uppercase tracking-widest text-[#656565] dark:text-[#8C8F89]">
                            Passwordless Face ID / Passkey sign-in disabled by security policy
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
};