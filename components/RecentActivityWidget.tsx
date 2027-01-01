import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Account, Transaction, TransactionStatus } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import { CustomerLedgerModal } from './CustomerLedgerModal';

export interface RecentActivityWidgetProps {
  transactions: Transaction[];
  accounts?: Account[];
  onRefresh?: () => void;
}

type ActivityFilter = 'all' | 'credit' | 'debit' | 'pending';

function parseTxDate(tx: Transaction): Date | null {
  const candidates: unknown[] = [
    tx.statusTimestamps?.[TransactionStatus.SUBMITTED],
    tx.statusTimestamps?.['Submitted'],
    tx.statusTimestamps?.[TransactionStatus.COMPLETED],
    tx.createdAt,
    tx.timestamp,
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
    if (typeof raw === 'object' && raw !== null) {
      const ts = raw as { toDate?: () => Date; seconds?: number };
      if (typeof ts.toDate === 'function') {
        const d = ts.toDate();
        if (d instanceof Date && !Number.isNaN(d.getTime())) return d;
      }
      if (typeof ts.seconds === 'number') {
        const d = new Date(ts.seconds * 1000);
        if (!Number.isNaN(d.getTime())) return d;
      }
    }
    if (typeof raw === 'string' || typeof raw === 'number') {
      const d = new Date(raw);
      if (!Number.isNaN(d.getTime())) return d;
    }
  }
  return null;
}

function getStatusMeta(status: Transaction['status']): {
  label: string;
  bucket: 'completed' | 'pending' | 'issue';
  dotClass: string;
  textClass: string;
} {
  const s = String(status || '').toLowerCase();
  if (
    status === TransactionStatus.COMPLETED ||
    status === TransactionStatus.FUNDS_ARRIVED ||
    status === TransactionStatus.CLEARANCE_GRANTED ||
    s === 'completed' ||
    s === 'settled' ||
    s === 'posted'
  ) {
    return {
      label: 'Completed',
      bucket: 'completed',
      dotClass: 'bg-emerald-500',
      textClass: 'text-emerald-700 dark:text-emerald-400',
    };
  }
  if (status === TransactionStatus.FAILED || s === 'failed' || s === 'declined') {
    return {
      label: 'Failed',
      bucket: 'issue',
      dotClass: 'bg-rose-500',
      textClass: 'text-rose-700 dark:text-rose-400',
    };
  }
  if (status === TransactionStatus.REVERSED || s === 'reversed') {
    return {
      label: 'Reversed',
      bucket: 'issue',
      dotClass: 'bg-slate-400',
      textClass: 'text-slate-600 dark:text-slate-400',
    };
  }
  if (status === TransactionStatus.REFUNDED || s === 'refunded') {
    return {
      label: 'Refunded',
      bucket: 'completed',
      dotClass: 'bg-sky-500',
      textClass: 'text-sky-700 dark:text-sky-400',
    };
  }
  if (
    status === TransactionStatus.PAUSED_ON_HOLD ||
    status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
    s.includes('hold') ||
    s.includes('flagged')
  ) {
    return {
      label: status === TransactionStatus.PAUSED_ON_HOLD ? 'On Hold' : 'Review',
      bucket: 'pending',
      dotClass: 'bg-amber-500',
      textClass: 'text-amber-700 dark:text-amber-400',
    };
  }
  return {
    label: 'Pending',
    bucket: 'pending',
    dotClass: 'bg-amber-500',
    textClass: 'text-amber-700 dark:text-amber-400',
  };
}

function getDateGroupLabel(date: Date | null): string {
  if (!date) return 'Earlier';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((today - target) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

function getCounterparty(tx: Transaction): string {
  if (tx.type === 'credit') {
    return (
      tx.senderName ||
      tx.senderDetails?.legalName ||
      tx.recipient?.fullName ||
      'Incoming Transfer'
    );
  }
  return (
    tx.recipientName ||
    tx.recipient?.nickname ||
    tx.recipient?.fullName ||
    tx.description ||
    'Outgoing Payment'
  );
}

function getEffectiveAmount(tx: Transaction): number {
  const base = Number(tx.sendAmount) || 0;
  const fee = tx.type === 'credit' ? 0 : Number(tx.fee) || 0;
  return base + fee;
}

function csvCell(value: unknown): string {
  const s = String(value ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

export const RecentActivityWidget: React.FC<RecentActivityWidgetProps> = ({
  transactions,
  accounts = [],
  onRefresh,
}) => {
  const { formatCurrency } = useCurrency();
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(8);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [showVerifiedLedger, setShowVerifiedLedger] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const handleSync = () => {
      setIsSyncing(true);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsSyncing(false), 1200);
    };
    window.addEventListener('BALANCE_ADJUSTMENT_TRIGGERED', handleSync);
    window.addEventListener('USER_DATA_UPDATED', handleSync);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('BALANCE_ADJUSTMENT_TRIGGERED', handleSync);
      window.removeEventListener('USER_DATA_UPDATED', handleSync);
    };
  }, []);

  const accountById = useMemo(() => {
    const map = new Map<string, Account>();
    accounts.forEach((a) => map.set(a.id, a));
    return map;
  }, [accounts]);

  // Always sort newest-first safely so newly posted credits/debits appear at the top.
  const sortedTransactions = useMemo(() => {
    return [...transactions]
      .map((tx) => ({ tx, date: parseTxDate(tx) }))
      .sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
  }, [transactions]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sortedTransactions.filter(({ tx }) => {
      const meta = getStatusMeta(tx.status);
      if (filter === 'credit' && tx.type !== 'credit') return false;
      if (filter === 'debit' && tx.type !== 'debit') return false;
      if (filter === 'pending' && meta.bucket !== 'pending') return false;

      if (!q) return true;
      const hay = [
        tx.description,
        tx.purpose,
        tx.category,
        tx.referenceNumber,
        tx.id,
        tx.transferMethod,
        getCounterparty(tx),
        meta.label,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sortedTransactions, filter, searchTerm]);

  const totals = useMemo(() => {
    let inflows = 0;
    let outflows = 0;
    filteredRows.forEach(({ tx }) => {
      const amt = getEffectiveAmount(tx);
      if (tx.type === 'credit') inflows += amt;
      else outflows += amt;
    });
    return { inflows, outflows, net: inflows - outflows };
  }, [filteredRows]);

  const displayedRows = filteredRows.slice(0, visibleCount);

  const groupedRows = useMemo(() => {
    const groups: { label: string; items: typeof displayedRows }[] = [];
    displayedRows.forEach((entry) => {
      const label = getDateGroupLabel(entry.date);
      const last = groups[groups.length - 1];
      if (!last || last.label !== label) {
        groups.push({ label, items: [entry] });
      } else {
        last.items.push(entry);
      }
    });
    return groups;
  }, [displayedRows]);

  const handleManualRefresh = () => {
    setIsSyncing(true);
    onRefresh?.();
    window.dispatchEvent(new CustomEvent('FORCE_DASHBOARD_SYNC'));
    window.setTimeout(() => setIsSyncing(false), 700);
  };

  const handleExportCsv = () => {
    const header = [
      'Date',
      'Reference',
      'Description',
      'Counterparty',
      'Type',
      'Category',
      'Status',
      'Amount (USD)',
      'Fee (USD)',
    ];
    const rows = filteredRows.map(({ tx, date }) => {
      const meta = getStatusMeta(tx.status);
      const signed =
        tx.type === 'credit' ? Number(tx.sendAmount || 0) : -getEffectiveAmount(tx);
      return [
        date ? date.toISOString() : '',
        tx.referenceNumber || tx.id,
        tx.description || '',
        getCounterparty(tx),
        tx.type,
        tx.category || '',
        meta.label,
        signed.toFixed(2),
        Number(tx.fee || 0).toFixed(2),
      ]
        .map(csvCell)
        .join(',');
    });
    const csv = [header.map(csvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `first-pacific-activity-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyRef = (value: string) => {
    try {
      navigator.clipboard?.writeText(value);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 1600);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const selectedMeta = selectedTx ? getStatusMeta(selectedTx.status) : null;
  const selectedDate = selectedTx ? parseTxDate(selectedTx) : null;
  const selectedAccount = selectedTx ? accountById.get(selectedTx.accountId) : undefined;

  return (
    <section
      id="dashboard-recent-activity"
      className="bg-white dark:bg-[#0F141E] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-7 text-slate-900 dark:text-slate-100 shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Recent Activity
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Showing {displayedRows.length} of {filteredRows.length} transaction
            {filteredRows.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleManualRefresh}
            aria-label="Refresh transactions"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowVerifiedLedger(true)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Verified Ledger</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRows.length === 0}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <Link
            to="/history"
            className="px-3.5 py-2 rounded-lg bg-[#0B192C] hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold transition-colors"
          >
            Full Ledger
          </Link>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-3 border-b border-slate-100 dark:border-slate-800">
        <div role="tablist" aria-label="Filter activity" className="flex items-center gap-5 overflow-x-auto scrollbar-hide">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'credit', label: 'Credits' },
              { id: 'debit', label: 'Debits' },
              { id: 'pending', label: 'Pending' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setFilter(tab.id);
                  setVisibleCount(8);
                }}
                className={`py-1.5 text-xs border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#0B192C] dark:border-white text-slate-900 dark:text-white font-semibold'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setVisibleCount(8);
            }}
            placeholder="Search description, ref, or name..."
            className="w-full pl-8 pr-8 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-700"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Period Totals */}
      {filteredRows.length > 0 && (
        <div className="grid grid-cols-3 gap-3 py-3 border-b border-slate-100 dark:border-slate-800 text-xs tabular-nums">
          <div>
            <span className="block text-[10px] text-slate-500 dark:text-slate-400">
              Inflows
            </span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              +{formatCurrency(totals.inflows)}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-500 dark:text-slate-400">
              Outflows
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              -{formatCurrency(totals.outflows)}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[10px] text-slate-500 dark:text-slate-400">
              Net Flow
            </span>
            <span
              className={`font-semibold ${
                totals.net >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {totals.net >= 0 ? '+' : '-'}
              {formatCurrency(Math.abs(totals.net))}
            </span>
          </div>
        </div>
      )}

      {/* Grouped Ledger Rows */}
      {groupedRows.length > 0 ? (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {groupedRows.map((group) => (
            <div key={group.label}>
              <p className="pt-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.label}
              </p>
              <div className="divide-y divide-slate-100/80 dark:divide-slate-800/80">
                {group.items.map(({ tx, date }) => {
                  const meta = getStatusMeta(tx.status);
                  const isCredit = tx.type === 'credit';
                  const amount = getEffectiveAmount(tx);
                  const counterparty = getCounterparty(tx);
                  const timeStr = date
                    ? date.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })
                    : '';

                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => {
                        setCopiedRef(false);
                        setSelectedTx(tx);
                      }}
                      className="w-full py-3.5 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-900/70 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                            isCredit
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate leading-snug">
                            {tx.description || counterparty}
                          </p>
                          <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="truncate max-w-[180px]">{counterparty}</span>
                            {timeStr && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{timeStr}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className={`inline-flex items-center gap-1 font-medium ${meta.textClass}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                              {meta.label}
                            </span>
                            {tx.category && (
                              <>
                                <span aria-hidden="true" className="hidden sm:inline">·</span>
                                <span className="hidden sm:inline">{String(tx.category)}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right tabular-nums">
                          <p
                            className={`text-sm font-semibold leading-snug ${
                              isCredit
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {isCredit ? '+' : '-'}
                            {formatCurrency(amount)}
                          </p>
                          {tx.fee > 0 && !isCredit && (
                            <p className="text-[10px] text-slate-400 dark:text-slate-500">
                              incl. {formatCurrency(tx.fee)} fee
                            </p>
                          )}
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-400 transition-colors hidden sm:block" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 flex flex-col items-center justify-center text-center gap-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {transactions.length === 0
              ? 'No recent activity yet'
              : 'No transactions match your filter'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            {transactions.length === 0
              ? 'Deposits, transfers, credits, and withdrawals will appear here in real time.'
              : 'Try clearing your search or switching to a different filter.'}
          </p>
          {(filter !== 'all' || searchTerm) && (
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setSearchTerm('');
              }}
              className="mt-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Load More / Footer */}
      {filteredRows.length > visibleCount && (
        <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 10)}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Show more ({filteredRows.length - visibleCount} remaining)
          </button>
        </div>
      )}

      {/* Transaction Detail / Receipt Modal */}
      {selectedTx && selectedMeta && (
        <div
          className="fixed inset-0 z-[1000] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between p-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Transaction Receipt
                </p>
                <p
                  className={`text-2xl font-bold tabular-nums mt-0.5 ${
                    selectedTx.type === 'credit'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {selectedTx.type === 'credit' ? '+' : '-'}
                  {formatCurrency(getEffectiveAmount(selectedTx))}
                </p>
                <span className={`inline-flex items-center gap-1.5 text-xs font-medium mt-1 ${selectedMeta.textClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${selectedMeta.dotClass}`} />
                  {selectedMeta.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                aria-label="Close receipt"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="p-5 space-y-3 text-xs divide-y divide-slate-100 dark:divide-slate-800/80">
              <div className="flex justify-between gap-4 pt-0">
                <dt className="text-slate-500 dark:text-slate-400">Description</dt>
                <dd className="font-medium text-slate-900 dark:text-white text-right">
                  {selectedTx.description || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pt-3">
                <dt className="text-slate-500 dark:text-slate-400">
                  {selectedTx.type === 'credit' ? 'From' : 'To'}
                </dt>
                <dd className="font-medium text-slate-900 dark:text-white text-right">
                  {getCounterparty(selectedTx)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pt-3">
                <dt className="text-slate-500 dark:text-slate-400">Date &amp; Time</dt>
                <dd className="font-medium text-slate-900 dark:text-white tabular-nums text-right">
                  {selectedDate
                    ? selectedDate.toLocaleString('en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : '—'}
                </dd>
              </div>
              {selectedAccount && (
                <div className="flex justify-between gap-4 pt-3">
                  <dt className="text-slate-500 dark:text-slate-400">Account</dt>
                  <dd className="font-medium text-slate-900 dark:text-white text-right">
                    {selectedAccount.type} •••• {selectedAccount.accountNumber.slice(-4)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4 pt-3">
                <dt className="text-slate-500 dark:text-slate-400">Base Amount</dt>
                <dd className="font-medium text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(Number(selectedTx.sendAmount || 0))}
                </dd>
              </div>
              <div className="flex justify-between gap-4 pt-3">
                <dt className="text-slate-500 dark:text-slate-400">Fee</dt>
                <dd className="font-medium text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(Number(selectedTx.fee || 0))}
                </dd>
              </div>
              {selectedTx.transferMethod && (
                <div className="flex justify-between gap-4 pt-3">
                  <dt className="text-slate-500 dark:text-slate-400">Method</dt>
                  <dd className="font-medium text-slate-900 dark:text-white text-right">
                    {String(selectedTx.transferMethod)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between items-center gap-4 pt-3">
                <dt className="text-slate-500 dark:text-slate-400">Reference</dt>
                <dd className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-slate-900 dark:text-white">
                  <span>{selectedTx.referenceNumber || selectedTx.id}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(selectedTx.referenceNumber || selectedTx.id)}
                    aria-label="Copy reference number"
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                  >
                    {copiedRef ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </dd>
              </div>
            </dl>

            <div className="px-5 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <Link
                to="/history"
                onClick={() => setSelectedTx(null)}
                className="px-4 py-2 rounded-lg bg-[#0B192C] hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold"
              >
                Open in Full Ledger
              </Link>
            </div>
          </div>
        </div>
      )}
      <CustomerLedgerModal
        open={showVerifiedLedger}
        onClose={() => setShowVerifiedLedger(false)}
      />
    </section>
  );
};
