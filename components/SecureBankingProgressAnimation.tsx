import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  CheckCircle2,
  Landmark,
  Globe,
  Cpu,
} from 'lucide-react';
import { Recipient } from '../types';
import { CurrencyFlightTransferVisual } from './CurrencyFlightTransferVisual';

interface SecureBankingProgressAnimationProps {
  amount: number;
  currencySymbol?: string;
  currency?: string;
  targetCurrency?: string;
  receiveAmount?: number;
  exchangeRate?: number;
  senderName?: string;
  senderAccountMask?: string;
  recipient?: Recipient | null;
  recipientName?: string;
  recipientBank?: string;
  recipientMask?: string;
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
    subtitle: "Attesting device cryptographic keys & signature token",
    icon: Cpu,
    minProgress: 0,
  },
  {
    id: 2,
    title: "Clearing Network Handshake",
    subtitle: "Routing currency corridor through clearing settlement node",
    icon: Globe,
    minProgress: 26,
  },
  {
    id: 3,
    title: "Automated AML & Compliance Screening",
    subtitle: "Real-time FinCEN & OFAC regulatory ledger validation",
    icon: ShieldCheck,
    minProgress: 56,
  },
  {
    id: 4,
    title: "Core Ledger Settlement",
    subtitle: "Committing ledger entry and finalizing recipient clearance",
    icon: Landmark,
    minProgress: 82,
  },
];

export const SecureBankingProgressAnimation: React.FC<SecureBankingProgressAnimationProps> = ({
  amount,
  currencySymbol = "$",
  currency = "USD",
  targetCurrency,
  receiveAmount,
  exchangeRate,
  senderName = "Originating Account",
  senderAccountMask,
  recipient,
  recipientName,
  recipientBank,
  recipientMask,
  paymentRail = "FedWire",
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [activeHash, setActiveHash] = useState(
    "0x7f" + Math.random().toString(16).slice(2, 10) + "...9a4b"
  );
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const displayName = recipientName || recipient?.fullName || "Verified Beneficiary";
  const resolvedBank = recipientBank || recipient?.bankName || "Receiving Institution";
  const resolvedDstCurrency = targetCurrency || recipient?.country?.currency || currency;
  const resolvedMask =
    recipientMask ||
    (recipient?.accountNumber ? `•••• ${recipient.accountNumber.slice(-4)}` : undefined);

  useEffect(() => {
    const hashInterval = setInterval(() => {
      const hex = Array.from({ length: 4 }, () =>
        Math.floor(Math.random() * 256)
          .toString(16)
          .padStart(2, '0')
      ).join('');
      setActiveHash(`0x${hex}...${Math.floor(Math.random() * 8999 + 1000)}`);
    }, 450);

    const startTime = Date.now();
    const duration = 3600;

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const rawPct = Math.min(100, Math.floor((elapsed / duration) * 100));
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

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-stretch justify-center p-2 sm:p-4 space-y-4 select-none">
      {/* Header amount summary */}
      <div className="flex items-center justify-between px-1">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {paymentRail} Settlement
          </p>
          <h3 className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-white tracking-tight">
            {currencySymbol}
            {amount.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{' '}
            {currency}
          </h3>
        </div>
        <div className="text-right">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
            Progress
          </span>
          <span className="text-lg font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400 flex items-center justify-end gap-1.5">
            {progress === 100 && <CheckCircle2 className="w-4 h-4" />}
            {progress}%
          </span>
        </div>
      </div>

      {/* Live Multi-Currency Flight Corridor */}
      <CurrencyFlightTransferVisual
        senderName={senderName}
        senderMask={senderAccountMask}
        senderCurrency={currency}
        receiverName={displayName}
        receiverBank={resolvedBank}
        receiverMask={resolvedMask}
        receiverCurrency={resolvedDstCurrency}
        amount={amount}
        receiveAmount={receiveAmount}
        exchangeRate={exchangeRate}
        rail={paymentRail}
        status={progress === 100 ? 'completed' : 'sending'}
        variant="standard"
      />

      {/* Clean Step Progress Tracker */}
      <div className="w-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-xl p-4 text-left space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Clearing Pipeline
          </span>
          <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
            TLS 1.3 ENCRYPTED
          </span>
        </div>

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
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5 border border-slate-200 dark:border-white/10">
                    <StepIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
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
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          {STEPS.map((s, idx) => {
            const isFinished = progress >= s.minProgress + 25 || progress === 100;
            const isActive = idx === currentStepIndex;
            return (
              <div
                key={s.id}
                className={`h-1.5 rounded-full transition-colors duration-300 ${
                  isFinished
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : isActive
                      ? 'bg-slate-800 dark:bg-slate-300'
                      : 'bg-slate-200 dark:bg-white/10'
                }`}
              />
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
          <span>SETTLEMENT REF HASH</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">{activeHash}</span>
        </div>
      </div>
    </div>
  );
};

