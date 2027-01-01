import React, { useState } from 'react';
import { CreditCardIcon, SparklesIcon } from './Icons';

export const AutoPaySubscriptionManager: React.FC = () => {
    const [smartPayEnabled, setSmartPayEnabled] = useState(false);

    return (
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 rounded-3xl shadow-digital flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8">
            <div className="flex gap-4 items-start">
                <div className="p-3 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl shrink-0">
                    <CreditCardIcon className="w-6 h-6" />
                </div>
                <div>
                    <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-1">Auto-Pay Subscription Manager</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        Detecting recurring charges. Toggle Smart Pay to let AI optimize payment dates to prevent overdrafts.
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                    <span className="block text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest">Smart Pay</span>
                    <span className={`text-[9px] font-mono ${smartPayEnabled ? 'text-indigo-500' : 'text-slate-400'}`}>
                        {smartPayEnabled ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                </div>
                <button
                    onClick={() => setSmartPayEnabled(!smartPayEnabled)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${smartPayEnabled ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'}`}
                >
                    <div className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${smartPayEnabled ? 'translate-x-6' : ''}`}>
                        {smartPayEnabled && <SparklesIcon className="w-2.5 h-2.5 text-indigo-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />}
                    </div>
                </button>
            </div>
        </div>
    );
};
