import React from 'react';
import { X, ShieldCheck, Lock, CheckCircle2, Award, Landmark, Building } from 'lucide-react';

interface CustodyProtectionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CustodyProtectionModal: React.FC<CustodyProtectionModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div 
        className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 text-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-zinc-800 rounded-xl border border-zinc-700">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white">
                Regulatory Custody & Deposit Protections
              </h2>
              <p className="text-xs text-zinc-400">
                FDIC Insurance, SIPC Securities Protection & Insured Digital Asset MPC Cold Storage
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar text-xs text-zinc-300">
          {/* FDIC Banking Tier */}
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-white" />
                <span className="text-sm font-bold text-white">FDIC Depository Coverage</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-mono text-[11px] font-semibold border border-emerald-500/30">
                Up to $250,000 USD
              </span>
            </div>
            <p className="text-zinc-400 leading-relaxed">
              Standard checking, savings, and certificate of deposit accounts at First Pacific Bank are insured by the Federal Deposit Insurance Corporation (FDIC) up to $250,000 per depositor, for each account ownership category.
            </p>
          </div>

          {/* Institutional Crypto MPC Cold Storage */}
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-bold text-white">MPC Cold Storage Policy (Lloyd's of London)</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-mono text-[11px] font-semibold border border-emerald-500/30">
                $100M USD Policy
              </span>
            </div>
            <p className="text-zinc-400 leading-relaxed">
              Digital assets held in customer custodial wallets are secured using multi-party computation (MPC) private key distribution across 4 geographically segregated deep cold storage bunkers, underwritten by syndicate underwriters at Lloyd's of London against physical theft and cryptographic key compromise.
            </p>
          </div>

          {/* SIPC Securities Coverage */}
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-white" />
                <span className="text-sm font-bold text-white">SIPC Member Protections</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-mono text-[11px] font-semibold border border-emerald-500/30">
                Up to $500,000
              </span>
            </div>
            <p className="text-zinc-400 leading-relaxed">
              Securities and equities custody through First Pacific Brokerage is protected by the Securities Investor Protection Corporation (SIPC) up to $500,000 (including $250,000 for claims for cash).
            </p>
          </div>

          {/* Audited Reserve Ratio */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800 text-center">
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Reserve Ratio</p>
              <p className="text-base font-bold font-mono text-emerald-400 mt-1">104.2%</p>
            </div>
            <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800 text-center">
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Audit Frequency</p>
              <p className="text-base font-bold font-mono text-white mt-1">Daily Merkle</p>
            </div>
            <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800 text-center">
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Compliance</p>
              <p className="text-base font-bold font-mono text-white mt-1">SOC 2 Type II</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/40 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-white text-zinc-950 font-bold text-xs rounded-xl hover:bg-zinc-200 transition-colors"
          >
            Acknowledge & Close
          </button>
        </div>
      </div>
    </div>
  );
};
