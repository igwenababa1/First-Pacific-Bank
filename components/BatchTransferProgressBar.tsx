import React from "react";
import { motion } from "motion/react";
import { Recipient } from "../types";
import { 
  CheckCircle2, 
  RotateCw, 
  Clock, 
  CheckCircle
} from "lucide-react";
import { CurrencyFlightTransferVisual } from "./CurrencyFlightTransferVisual";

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
  originatingAccountName = "Originating Ledger",
  originatingAccountMask = "•••• 8842",
}) => {
  const percentage = totalItems > 0 ? Math.min(100, Math.round((completedCount / totalItems) * 100)) : 0;
  const currentItem = items[currentIndex] || items[items.length - 1];
  const isFinished = completedCount >= totalItems && totalItems > 0;

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-4 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl text-slate-900 dark:text-white shadow-xl relative overflow-hidden">
      {/* Header Info */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
            {isFinished ? (
              <CheckCircle className="w-4 h-4" />
            ) : (
              <RotateCw className="w-4 h-4 animate-spin" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {isFinished ? "Batch Settlement Finalized" : "Multi-Recipient Clearance"}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              Debiting {originatingAccountName} ({originatingAccountMask})
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Progress</span>
          <span className="text-sm font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {completedCount} / {totalItems} Cleared
          </span>
        </div>
      </div>

      {/* Live Currency Flight Spotlight for Active Recipient */}
      {currentItem && (
        <CurrencyFlightTransferVisual
          senderName={originatingAccountName}
          senderMask={originatingAccountMask}
          senderCurrency={displayCurrency}
          receiverName={currentItem.recipient.fullName}
          receiverBank={currentItem.recipient.bankName}
          receiverMask={currentItem.recipient.accountNumber ? `•••• ${currentItem.recipient.accountNumber.slice(-4)}` : undefined}
          receiverCurrency={currentItem.recipient.country?.currency || displayCurrency}
          amount={currentItem.amount}
          rail={currentItem.recipient.country?.code === "US" ? "FedNow Instant" : "Cross-Border SWIFT"}
          status={isFinished ? "completed" : "sending"}
          variant="compact"
        />
      )}

      {/* Visual Dynamic Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs font-mono">
          <span className="text-slate-700 dark:text-slate-300 font-semibold">
            Batch Settlement Progress
          </span>
          <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{percentage}%</span>
        </div>

        <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700/60">
          <motion.div
            className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
            initial={{ width: "0%" }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
        </div>

        {/* Real-time Debited Totals Counter */}
        <div className="flex justify-between items-center text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-0.5">
          <span>
            Cleared Debit:{" "}
            <strong className="text-emerald-700 dark:text-emerald-400">
              {currencySymbol}{clearedDebitUSD.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>
          </span>
          <span>
            Total Batch:{" "}
            <strong className="text-slate-900 dark:text-slate-200">
              {currencySymbol}{totalDebitUSD.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </strong>{" "}
            {displayCurrency}
          </span>
        </div>
      </div>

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
