import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  GitCompare,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { authFetch } from '../services/authSession';
import { formatMinorUnits, generateIdempotencyKey } from '../utils/money';

type LedgerTab = 'trial-balance' | 'journals' | 'reconciliation' | 'reversals' | 'idempotency';

interface CoaAccount {
  code: string;
  name: string;
  accountClass: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  currency: string;
}

interface TrialBalanceAccountRow {
  accountCode: string;
  accountName: string;
  accountClass: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  currency: string;
  debitMinor: number;
  creditMinor: number;
  netBalanceMinor: number;
  normalSide: 'debit' | 'credit';
  lineCount: number;
  ownerEmail?: string;
  accountId?: string;
}

interface TrialBalanceData {
  currency: string;
  balanced: boolean;
  totalDebitsMinor: number;
  totalCreditsMinor: number;
  varianceMinor: number;
  byClassMinor: Record<'asset' | 'liability' | 'equity' | 'revenue' | 'expense', number>;
  accounts: TrialBalanceAccountRow[];
}

interface ChainIntegrityData {
  valid: boolean;
  checkedEntries: number;
  lastHash: string;
  errors: Array<{ entryId: string; sequenceNumber: number; reason: string }>;
}

interface LedgerLine {
  lineNumber: number;
  accountCode: string;
  accountName: string;
  accountClass: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  side: 'debit' | 'credit';
  amountMinor: number;
  currency: string;
  ownerUserId?: string;
  ownerEmail?: string;
  accountId?: string;
  memo?: string;
}

interface ReversalLink {
  originalEntryId: string;
  reversalEntryId: string;
  reason: string;
  reversedBy: string;
  reversedByRole: string;
  reversedAt: string;
  amountMinor: number;
  currency: string;
}

interface JournalEntryRow {
  entryId: string;
  sequenceNumber: number;
  type: string;
  status: 'posted';
  currency: string;
  totalDebitMinor: number;
  totalCreditMinor: number;
  description: string;
  referenceNumber: string;
  externalTxId?: string;
  idempotencyKey?: string;
  reversesEntryId?: string;
  postedAt: string;
  postedBy: string;
  postedByRole: string;
  sourceChannel: string;
  lines: LedgerLine[];
  prevHash: string;
  entryHash: string;
  reversalLink?: ReversalLink | null;
}

interface ReconciliationException {
  id: string;
  type: string;
  severity: 'high' | 'medium' | 'low';
  source: string;
  reference: string;
  expectedMinor: number;
  actualMinor: number;
  varianceMinor: number;
  currency: string;
  detail: string;
  resolved: boolean;
  resolutionNote?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

interface ReconciliationRun {
  runId: string;
  executedAt: string;
  executedBy: string;
  currency: string;
  chainIntegrityValid: boolean;
  chainErrorCount: number;
  trialBalanceBalanced: boolean;
  totalDebitsMinor: number;
  totalCreditsMinor: number;
  trialVarianceMinor: number;
  journalCount: number;
  checkedAccounts: number;
  checkedGiftCardOrders: number;
  checkedPaymentIntents: number;
  checkedWebhooks: number;
  matchedCount: number;
  exceptionCount: number;
  unresolvedCount: number;
  exceptions: ReconciliationException[];
}

interface IdempotencyRow {
  idempotencyKey: string;
  scope: string;
  actorKey: string;
  requestHash: string;
  status: 'in_flight' | 'completed';
  httpStatus?: number;
  createdAt: string;
  completedAt?: string;
  replayCount: number;
}

interface OverviewResponse {
  success: boolean;
  defaultCurrency: string;
  journalCount: number;
  reversalCount: number;
  idempotencyKeyCount: number;
  reconciliationRunCount: number;
  chainIntegrity: ChainIntegrityData;
  trialBalance: TrialBalanceData;
  latestReconciliation: ReconciliationRun | null;
  chartOfAccounts: CoaAccount[];
  recentJournals: JournalEntryRow[];
  reversals: ReversalLink[];
  reconciliationRuns: ReconciliationRun[];
  idempotencyRecent: IdempotencyRow[];
}

interface AdminCoreLedgerCenterProps {
  addToast?: (type: 'success' | 'error' | 'warning' | 'info', title: string, message: string) => void;
}

async function safeJson<T = any>(res: Response): Promise<T | null> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return null;
  return res.json().catch(() => null);
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function shortHash(h: string): string {
  if (!h) return '—';
  return h.length > 14 ? `${h.slice(0, 8)}…${h.slice(-6)}` : h;
}

function entryTypeLabel(t: string): string {
  return String(t || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const AdminCoreLedgerCenter: React.FC<AdminCoreLedgerCenterProps> = ({ addToast }) => {
  const [activeTab, setActiveTab] = useState<LedgerTab>('trial-balance');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [journals, setJournals] = useState<JournalEntryRow[]>([]);
  const [journalTotal, setJournalTotal] = useState<number>(0);
  const [journalQuery, setJournalQuery] = useState<string>('');
  const [journalTypeFilter, setJournalTypeFilter] = useState<string>('all');
  const [expandedEntryId, setExpandedEntryId] = useState<string | null>(null);
  const [idempotencyRows, setIdempotencyRows] = useState<IdempotencyRow[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [verifyingChain, setVerifyingChain] = useState<boolean>(false);
  const [runningRecon, setRunningRecon] = useState<boolean>(false);
  const [exportingFormat, setExportingFormat] = useState<'csv' | 'json' | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Reversal modal state
  const [reversalTarget, setReversalTarget] = useState<JournalEntryRow | null>(null);
  const [reversalReason, setReversalReason] = useState<string>('');
  const [reversalAllowOverdraft, setReversalAllowOverdraft] = useState<boolean>(false);
  const [submittingReversal, setSubmittingReversal] = useState<boolean>(false);

  // Manual balanced adjustment modal state
  const [showAdjustmentModal, setShowAdjustmentModal] = useState<boolean>(false);
  const [adjDebitCode, setAdjDebitCode] = useState<string>('1010:CASH_CLEARING_USD');
  const [adjCreditCode, setAdjCreditCode] = useState<string>('3010:BANK_CAPITAL_USD');
  const [adjAmount, setAdjAmount] = useState<string>('');
  const [adjDescription, setAdjDescription] = useState<string>('');
  const [adjIdempotencyKey, setAdjIdempotencyKey] = useState<string>(() => generateIdempotencyKey('adj'));
  const [submittingAdjustment, setSubmittingAdjustment] = useState<boolean>(false);

  // Inline exception resolve state
  const [resolvingExceptionId, setResolvingExceptionId] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState<string>('');
  const [selectedReconRunId, setSelectedReconRunId] = useState<string | null>(null);

  const notify = useCallback(
    (type: 'success' | 'error' | 'info' | 'warning', msg: string) => {
      if (addToast) {
        const title =
          type === 'success'
            ? 'Core Ledger'
            : type === 'error'
              ? 'Core Ledger Error'
              : type === 'warning'
                ? 'Core Ledger Alert'
                : 'Core Ledger';
        addToast(type, title, msg);
      }
    },
    [addToast]
  );

  const loadOverview = useCallback(async () => {
    setError(null);
    try {
      const res = await authFetch('/api/admin/ledger/overview');
      const data = await safeJson<OverviewResponse>(res);
      if (!res.ok || !data?.success) {
        setError((data as any)?.message || `Failed to load core ledger overview (${res.status}).`);
        return;
      }
      setOverview(data);
      if (Array.isArray(data.idempotencyRecent)) {
        setIdempotencyRows(data.idempotencyRecent);
      }
      if (!selectedReconRunId && data.reconciliationRuns?.[0]?.runId) {
        setSelectedReconRunId(data.reconciliationRuns[0].runId);
      }
    } catch {
      setError('Core ledger endpoint is temporarily unreachable.');
    } finally {
      setLoading(false);
    }
  }, [selectedReconRunId]);

  const loadJournals = useCallback(async (q: string, typeFilter: string) => {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (typeFilter && typeFilter !== 'all') params.set('type', typeFilter);
      params.set('limit', '80');
      const res = await authFetch(`/api/admin/ledger/journals?${params.toString()}`);
      const data = await safeJson<{ success: boolean; total: number; entries: JournalEntryRow[] }>(res);
      if (res.ok && data?.success) {
        setJournals(Array.isArray(data.entries) ? data.entries : []);
        setJournalTotal(Number(data.total || 0));
      }
    } catch {
      // Keep previous rows on transient failure
    }
  }, []);

  const loadIdempotency = useCallback(async () => {
    try {
      const res = await authFetch('/api/admin/ledger/idempotency?limit=80');
      const data = await safeJson<{ success: boolean; records: IdempotencyRow[] }>(res);
      if (res.ok && data?.success) {
        setIdempotencyRows(Array.isArray(data.records) ? data.records : []);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === 'journals') {
      void loadJournals(journalQuery, journalTypeFilter);
    } else if (activeTab === 'idempotency') {
      void loadIdempotency();
    }
  }, [activeTab, journalQuery, journalTypeFilter, loadJournals, loadIdempotency]);

  const handleRefreshAll = async () => {
    setLoading(true);
    await loadOverview();
    if (activeTab === 'journals') await loadJournals(journalQuery, journalTypeFilter);
    if (activeTab === 'idempotency') await loadIdempotency();
  };

  const handleVerifyChain = async () => {
    setVerifyingChain(true);
    try {
      const res = await authFetch('/api/admin/ledger/verify-chain');
      const data = await safeJson<{ success: boolean; chain: ChainIntegrityData; trialBalance: TrialBalanceData }>(res);
      if (!res.ok || !data?.success) {
        notify('error', `Chain verification failed (${res.status}).`);
        return;
      }
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              chainIntegrity: data.chain,
              trialBalance: data.trialBalance,
            }
          : prev
      );
      if (data.chain.valid && data.trialBalance.balanced) {
        notify(
          'success',
          `Verified ${data.chain.checkedEntries} immutable entries. Hash chain intact and trial balance exact ($0.00 variance).`
        );
      } else {
        notify(
          'warning',
          `Integrity alert: ${data.chain.errors.length} chain issue(s), variance ${formatMinorUnits(data.trialBalance.varianceMinor, data.trialBalance.currency)}.`
        );
      }
    } catch {
      notify('error', 'Unable to verify hash chain.');
    } finally {
      setVerifyingChain(false);
    }
  };

  const handleRunReconciliation = async () => {
    setRunningRecon(true);
    try {
      const res = await authFetch('/api/admin/ledger/reconcile', { method: 'POST' });
      const data = await safeJson<{ success: boolean; run: ReconciliationRun; runs: ReconciliationRun[]; message?: string }>(res);
      if (!res.ok || !data?.success || !data.run) {
        notify('error', data?.message || `Reconciliation failed (${res.status}).`);
        return;
      }
      setSelectedReconRunId(data.run.runId);
      setActiveTab('reconciliation');
      await loadOverview();
      notify(
        data.run.unresolvedCount === 0 ? 'success' : 'warning',
        `Reconciliation complete: ${data.run.matchedCount} matched, ${data.run.exceptionCount} exception(s).`
      );
    } catch {
      notify('error', 'Unable to run provider reconciliation.');
    } finally {
      setRunningRecon(false);
    }
  };

  const handleResolveException = async (runId: string, exceptionId: string) => {
    const trimmed = resolutionNote.trim();
    if (trimmed.length < 3) {
      notify('warning', 'Enter a short resolution note before closing an exception.');
      return;
    }
    try {
      const res = await authFetch(
        `/api/admin/ledger/reconcile/${encodeURIComponent(runId)}/exceptions/${encodeURIComponent(exceptionId)}/resolve`,
        {
          method: 'POST',
          body: JSON.stringify({ note: trimmed }),
        }
      );
      const data = await safeJson<{ success: boolean; message?: string }>(res);
      if (!res.ok || !data?.success) {
        notify('error', data?.message || 'Unable to resolve exception.');
        return;
      }
      setResolvingExceptionId(null);
      setResolutionNote('');
      await loadOverview();
      notify('success', 'Exception marked resolved with audit note.');
    } catch {
      notify('error', 'Failed to resolve reconciliation exception.');
    }
  };

  const handleSubmitReversal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversalTarget) return;
    if (reversalReason.trim().length < 5) {
      notify('warning', 'Audit reason must be at least 5 characters.');
      return;
    }
    setSubmittingReversal(true);
    try {
      const res = await authFetch('/api/admin/ledger/reverse', {
        method: 'POST',
        headers: { 'Idempotency-Key': generateIdempotencyKey('rev') },
        body: JSON.stringify({
          entryId: reversalTarget.entryId,
          reason: reversalReason.trim(),
          allowOverdraft: reversalAllowOverdraft,
        }),
      });
      const data = await safeJson<{ success: boolean; message?: string }>(res);
      if (!res.ok || !data?.success) {
        notify('error', data?.message || `Reversal rejected (${res.status}).`);
        return;
      }
      notify('success', data.message || `Posted immutable reversal for ${reversalTarget.entryId}.`);
      setReversalTarget(null);
      setReversalReason('');
      setReversalAllowOverdraft(false);
      await loadOverview();
      await loadJournals(journalQuery, journalTypeFilter);
    } catch {
      notify('error', 'Network error posting reversal.');
    } finally {
      setSubmittingReversal(false);
    }
  };

  const handleSubmitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(adjAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      notify('warning', 'Enter a positive USD amount.');
      return;
    }
    if (adjDebitCode === adjCreditCode) {
      notify('warning', 'Debit and credit accounts must be different.');
      return;
    }
    if (adjDescription.trim().length < 5) {
      notify('warning', 'Provide an audit description of at least 5 characters.');
      return;
    }
    setSubmittingAdjustment(true);
    try {
      const res = await authFetch('/api/admin/ledger/post-adjustment', {
        method: 'POST',
        headers: { 'Idempotency-Key': adjIdempotencyKey },
        body: JSON.stringify({
          debitAccountCode: adjDebitCode,
          creditAccountCode: adjCreditCode,
          amount: numeric,
          currency: 'USD',
          description: adjDescription.trim(),
        }),
      });
      const data = await safeJson<{ success: boolean; message?: string }>(res);
      if (!res.ok || !data?.success) {
        notify('error', data?.message || `Adjustment rejected (${res.status}).`);
        return;
      }
      const replayed = res.headers.get('Idempotency-Replayed') === 'true';
      notify('success', replayed ? `Idempotent replay: ${data.message}` : data.message || 'Adjustment posted.');
      setShowAdjustmentModal(false);
      setAdjAmount('');
      setAdjDescription('');
      setAdjIdempotencyKey(generateIdempotencyKey('adj'));
      await loadOverview();
      if (activeTab === 'journals') await loadJournals(journalQuery, journalTypeFilter);
    } catch {
      notify('error', 'Unable to post adjustment journal.');
    } finally {
      setSubmittingAdjustment(false);
    }
  };

  const handleExport = async (format: 'csv' | 'json') => {
    setExportingFormat(format);
    try {
      const res = await authFetch(`/api/admin/ledger/export?format=${format}`);
      if (!res.ok) {
        notify('error', `Export failed (${res.status}).`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `fpb-core-ledger-${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notify('success', `Downloaded double-entry ledger (${format.toUpperCase()}).`);
    } catch {
      notify('error', 'Export download failed.');
    } finally {
      setExportingFormat(null);
    }
  };

  const copyValue = (val: string, label: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedId(val);
    notify('info', `Copied ${label}.`);
    setTimeout(() => setCopiedId((prev) => (prev === val ? null : prev)), 1500);
  };

  const selectedReconRun = useMemo(() => {
    const runs = overview?.reconciliationRuns || [];
    if (selectedReconRunId) {
      return runs.find((r) => r.runId === selectedReconRunId) || runs[0] || null;
    }
    return runs[0] || null;
  }, [overview, selectedReconRunId]);

  const tb = overview?.trialBalance;
  const chain = overview?.chainIntegrity;
  const currency = overview?.defaultCurrency || 'USD';
  const coaList = overview?.chartOfAccounts || [];

  const distinctTypes = useMemo(() => {
    const base = new Set<string>([
      'opening_balance',
      'own_account_transfer',
      'p2p_transfer',
      'transfer',
      'deposit',
      'pending_deposit_hold',
      'withdrawal',
      'payment_settlement',
      'gift_card_purchase',
      'admin_credit',
      'admin_debit',
      'manual_adjustment',
      'reversal',
    ]);
    journals.forEach((j) => base.add(j.type));
    return Array.from(base);
  }, [journals]);

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Core Double-Entry Ledger
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Default currency {currency} · Integer minor-unit accounting · SHA-256 hash-chained immutable journals
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleVerifyChain}
            disabled={verifyingChain}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <ShieldCheck className={`w-3.5 h-3.5 ${verifyingChain ? 'animate-pulse' : 'text-emerald-600 dark:text-emerald-400'}`} />
            <span>{verifyingChain ? 'Verifying…' : 'Verify Chain'}</span>
          </button>
          <button
            type="button"
            onClick={handleRunReconciliation}
            disabled={runningRecon}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <GitCompare className={`w-3.5 h-3.5 ${runningRecon ? 'animate-spin' : ''}`} />
            <span>{runningRecon ? 'Reconciling…' : 'Run Reconciliation'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAdjIdempotencyKey(generateIdempotencyKey('adj'));
              setShowAdjustmentModal(true);
            }}
            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Post Adjustment</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            disabled={exportingFormat !== null}
            className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('json')}
            disabled={exportingFormat !== null}
            className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={handleRefreshAll}
            aria-label="Refresh core ledger"
            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Integrity & Trial Balance KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
            Trial Balance
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            {tb?.balanced !== false ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 self-center shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 self-center shrink-0" />
            )}
            <span className="text-lg font-semibold tabular-nums">
              {tb ? (tb.balanced ? 'Balanced' : 'Out of Balance') : '—'}
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            Variance {tb ? `${formatMinorUnits(tb.varianceMinor, currency)} (${tb.varianceMinor}¢)` : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
            Hash Chain Integrity
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            {chain?.valid !== false ? (
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 self-center shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 self-center shrink-0" />
            )}
            <span className="text-lg font-semibold tabular-nums">
              {chain ? (chain.valid ? 'Intact' : `${chain.errors.length} Broken`) : '—'}
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono truncate">
            {chain ? `${chain.checkedEntries} entries · ${shortHash(chain.lastHash)}` : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
            Total Debits (DR)
          </div>
          <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums">
            {tb ? formatMinorUnits(tb.totalDebitsMinor, currency) : '—'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {tb ? `${tb.totalDebitsMinor.toLocaleString('en-US')} minor units` : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
            Total Credits (CR)
          </div>
          <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums">
            {tb ? formatMinorUnits(tb.totalCreditsMinor, currency) : '—'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {tb ? `${tb.totalCreditsMinor.toLocaleString('en-US')} minor units` : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
            Audit Controls
          </div>
          <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums">
            {overview ? overview.journalCount.toLocaleString('en-US') : '—'}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">journals</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {overview
              ? `${overview.reversalCount} reversals · ${overview.idempotencyKeyCount} idem keys`
              : '—'}
          </div>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-6 overflow-x-auto">
        {(
          [
            { id: 'trial-balance', label: 'Trial Balance' },
            { id: 'journals', label: `Immutable Journals (${overview?.journalCount ?? 0})` },
            { id: 'reconciliation', label: `Reconciliation (${overview?.reconciliationRunCount ?? 0})` },
            { id: 'reversals', label: `Reversals & Audit (${overview?.reversalCount ?? 0})` },
            { id: 'idempotency', label: `Idempotency Log (${overview?.idempotencyKeyCount ?? 0})` },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'trial-balance' && (
        <div className="space-y-5">
          {/* Class summary line */}
          {tb && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(['asset', 'liability', 'equity', 'revenue', 'expense'] as const).map((cls) => (
                <div
                  key={cls}
                  className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3.5 py-2.5"
                >
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {cls === 'liability' ? 'Liabilities' : cls === 'asset' ? 'Assets' : cls === 'expense' ? 'Expenses' : cls}
                  </div>
                  <div className="text-sm font-semibold font-mono tabular-nums mt-0.5">
                    {formatMinorUnits(tb.byClassMinor[cls] || 0, currency)}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-medium">Account Code</th>
                    <th className="py-3 px-4 font-medium">Account Name</th>
                    <th className="py-3 px-4 font-medium">Class</th>
                    <th className="py-3 px-4 font-medium text-right">Debit (DR)</th>
                    <th className="py-3 px-4 font-medium text-right">Credit (CR)</th>
                    <th className="py-3 px-4 font-medium text-right">Net Balance</th>
                    <th className="py-3 px-4 font-medium text-right">Lines</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {!tb || tb.accounts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                        No posted double-entry journals yet. Financial transactions, deposits, withdrawals, gift card purchases, and adjustments appear here automatically in USD minor units.
                      </td>
                    </tr>
                  ) : (
                    tb.accounts.map((row) => (
                      <tr key={row.accountCode} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {row.accountCode}
                        </td>
                        <td className="py-3 px-4 text-slate-900 dark:text-slate-100">
                          <div>{row.accountName}</div>
                          {row.ownerEmail && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">{row.ownerEmail}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs capitalize text-slate-600 dark:text-slate-400">
                          {row.accountClass} · {row.normalSide}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                          {formatMinorUnits(row.debitMinor, row.currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                          {formatMinorUnits(row.creditMinor, row.currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                          <div>{formatMinorUnits(row.netBalanceMinor, row.currency)}</div>
                          <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                            {row.netBalanceMinor}¢
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                          {row.lineCount}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'journals' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={journalQuery}
                onChange={(e) => setJournalQuery(e.target.value)}
                placeholder="Search entry ID, reference, actor, description, hash, or account…"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
              />
            </div>
            <select
              value={journalTypeFilter}
              onChange={(e) => setJournalTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
            >
              <option value="all">All entry types</option>
              {distinctTypes.map((t) => (
                <option key={t} value={t}>
                  {entryTypeLabel(t)}
                </option>
              ))}
            </select>
            <div className="self-center text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
              {journals.length} of {journalTotal} shown
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] overflow-hidden">
            {journals.length === 0 ? (
              <div className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                No matching immutable journal entries.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {journals.map((j) => {
                  const isOpen = expandedEntryId === j.entryId;
                  const alreadyReversed = Boolean(j.reversalLink);
                  const canReverse = j.type !== 'reversal' && !alreadyReversed;
                  return (
                    <div key={j.entryId} className="bg-white dark:bg-[#0F141E]">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setExpandedEntryId(isOpen ? null : j.entryId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setExpandedEntryId(isOpen ? null : j.entryId);
                          }
                        }}
                        className="px-4 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 flex flex-col md:flex-row md:items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {isOpen ? (
                            <ChevronDown className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                #{j.sequenceNumber}
                              </span>
                              <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{j.entryId}</span>
                              <span className="text-slate-300 dark:text-slate-700">·</span>
                              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                {entryTypeLabel(j.type)}
                              </span>
                              {alreadyReversed && (
                                <>
                                  <span className="text-slate-300 dark:text-slate-700">·</span>
                                  <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                    Reversed by {j.reversalLink?.reversalEntryId}
                                  </span>
                                </>
                              )}
                              {j.reversesEntryId && (
                                <>
                                  <span className="text-slate-300 dark:text-slate-700">·</span>
                                  <span className="text-xs font-medium text-sky-700 dark:text-sky-400">
                                    Reverses {j.reversesEntryId}
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                              {j.description} · Ref {j.referenceNumber} · {j.postedBy} ({j.postedByRole})
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0 pl-6 md:pl-0">
                          <div className="text-right">
                            <div className="text-sm font-mono font-semibold tabular-nums">
                              {formatMinorUnits(j.totalDebitMinor, j.currency)}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatDateTime(j.postedAt)}
                            </div>
                          </div>
                          {canReverse && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setReversalTarget(j);
                                setReversalReason('');
                                setReversalAllowOverdraft(false);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-300 dark:hover:border-rose-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reverse</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isOpen && (
                        <div className="px-4 sm:px-10 pb-4 pt-2 bg-slate-50/60 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
                          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E]">
                            <table className="w-full text-xs text-left border-collapse">
                              <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                  <th className="py-2 px-3 font-medium">Account</th>
                                  <th className="py-2 px-3 font-medium">Memo</th>
                                  <th className="py-2 px-3 font-medium text-right">Debit (DR)</th>
                                  <th className="py-2 px-3 font-medium text-right">Credit (CR)</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                                {j.lines.map((line) => (
                                  <tr key={`${j.entryId}-${line.lineNumber}`}>
                                    <td className="py-2 px-3">
                                      <div className="font-mono text-slate-800 dark:text-slate-200">{line.accountCode}</div>
                                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {line.accountName} ({line.accountClass})
                                      </div>
                                    </td>
                                    <td className="py-2 px-3 text-slate-600 dark:text-slate-400">{line.memo || '—'}</td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                                      {line.side === 'debit' ? (
                                        <span className="text-slate-900 dark:text-white font-medium">
                                          {formatMinorUnits(line.amountMinor, line.currency)}{' '}
                                          <span className="text-[10px] text-slate-400">({line.amountMinor}¢)</span>
                                        </span>
                                      ) : (
                                        <span className="text-slate-300 dark:text-slate-700">—</span>
                                      )}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                                      {line.side === 'credit' ? (
                                        <span className="text-slate-900 dark:text-white font-medium">
                                          {formatMinorUnits(line.amountMinor, line.currency)}{' '}
                                          <span className="text-[10px] text-slate-400">({line.amountMinor}¢)</span>
                                        </span>
                                      ) : (
                                        <span className="text-slate-300 dark:text-slate-700">—</span>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot>
                                <tr className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 font-mono font-semibold">
                                  <td colSpan={2} className="py-2 px-3 text-slate-600 dark:text-slate-300">
                                    Invariant check: DR === CR
                                  </td>
                                  <td className="py-2 px-3 text-right tabular-nums">
                                    {formatMinorUnits(j.totalDebitMinor, j.currency)}
                                  </td>
                                  <td className="py-2 px-3 text-right tabular-nums">
                                    {formatMinorUnits(j.totalCreditMinor, j.currency)}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] px-3 py-2">
                              <span className="truncate">prev: {shortHash(j.prevHash)}</span>
                              <button
                                type="button"
                                onClick={() => copyValue(j.prevHash, 'previous hash')}
                                className="text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] px-3 py-2">
                              <span className="truncate">hash: {shortHash(j.entryHash)}</span>
                              <button
                                type="button"
                                onClick={() => copyValue(j.entryHash, 'entry hash')}
                                className="text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {j.idempotencyKey && (
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                              <KeyRound className="w-3 h-3" />
                              <span>Idempotency-Key: {j.idempotencyKey}</span>
                              {copiedId === j.entryHash && <span className="text-emerald-600">· copied</span>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'reconciliation' && (
        <div className="space-y-5">
          {!selectedReconRun ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-10 text-center space-y-3">
              <GitCompare className="w-6 h-6 text-slate-400 mx-auto" />
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No reconciliation runs recorded yet
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Run reconciliation to verify the SHA-256 chain, trial balance, customer subledgers, gift card provider orders, payment intents, and webhook references.
              </p>
              <button
                type="button"
                onClick={handleRunReconciliation}
                disabled={runningRecon}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {runningRecon ? 'Running…' : 'Run Reconciliation Now'}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  Run <span className="font-mono font-semibold text-slate-900 dark:text-white">{selectedReconRun.runId}</span> ·{' '}
                  {formatDateTime(selectedReconRun.executedAt)} · Executed by {selectedReconRun.executedBy}
                </div>
                <select
                  value={selectedReconRun.runId}
                  onChange={(e) => setSelectedReconRunId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                >
                  {(overview?.reconciliationRuns || []).map((r) => (
                    <option key={r.runId} value={r.runId}>
                      {r.runId} ({r.exceptionCount} exc · {formatDateTime(r.executedAt)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">Matched</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {selectedReconRun.matchedCount}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">Exceptions</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                    {selectedReconRun.exceptionCount}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">Unresolved</div>
                  <div className="text-lg font-semibold font-mono tabular-nums">
                    {selectedReconRun.unresolvedCount}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">Accounts Checked</div>
                  <div className="text-lg font-semibold font-mono tabular-nums">
                    {selectedReconRun.checkedAccounts}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">Orders / Intents / Hooks</div>
                  <div className="text-lg font-semibold font-mono tabular-nums">
                    {selectedReconRun.checkedGiftCardOrders}/{selectedReconRun.checkedPaymentIntents}/{selectedReconRun.checkedWebhooks}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] overflow-hidden">
                {selectedReconRun.exceptions.length === 0 ? (
                  <div className="py-10 px-4 text-center text-sm text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Zero exceptions detected across subledgers, providers, and hash chain.</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-500">
                          <th className="py-3 px-4 font-medium">Type & Source</th>
                          <th className="py-3 px-4 font-medium">Reference / Detail</th>
                          <th className="py-3 px-4 font-medium text-right">Expected</th>
                          <th className="py-3 px-4 font-medium text-right">Actual</th>
                          <th className="py-3 px-4 font-medium text-right">Variance</th>
                          <th className="py-3 px-4 font-medium">Status / Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {selectedReconRun.exceptions.map((ex) => (
                          <tr key={ex.id}>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="font-medium text-slate-900 dark:text-white">{entryTypeLabel(ex.type)}</div>
                              <div className="text-[11px] text-slate-500">
                                {ex.source} · {ex.severity}
                              </div>
                            </td>
                            <td className="py-3 px-4 max-w-sm">
                              <div className="font-mono text-slate-800 dark:text-slate-200">{ex.reference}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5">{ex.detail}</div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">
                              {formatMinorUnits(ex.expectedMinor, ex.currency)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">
                              {formatMinorUnits(ex.actualMinor, ex.currency)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                              {formatMinorUnits(ex.varianceMinor, ex.currency)}
                            </td>
                            <td className="py-3 px-4">
                              {ex.resolved ? (
                                <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                                  <div className="font-medium">Resolved by {ex.resolvedBy}</div>
                                  <div className="text-slate-500">{ex.resolutionNote}</div>
                                </div>
                              ) : resolvingExceptionId === ex.id ? (
                                <div className="flex flex-col gap-1.5 min-w-[200px]">
                                  <input
                                    type="text"
                                    value={resolutionNote}
                                    onChange={(e) => setResolutionNote(e.target.value)}
                                    placeholder="Audit resolution note…"
                                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                                  />
                                  <div className="flex gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleResolveException(selectedReconRun.runId, ex.id)}
                                      className="px-2.5 py-1 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11px] font-medium cursor-pointer"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setResolvingExceptionId(null);
                                        setResolutionNote('');
                                      }}
                                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setResolvingExceptionId(ex.id);
                                    setResolutionNote('');
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium whitespace-nowrap cursor-pointer"
                                >
                                  Resolve
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'reversals' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-medium">Original Entry</th>
                  <th className="py-3 px-4 font-medium">Reversal Entry</th>
                  <th className="py-3 px-4 font-medium">Audit Reason</th>
                  <th className="py-3 px-4 font-medium">Authorized By</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-4 font-medium text-right">Reversed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {!overview?.reversals || overview.reversals.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                      No reversals posted. Originals are never deleted; reversals always create linked mirror entries.
                    </td>
                  </tr>
                ) : (
                  overview.reversals.map((rev) => (
                    <tr key={rev.originalEntryId}>
                      <td className="py-3 px-4 font-mono text-slate-800 dark:text-slate-200">{rev.originalEntryId}</td>
                      <td className="py-3 px-4 font-mono text-sky-700 dark:text-sky-400">{rev.reversalEntryId}</td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 max-w-sm">{rev.reason}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                        {rev.reversedBy} · {rev.reversedByRole}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                        {formatMinorUnits(rev.amountMinor, rev.currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(rev.reversedAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'idempotency' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-medium">Idempotency-Key</th>
                  <th className="py-3 px-4 font-medium">Scope</th>
                  <th className="py-3 px-4 font-medium">Actor</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Replays</th>
                  <th className="py-3 px-4 font-medium">Payload Hash</th>
                  <th className="py-3 px-4 font-medium text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {idempotencyRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                      No idempotency keys recorded yet. Every mutating financial request automatically attaches a replay-safe key.
                    </td>
                  </tr>
                ) : (
                  idempotencyRows.map((row) => (
                    <tr key={`${row.scope}-${row.actorKey}-${row.idempotencyKey}`}>
                      <td className="py-3 px-4 font-mono text-slate-800 dark:text-slate-200 max-w-[240px] truncate">
                        {row.idempotencyKey}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{row.scope}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{row.actorKey}</td>
                      <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">
                        {row.status} {row.httpStatus ? `· ${row.httpStatus}` : ''}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{row.replayCount}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{shortHash(row.requestHash)}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(row.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Auditable Reversal Modal */}
      {reversalTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Post Auditable Mirror Reversal
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Original entry <span className="font-mono">{reversalTarget.entryId}</span> remains immutable. A new linked entry swaps every debit and credit leg.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReversalTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReversal} className="mt-5 space-y-4">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3.5 py-2.5 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Original amount</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatMinorUnits(reversalTarget.totalDebitMinor, reversalTarget.currency)} ({reversalTarget.totalDebitMinor}¢)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference</span>
                  <span className="font-mono">{reversalTarget.referenceNumber}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Audit Reason (required, min 5 characters)
                </label>
                <textarea
                  rows={3}
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  placeholder="e.g., Duplicate payment rail settlement reversed per compliance review #CR-1042"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reversalAllowOverdraft}
                  onChange={(e) => setReversalAllowOverdraft(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>Allow overdraft override if reversing a credit would leave an affected customer account negative</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReversalTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReversal}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submittingReversal ? 'Posting Reversal…' : 'Confirm Immutable Reversal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Balanced Manual COA Adjustment Modal */}
      {showAdjustmentModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Post Balanced General Ledger Adjustment
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Enforces DR === CR in USD integer minor units with replay protection.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdjustmentModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAdjustment} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Debit Account (DR)
                </label>
                <select
                  value={adjDebitCode}
                  onChange={(e) => setAdjDebitCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                >
                  {coaList.map((c) => (
                    <option key={`dr-${c.code}`} value={c.code}>
                      {c.code} — {c.name} ({c.accountClass})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Credit Account (CR)
                </label>
                <select
                  value={adjCreditCode}
                  onChange={(e) => setAdjCreditCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                >
                  {coaList.map((c) => (
                    <option key={`cr-${c.code}`} value={c.code}>
                      {c.code} — {c.name} ({c.accountClass})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Amount (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Audit Description
                </label>
                <textarea
                  rows={2}
                  value={adjDescription}
                  onChange={(e) => setAdjDescription(e.target.value)}
                  placeholder="e.g., Month-end treasury fee accrual reclassification"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
              </div>

              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Idempotency-Key: {adjIdempotencyKey}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustmentModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAdjustment}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submittingAdjustment ? 'Posting…' : 'Post Balanced Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
