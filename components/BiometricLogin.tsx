import React from 'react';
import { ShieldCheckIcon, LockClosedIcon } from './Icons';

interface BiometricLoginProps {
    onSuccess: () => void;
    onCancel: () => void;
}

export const BiometricLogin: React.FC<BiometricLoginProps> = ({ onCancel }) => {
    return (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[200] p-4 animate-fade-in">
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 w-full max-w-sm rounded-[2rem] shadow-2xl overflow-hidden relative flex flex-col items-center p-8 text-center">
                <div className="flex items-center gap-2 px-4 py-1.5 bg-emerald-500/10 rounded-full border border-emerald-500/30 mb-6">
                    <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 uppercase tracking-widest">
                        Zero-Trust Security Policy
                    </span>
                </div>

                <div className="w-20 h-20 rounded-2xl bg-slate-200/80 dark:bg-slate-800 border border-slate-300 dark:border-white/10 flex items-center justify-center mb-6">
                    <LockClosedIcon className="w-10 h-10 text-slate-800 dark:text-white" />
                </div>

                <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">
                    Face ID / Passkey Retired
                </h3>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                    Passwordless Face ID and Passkey sign-in are disabled across this banking portal. Please authenticate using your verified password and multi-factor security challenge.
                </p>

                <button
                    type="button"
                    onClick={onCancel}
                    className="w-full py-3.5 bg-slate-900 dark:bg-emerald-600 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-lg hover:opacity-90 transition-all cursor-pointer"
                >
                    Sign In With Password
                </button>
            </div>
        </div>
    );
};
