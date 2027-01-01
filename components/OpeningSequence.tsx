import React, { useEffect } from 'react';
import { PremiumReservedBankLogo } from './Icons';

interface OpeningSequenceProps {
  onComplete: () => void;
}

/**
 * Brief, understated post-login handoff modeled after US retail/commercial banking portals.
 */
export const OpeningSequence: React.FC<OpeningSequenceProps> = ({ onComplete }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, 280);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-6 select-none">
      <div className="flex flex-col items-center gap-5 text-center">
        <div className="w-11 h-11 rounded-lg bg-[#0B192C] dark:bg-slate-900 border border-slate-200/10 dark:border-white/10 flex items-center justify-center">
          <PremiumReservedBankLogo className="w-6 h-6 text-white" />
        </div>

        <div className="space-y-1">
          <p className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            First Pacific Bank
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Signing you in securely...
          </p>
        </div>

        <div
          role="status"
          aria-label="Signing you in"
          className="w-5 h-5 rounded-full border-2 border-slate-200 dark:border-slate-800 border-t-[#0B192C] dark:border-t-white animate-spin motion-reduce:animate-none"
        />
      </div>

      <p className="fixed bottom-6 text-[11px] text-slate-400 dark:text-slate-500 tracking-wide">
        Member FDIC · Equal Housing Lender
      </p>
    </div>
  );
};
