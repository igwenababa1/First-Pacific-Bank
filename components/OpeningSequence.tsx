import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PremiumReservedBankLogo,
  CheckCircleIcon,
  ShieldCheckIcon,
  LockClosedIcon,
} from './Icons';
import { BackgroundManager } from './BackgroundManager';

const HANDSHAKE_STAGES = [
  {
    id: 'tls',
    title: 'TLS 1.3 Mutual Cryptographic Handshake',
    detail: 'AES-256-GCM · ECDHE-RSA Zero-Trust Tunnel',
    badge: 'ENCRYPTED',
  },
  {
    id: 'hsm',
    title: 'Hardware Security Module (HSM) Enclave',
    detail: 'Verifying Client Identity & Device Attestation',
    badge: 'ATTESTED',
  },
  {
    id: 'rails',
    title: 'Multi-Currency Ledger & FedNow / SWIFT Rails',
    detail: 'Synchronizing Real-Time Balances & Virtual Cards',
    badge: 'SYNCED',
  },
  {
    id: 'vault',
    title: 'Sovereign Private Banking Session',
    detail: 'Mounting Institutional Portfolio & Risk Controls',
    badge: 'AUTHORIZED',
  },
];

interface OpeningSequenceProps {
  onComplete: () => void;
}

export const OpeningSequence: React.FC<OpeningSequenceProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'loading' | 'success'>('loading');
  const [progress, setProgress] = useState<number>(14);
  const [activeStageIndex, setActiveStageIndex] = useState<number>(0);

  useEffect(() => {
    const totalDuration = 260;
    const startTime = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const ratio = Math.min(1, elapsed / totalDuration);
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const nextProgress = Math.min(100, Math.round(25 + eased * 75));
      setProgress(nextProgress);

      const stageIdx = Math.min(
        HANDSHAKE_STAGES.length - 1,
        Math.floor(ratio * HANDSHAKE_STAGES.length)
      );
      setActiveStageIndex(stageIdx);

      if (ratio >= 1) {
        clearInterval(interval);
        setPhase('success');
      }
    }, 25);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (phase === 'success') {
      const completeTimer = setTimeout(() => {
        onComplete();
      }, 90);
      return () => clearTimeout(completeTimer);
    }
  }, [phase, onComplete]);

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center p-4 sm:p-6 z-[100] overflow-hidden bg-white text-slate-900 select-none">
      {/* Subtle Institutional Guilloche / Security Pattern Watermark */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.035]"
        style={{
          backgroundImage: `radial-gradient(#0B192C 1.5px, transparent 1.5px), radial-gradient(#0B192C 1.5px, #ffffff 1.5px)`,
          backgroundSize: '48px 48px',
          backgroundPosition: '0 0, 24px 24px'
        }}
      />
      {/* Subtle Elegant Radial Gradient from Center */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.06),rgba(255,255,255,0))]" />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.12),0_0_0_1px_rgba(15,23,42,0.04)] p-8 sm:p-10 text-slate-900 overflow-hidden"
      >
        {/* Top Gold & Navy Institutional Accent Bar */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#0B192C] via-[#D4AF37] to-[#10B981]" />

        {/* Corporate Header Section */}
        <div className="flex items-start justify-between pb-6 mb-6 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 rounded-xl bg-slate-900 border border-amber-500/30 flex items-center justify-center shadow-md shrink-0">
              <PremiumReservedBankLogo className="w-8 h-8 text-[#D4AF37]" />
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-500">
                <span className="font-bold text-slate-900">FIRST PACIFIC BANK N.A.</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-600 font-semibold">MEMBER FDIC</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 mt-0.5">
                {phase === 'success'
                  ? 'Private Client Session Authorized'
                  : 'Establishing Secure Banking Session'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Federal Reserve Wire & ACH Node • 256-Bit Hardware Encryption
              </p>
            </div>
          </div>

          <div className="text-right font-mono tabular-nums shrink-0">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0B192C]">
              {progress}%
            </span>
            <span className="block text-[10px] uppercase font-bold tracking-wider text-emerald-600">
              {phase === 'success' ? 'CONNECTED' : 'ENCRYPTING'}
            </span>
          </div>
        </div>

        {/* High-Precision Banking Progress Bar */}
        <div className="mb-6">
          <div className="h-2.5 w-full rounded-full bg-slate-100 border border-slate-200/80 overflow-hidden p-0.5">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#0B192C] via-[#10B981] to-[#D4AF37]"
              initial={{ width: '14%' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.12, ease: 'linear' }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
            <span className="truncate font-medium text-slate-700">
              {HANDSHAKE_STAGES[activeStageIndex]?.detail}
            </span>
            <span className="font-mono text-[11px] font-semibold text-slate-500 shrink-0 ml-3">
              STAGE {activeStageIndex + 1} OF {HANDSHAKE_STAGES.length}
            </span>
          </div>
        </div>

        {/* Multi-Stage Cryptographic & Ledger Handshake Checklist */}
        <AnimatePresence mode="wait">
          {phase === 'loading' ? (
            <motion.div
              key="stages-list"
              initial={{ opacity: 0.9 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -6 }}
              className="space-y-2.5"
            >
              {HANDSHAKE_STAGES.map((stage, idx) => {
                const isCompleted = idx < activeStageIndex || progress === 100;
                const isCurrent = idx === activeStageIndex && progress < 100;
                return (
                  <div
                    key={stage.id}
                    className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                      isCompleted
                        ? 'bg-emerald-50/70 border-emerald-200/80 text-slate-900 shadow-xs'
                        : isCurrent
                        ? 'bg-slate-50 border-slate-300 text-slate-900 shadow-sm ring-1 ring-slate-900/5'
                        : 'bg-white border-slate-100 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0">
                        {isCompleted ? (
                          <CheckCircleIcon className="w-5 h-5 text-emerald-600" />
                        ) : isCurrent ? (
                          <span className="w-4 h-4 rounded-full border-2 border-[#0B192C] border-t-transparent animate-spin" />
                        ) : (
                          <LockClosedIcon className="w-4 h-4 text-slate-300" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs font-bold truncate ${isCompleted ? 'text-slate-900' : isCurrent ? 'text-slate-900' : 'text-slate-400'}`}>
                          {stage.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {stage.detail}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`ml-3 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-100 text-emerald-800'
                          : isCurrent
                          ? 'bg-slate-200 text-slate-800'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isCompleted ? stage.badge : isCurrent ? 'PROCESSING' : 'PENDING'}
                    </span>
                  </div>
                );
              })}
            </motion.div>
          ) : (
            <motion.div
              key="success-seal"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22 }}
              className="py-6 px-4 rounded-xl bg-emerald-50/80 border border-emerald-200 flex flex-col items-center text-center"
            >
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 mb-3 shadow-xs">
                <CheckCircleIcon className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Institutional Banking Session Authorized
              </h3>
              <p className="text-xs text-slate-600 mt-1 max-w-sm">
                Federal Reserve Wire & ACH Node • 256-Bit Hardware Enclave Verified. Opening your secure accounts portal...
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Security Badges & Direct Access Button */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SESSION: FPB-SEC-TLS13-8829</span>
          </div>
          <button
            type="button"
            onClick={onComplete}
            className="font-bold text-[#0B192C] hover:text-emerald-700 underline underline-offset-4 cursor-pointer text-xs"
          >
            Launch Dashboard →
          </button>
        </div>
      </motion.div>
    </div>
  );
};
