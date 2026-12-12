import React from "react";
import { motion } from "motion/react";
import { Recipient } from "../types";
import { 
  CheckCircle2, 
  RotateCw, 
  Clock, 
  ShieldCheck, 
  Building2, 
  ArrowRight,
  Sparkles,
  Landmark,
  CheckCircle
} from "lucide-react";

export interface BatchItemState {
  id: string;
  recipient: Recipient;
  amount: number;
  purpose: string;
  status: "queued" | "validating" | "clearing" | "completed" | "failed";
  txId?: string;
  clearedTime?: string;
}

interface BatchTransferProgressBarProps {
  items: BatchItemState[];
  currentIndex: number;
  completedCount: number;
  totalItems: number;
  totalDebitUSD: number;
  clearedDebitUSD: number;
  currencySymbol?: string;
  displayCurrency?: string;
  originatingAccountName?: string;
  originatingAccountMask?: string;
}

export const BatchTransferProgressBar: React.FC<BatchTransferProgressBarProps> = ({
  items,
  currentIndex,
  completedCount,
  totalItems,
  totalDebitUSD,
  clearedDebitUSD,
  currencySymbol = "$",
  displayCurrency = "USD",
  originatingAccountName = "Sovereign Ledger",
  originatingAccountMask = "•••• 8842",
}) => {
  const percentage = totalItems > 0 ? Math.min(100, Math.round((completedCount / totalItems) * 100)) : 0;
  const currentItem = items[currentIndex] || items[items.length - 1];
  const isFinished = completedCount >= totalItems && totalItems > 0;

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-5 p-5 bg-slate-900/95 border border-slate-700/60 rounded-3xl text-white shadow-2xl backdrop-blur-xl relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute -top-20 -right-20 w-52 h-52 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 w-52 h-52 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Info */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            {isFinished ? (
              <CheckCircle className="w-4 h-4 text-emerald-400 animate-bounce" />
            ) : (
              <RotateCw className="w-4 h-4 animate-spin text-emerald-400" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-100 flex items-center gap-2">
              <span>{isFinished ? "Batch Settlement Finalized" : "Multi-Recipient Clearance Pipeline"}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                {isFinished ? "100% CLEARED" : "ACTIVE"}
              </span>
            </h3>
            <p className="text-[10px] text-slate-400 font-mono">
              Debiting {originatingAccountName} ({originatingAccountMask}) via FedNow / Fedwire
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block">Progress</span>
          <span className="text-sm font-mono font-bold text-emerald-400">
            {completedCount} / {totalItems} Cleared
          </span>
        </div>
      </div>

      {/* Visual Dynamic Progress Bar */}
      <div className="space-y-2 relative z-10">
        <div className="flex justify-between items-center text-xs font-mono">
          <span className="text-slate-300 font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Clearing Pipeline Status</span>
          </span>
          <span className="font-bold text-emerald-400">{percentage}%</span>
        </div>

        <div className="w-full h-3.5 bg-slate-800/90 rounded-full overflow-hidden border border-slate-700/60 p-0.5 shadow-inner relative">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 relative overflow-hidden"
            initial={{ width: "0%" }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            {/* Shimmer pulse effect across progress */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_1.5s_infinite] -skew-x-12" />
          </motion.div>
        </div>

        {/* Real-time Debited Totals Counter */}
        <div className="flex justify-between items-center text-[11px] font-mono text-slate-400 pt-0.5">
          <span>
            Cleared Debit:{" "}
            <strong className="text-emerald-400">
              {currencySymbol}{clearedDebitUSD.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
          </span>
          <span>
            Total Batch:{" "}
            <strong className="text-slate-200">
              {currencySymbol}{totalDebitUSD.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>{" "}
            {displayCurrency}
          </span>
        </div>
      </div>

      {/* Spotlight: Active Transaction Processing Card */}
      {!isFinished && currentItem && (
        <motion.div
          key={currentItem.id + "-" + currentItem.status}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-800/80 to-slate-900/80 border border-emerald-500/30 relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-700/80 border border-slate-600 flex items-center justify-center text-slate-300 font-bold text-xs">
                {currentItem.recipient.fullName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white leading-tight">
                    {currentItem.recipient.fullName}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold">
                    {currentItem.recipient.country.code === "US" ? "FedNow Instant" : "Cross-Border SWIFT"}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                  {currentItem.recipient.bankName} •••• {currentItem.recipient.accountNumber.slice(-4)}
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs font-mono font-bold text-emerald-400">
                {currencySymbol}{currentItem.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </div>
              <div className="text-[9px] font-mono text-cyan-400 flex items-center justify-end gap-1 mt-0.5">
                <RotateCw className="w-2.5 h-2.5 animate-spin" />
                <span>
                  {currentItem.status === "validating" ? "Screening OFAC..." : "Transmitting wire..."}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Recipient Itemized Clearance Queue */}
      <div className="space-y-2 relative z-10">
        <div className="flex justify-between items-center text-[11px] text-slate-400 px-1 font-mono">
          <span>Itemized Beneficiary Clearance Ledger</span>
          <span>Status</span>
        </div>

        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
          {items.map((item, idx) => {
            const isDone = item.status === "completed";
            const isCurrent = item.status === "validating" || item.status === "clearing";
            const isWaiting = item.status === "queued";

            return (
              <div
                key={item.id}
                className={`p-2.5 rounded-xl border text-xs transition-all flex items-center justify-between ${
                  isDone
                    ? "bg-emerald-950/20 border-emerald-500/30 text-slate-200"
                    : isCurrent
                    ? "bg-cyan-950/30 border-cyan-500/50 text-white shadow-sm ring-1 ring-cyan-500/20"
                    : "bg-slate-800/40 border-slate-700/50 text-slate-400"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0">
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : isCurrent ? (
                      <RotateCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </div>

                  <div className="truncate">
                    <span className="font-bold text-slate-200 block truncate">
                      {item.recipient.fullName}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono block">
                      {item.recipient.bankName} (•••• {item.recipient.accountNumber.slice(-4)})
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-3">
                  <div className="font-mono font-bold text-slate-200">
                    {currencySymbol}{item.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                  <div>
                    {isDone ? (
                      <span className="text-[9px] font-mono text-emerald-400 font-bold">
                        CLEARED {item.txId ? `• ${item.txId.slice(-6)}` : ""}
                      </span>
                    ) : isCurrent ? (
                      <span className="text-[9px] font-mono text-cyan-300 animate-pulse font-bold">
                        CLEARING...
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono text-slate-500">
                        QUEUED
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
