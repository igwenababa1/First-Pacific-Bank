import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CustomerLedgerEntry,
  CustomerLedgerSummary,
  fetchMyLedgerEntries,
  fetchMyLedgerSummary,
} from '../services/authSession';
import { formatMinorUnits } from '../utils/money';

interface CustomerLedgerModalProps {
  open: boolean;
  onClose: () => void;
}

function shortHash(hash: string): string {
  if (!hash) return '—';
  return hash.length > 16 ? `${hash.slice(0, 8)}…${hash.slice(-6)}` : hash;
}

function formatStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function labelForType(t: string): string {
  return String(t || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const CustomerLedgerModal: React.FC<CustomerLedgerModalProps> = ({ open, onClose }) => {
  const [summary, setSummary] = useState<CustomerLedgerSummary | null>(null);
  const [entries, setEntries] = useState<CustomerLedgerEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, e] = await Promise.all([fetchMyLedgerSummary(), fetchMyLedgerEntries(50)]);
      setSummary(s);
      setEntries(e?.entries || s?.recentEntries || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      void loadData();
    }
  }, [open, loadData]);

  if (!open) return null;

  const defaultCurrency = summary?.defaultCurrency || 'USD';

  const handleCopy = (val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedHash(val);
    setTimeout(() => setCopiedHash((prev) => (prev === val ? null : prev)), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Verified Double-Entry Ledger"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                Verified Double-Entry Statement
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Immutable hash-chained entries · Default currency {defaultCurrency} · Exact integer minor-unit balances
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadData}
              aria-label="Refresh verified ledger"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close verified ledger"
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* Accounts Summary */}
          {summary && summary.accounts.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Total Posted ({defaultCurrency})
                </div>
                <div className="text-lg font-semibold font-mono tabular-nums mt-1">
                  {formatMinorUnits(summary.totalBalanceMinor, defaultCurrency)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {summary.totalBalanceMinor.toLocaleString('en-US')} minor units
                </div>
              </div>
              {summary.accounts.map((acc) => {
                const driftMinor = acc.balanceMinor - acc.subledgerBalanceMinor;
                return (
                  <div
                    key={acc.accountId}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-3.5"
                  >
                    <div className="text-xs font-medium text-slate-900 dark:text-white truncate">
                      {acc.nickname} · {acc.accountNumber}
                    </div>
                    <div className="text-base font-semibold font-mono tabular-nums mt-1">
                      {formatMinorUnits(acc.balanceMinor, acc.currency)}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Subledger: {formatMinorUnits(acc.subledgerBalanceMinor, acc.currency)}
                      {driftMinor === 0 ? ' · exact match' : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Entries */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {loading && entries.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                Loading verified ledger entries…
              </div>
            ) : entries.length === 0 ? (
              <div className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                No immutable double-entry postings recorded for your account yet. New deposits, transfers, withdrawals, and gift card purchases will appear here automatically.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {entries.map((entry) => {
                  const isOpen = expandedId === entry.entryId;
                  const deltaPositive = entry.customerDeltaMinor >= 0;
                  return (
                    <div key={entry.entryId}>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : entry.entryId)}
                        className="w-full text-left px-4 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {isOpen ? (
                            <ChevronDown className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                              {entry.description}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              {labelForType(entry.type)} · Ref {entry.referenceNumber} · {formatStamp(entry.postedAt)}
                              {entry.reversalLink ? ` · Reversed (${entry.reversalLink.reversalEntryId})` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`text-sm font-mono font-semibold tabular-nums ${
                              deltaPositive
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {deltaPositive ? '+' : ''}
                            {formatMinorUnits(entry.customerDeltaMinor, entry.currency)}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            #{entry.sequenceNumber} · {shortHash(entry.entryHash)}
                          </div>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="px-4 sm:px-10 pb-4 pt-2 bg-slate-50/60 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E]">
                            <table className="w-full text-xs text-left border-collapse">
                              <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                                  <th className="py-2 px-3 font-medium">Account</th>
                                  <th className="py-2 px-3 font-medium text-right">Debit (DR)</th>
                                  <th className="py-2 px-3 font-medium text-right">Credit (CR)</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                {entry.lines.map((line) => (
                                  <tr key={`${entry.entryId}-${line.lineNumber}`}>
                                    <td className="py-2 px-3">
                                      <div className="font-medium text-slate-800 dark:text-slate-200">
                                        {line.accountName}
                                      </div>
                                      <div className="text-[10px] font-mono text-slate-500">
                                        {line.accountCode}
                                      </div>
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                                      {line.side === 'debit'
                                        ? formatMinorUnits(line.amountMinor, line.currency)
                                        : '—'}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                                      {line.side === 'credit'
                                        ? formatMinorUnits(line.amountMinor, line.currency)
                                        : '—'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            <span className="truncate">SHA-256: {entry.entryHash}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(entry.entryHash)}
                              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>{copiedHash === entry.entryHash ? 'Copied' : 'Copy hash'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
