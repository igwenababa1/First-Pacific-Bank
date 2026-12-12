import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  Lock, 
  CheckCircle2, 
  Landmark,
  Globe,
  Cpu,
  RotateCw
} from 'lucide-react';
import { Recipient } from '../types';

interface SecureBankingProgressAnimationProps {
  amount: number;
  currencySymbol?: string;
  currency?: string;
  recipient?: Recipient | null;
  recipientName?: string;
  paymentRail?: string;
  isInternational?: boolean;
  onComplete?: () => void;
}

interface StepInfo {
  id: number;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  minProgress: number;
}

const STEPS: StepInfo[] = [
  {
    id: 1,
    title: "Hardware Enclave Signing",
    subtitle: "Attesting device cryptographic keys & biometric signature token",
    icon: Cpu,
    minProgress: 0
  },
  {
    id: 2,
    title: "Clearing Network Handshake",
    subtitle: "Routing through Sovereign Interledger & Federal Reserve Fedwire Node",
    icon: Globe,
    minProgress: 26
  },
  {
    id: 3,
    title: "Automated AML & Compliance Screening",
    subtitle: "Real-time FinCEN & OFAC regulatory ledger validation",
    icon: ShieldCheck,
    minProgress: 56
  },
  {
    id: 4,
    title: "Core Ledger Settlement",
    subtitle: "Committing immutable debit block and finalizing recipient clearance",
    icon: Landmark,
    minProgress: 82
  }
];

export const SecureBankingProgressAnimation: React.FC<SecureBankingProgressAnimationProps> = ({
  amount,
  currencySymbol = "$",
  currency = "USD",
  recipient,
  recipientName,
  paymentRail = "FedWire",
  isInternational = false,
  onComplete
}) => {
  const [progress, setProgress] = useState(0);
  const [activeHash, setActiveHash] = useState("0x7f" + Math.random().toString(16).slice(2, 10) + "...9a4b");
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const displayName = recipientName || recipient?.fullName || "Verified Beneficiary";

  useEffect(() => {
    // Generate pseudo-live cryptographic hashes during transmission
    const hashInterval = setInterval(() => {
      const hex = Array.from({ length: 4 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('');
      setActiveHash(`0x${hex}...${Math.floor(Math.random() * 8999 + 1000)}`);
    }, 450);

    const startTime = Date.now();
    const duration = 3600; // 3.6s total smooth sequence

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const rawPct = Math.min(100, Math.floor((elapsed / duration) * 100));
      
      // Easing curve for progress
      const easedPct = Math.min(100, Math.round(Math.pow(rawPct / 100, 0.85) * 100));
      setProgress(easedPct);

      if (easedPct < 28) {
        setCurrentStepIndex(0);
      } else if (easedPct < 58) {
        setCurrentStepIndex(1);
      } else if (easedPct < 85) {
        setCurrentStepIndex(2);
      } else {
        setCurrentStepIndex(3);
      }

      if (elapsed >= duration) {
        clearInterval(timer);
        clearInterval(hashInterval);
        setProgress(100);
        setCurrentStepIndex(3);
        if (onComplete) onComplete();
      }
    }, 40);

    return () => {
      clearInterval(timer);
      clearInterval(hashInterval);
    };
  }, [onComplete]);

  // Circular gauge calculations
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center justify-center p-4 sm:p-6 text-center select-none">
      
      {/* Central Holographic Pulse & Circular Gauge */}
      <div className="relative w-44 h-44 flex items-center justify-center mb-6">
        {/* Ambient Ring Glow */}
        <div className="absolute inset-0 rounded-full bg-blue-500/20 dark:bg-blue-500/10 blur-2xl animate-pulse" />
        
        {/* SVG Progress Circle */}
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
          {/* Background Track */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            className="stroke-slate-200 dark:stroke-white/10"
            strokeWidth="8"
            fill="transparent"
          />
          {/* Active Gradient Stroke */}
          <defs>
            <linearGradient id="secureBankingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="50%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>
          <circle
            cx="80"
            cy="80"
            r={radius}
            stroke="url(#secureBankingGradient)"
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-100 ease-out"
          />
        </svg>

        {/* Center Content: Lock Icon & Percentage */}
        <div className="absolute flex flex-col items-center justify-center">
          <motion.div 
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 mb-1"
          >
            {progress === 100 ? (
              <CheckCircle2 className="w-7 h-7 text-emerald-300" />
            ) : (
              <Lock className="w-6 h-6 text-white" />
            )}
          </motion.div>
          <span className="text-xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
            {progress}%
          </span>
        </div>
      </div>

      {/* Primary Value & Beneficiary Badge */}
      <div className="space-y-1 mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest border border-blue-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />
          <span>{paymentRail} Real-Time Settlement</span>
        </div>
        <h3 className="text-2xl font-black font-mono text-slate-900 dark:text-white tracking-tight pt-1">
          {currencySymbol}{amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency}
        </h3>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Routing to <span className="font-bold text-slate-800 dark:text-slate-200">{displayName}</span>
        </p>
      </div>

      {/* Real-time Status Card & Step Tracker */}
      <div className="w-full bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-sm text-left space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/5 pb-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Node Status // Pipeline
          </span>
          <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            TLS 1.3 ENCRYPTED
          </span>
        </div>

        {/* Current Active Step Highlight */}
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentStepIndex}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="flex items-start gap-3 pt-0.5"
          >
            {(() => {
              const currentStep = STEPS[currentStepIndex];
              const StepIcon = currentStep.icon;
              return (
                <>
                  <div className="w-8 h-8 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5 border border-blue-500/30">
                    <StepIcon className="w-4 h-4 animate-pulse" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                      {currentStep.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {currentStep.subtitle}
                    </p>
                  </div>
                </>
              );
            })()}
          </motion.div>
        </AnimatePresence>

        {/* 4-Step Progress Track */}
        <div className="grid grid-cols-4 gap-1.5 pt-2">
          {STEPS.map((s, idx) => {
            const isFinished = progress >= s.minProgress + 25 || progress === 100;
            const isActive = idx === currentStepIndex;
            return (
              <div 
                key={s.id} 
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isFinished 
                    ? 'bg-emerald-500' 
                    : isActive 
                      ? 'bg-blue-500 animate-pulse' 
                      : 'bg-slate-200 dark:bg-white/10'
                }`}
              />
            );
          })}
        </div>

        {/* Cryptographic Hash Telemetry */}
        <div className="pt-2 border-t border-slate-200/80 dark:border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span>PAYMENT HASH:</span>
          <span className="text-slate-600 dark:text-slate-300 font-semibold">{activeHash}</span>
        </div>
      </div>
    </div>
  );
};
