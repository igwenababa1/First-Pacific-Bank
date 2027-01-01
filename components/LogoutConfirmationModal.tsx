import React from 'react';
import { LogoutIcon } from './Icons.tsx';

interface LogoutConfirmationModalProps {
  onClose: () => void;
  onConfirm: () => void;
}

export const LogoutConfirmationModal: React.FC<LogoutConfirmationModalProps> = ({ onClose, onConfirm }) => {
  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl p-6 sm:p-8 w-full max-w-sm relative transform transition-all duration-300 scale-100 animate-fade-in-up">
        <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/40 rounded-2xl mb-4 text-red-600 dark:text-red-400">
                <LogoutIcon className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Secure Logout</h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 my-3 leading-relaxed">
                You are about to securely terminate your session. For your protection, all session memory will be encrypted and cleared.
            </p>
        </div>
        <div className="mt-6 flex flex-col sm:flex-row-reverse gap-2.5">
            <button 
                onClick={onConfirm}
                className="w-full sm:w-auto flex-1 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-red-600 hover:bg-red-700 shadow-md transition-all active:scale-95"
            >
                Confirm Logout
            </button>
            <button 
                onClick={onClose}
                className="w-full sm:w-auto flex-1 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-white/10 transition-all active:scale-95"
            >
                Cancel
            </button>
        </div>
      </div>
      <style>{`
        @keyframes fade-in { 0% { opacity: 0; } 100% { opacity: 1; } }
        .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }
        @keyframes fade-in-up {
          0% {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};