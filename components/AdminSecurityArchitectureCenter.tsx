import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  Webhook,
} from 'lucide-react';
import { authFetch } from '../services/authSession';
import { formatMinorUnits } from '../utils/money';

type SecurityTab = 'overview' | 'tests' | 'fraud' | 'sessions' | 'audit' | 'specs';

interface SecurityControlItem {
  id: string;
  name: string;
  state: 'active' | 'ready' | 'fail_closed' | 'alert';
  mode: string;
}

interface SecurityOverview {
  success: boolean;
  generatedAt: string;
  summary: {
    activeSessions: number;
    fraudAlertsTotal: number;
    unresolvedFraudAlerts: number;
    auditLogCount: number;
    auditChainValid: boolean;
    globalDailyLimitUsd: number;
    highValueThresholdUsd: number;
    encryptionConfigured: boolean;
    webhookSecretConfigured: boolean;
    stripeWebhookSecretConfigured: boolean;
    postgresConfigured: boolean;
  };
  controls: SecurityControlItem[];
  postgresRls: { configured: boolean; mode: string; features: string[] };
}

interface TestResult {
  id: string;
  control: string;
  status: 'passed' | 'failed';
  durationMs: number;
  detail: string;
}

interface TestReport {
  executedAt: string;
  total: number;
  passed: number;
  failed: number;
  allPassed: boolean;
  results: TestResult[];
}

interface FraudAlert {
  alertId: string;
  email: string;
  action: string;
  amountMinor: number;
  currency: string;
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  decision: 'allow' | 'flag_review' | 'block';
  reasons: string[];
  ipAddress: string;
  deviceLabel: string;
  createdAt: string;
  resolved: boolean;
  resolvedBy?: string;
  resolutionNote?: string;
}

interface SessionRow {
  jti: string;
  email: string;
  role: string;
  deviceLabel: string;
  ipAddress: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  revoked: boolean;
}

interface AuditLogRow {
  auditId: string;
  sequenceNumber: number;
  category: string;
  eventType: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
  actorEmail: string;
  actorRole: string;
  targetRef: string;
  detail: string;
  ipAddress: string;
  createdAt: string;
  prevHash: string;
  entryHash: string;
}

interface Props {
  addToast?: (type: 'success' | 'error' | 'warning' | 'info', title: string, message: string) => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function shortHash(h: string): string {
  if (!h) return '—';
  return h.length > 14 ? `${h.slice(0, 8)}…${h.slice(-6)}` : h;
}

export const AdminSecurityArchitectureCenter: React.FC<Props> = ({ addToast }) => {
  const [tab, setTab] = useState<SecurityTab>('overview');
  const [overview, setOverview] = useState<SecurityOverview | null>(null);
  const [testReport, setTestReport] = useState<TestReport | null>(null);
  const [fraudAlerts, setFraudAlerts] = useState<FraudAlert[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [auditChainValid, setAuditChainValid] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [runningTests, setRunningTests] = useState<boolean>(false);
  const [webhookProbe, setWebhookProbe] = useState<{ mode: string; verified: boolean; reason: string } | null>(null);

  // Daily limit form
  const [limitInputUsd, setLimitInputUsd] = useState<string>('10000');
  const [limitEmail, setLimitEmail] = useState<string>('');
  const [savingLimit, setSavingLimit] = useState<boolean>(false);

  // Alert resolution
  const [resolvingAlertId, setResolvingAlertId] = useState<string | null>(null);
  const [resolveNote, setResolveNote] = useState<string>('');

  // Artifact viewer
  const [artifactKey, setArtifactKey] = useState<'rls-sql' | 'sqlalchemy' | 'pydantic'>('rls-sql');
  const [artifactContent, setArtifactContent] = useState<{ name: string; content: string } | null>(null);

  const notify = useCallback(
    (type: 'success' | 'error' | 'warning' | 'info', msg: string) => {
      if (addToast) addToast(type, 'Security Architecture', msg);
    },
    [addToast]
  );

  const loadOverview = useCallback(async () => {
    try {
      const res = await authFetch('/api/admin/security/architecture-overview');
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setOverview(data);
        setLimitInputUsd(String(data.summary.globalDailyLimitUsd || 10000));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFraud = useCallback(async () => {
    const res = await authFetch('/api/admin/security/fraud-alerts');
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) setFraudAlerts(data.alerts || []);
  }, []);

  const loadSessions = useCallback(async () => {
    const res = await authFetch('/api/admin/security/sessions');
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) setSessions(data.sessions || []);
  }, []);

  const loadAudit = useCallback(async () => {
    const res = await authFetch('/api/admin/security/audit-logs?limit=120');
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      setAuditLogs(data.logs || []);
      setAuditChainValid(Boolean(data.chain?.valid));
    }
  }, []);

  const loadArtifact = useCallback(async (key: 'rls-sql' | 'sqlalchemy' | 'pydantic') => {
    const res = await authFetch(`/api/admin/security/artifacts/${key}`);
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      setArtifactContent({ name: data.name, content: data.content });
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (tab === 'fraud') void loadFraud();
    if (tab === 'sessions') void loadSessions();
    if (tab === 'audit') void loadAudit();
    if (tab === 'specs') void loadArtifact(artifactKey);
  }, [tab, artifactKey, loadFraud, loadSessions, loadAudit, loadArtifact]);

  const handleRunTests = async () => {
    setRunningTests(true);
    try {
      const res = await authFetch('/api/admin/security/run-tests', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data.report) {
        setTestReport(data.report);
        notify(
          data.report.allPassed ? 'success' : 'warning',
          `Security tests complete: ${data.report.passed}/${data.report.total} passed.`
        );
        void loadOverview();
      } else {
        notify('error', data?.message || 'Security tests failed to run.');
      }
    } finally {
      setRunningTests(false);
    }
  };

  const handleWebhookProbe = async (mode: 'valid' | 'invalid' | 'expired') => {
    const res = await authFetch('/api/admin/security/verify-webhook-sample', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      setWebhookProbe({ mode, verified: Boolean(data.verified), reason: data.reason });
    }
  };

  const handleSaveLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(limitInputUsd);
    if (!Number.isFinite(num) || num < 100) {
      notify('warning', 'Daily limit must be at least $100.00.');
      return;
    }
    setSavingLimit(true);
    try {
      const res = await authFetch('/api/admin/security/daily-limit', {
        method: 'POST',
        body: JSON.stringify({
          dailyLimitUsd: num,
          ...(limitEmail.trim() ? { email: limitEmail.trim() } : {}),
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        notify('success', `Updated daily withdrawal limit for ${data.scope} to $${data.dailyLimitUsd.toLocaleString('en-US')}.`);
        setLimitEmail('');
        void loadOverview();
      } else {
        notify('error', data?.message || 'Could not update daily limit.');
      }
    } finally {
      setSavingLimit(false);
    }
  };

  const handleRevokeSession = async (jti: string) => {
    const res = await authFetch(`/api/admin/security/sessions/${encodeURIComponent(jti)}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      notify('success', 'Device session revoked.');
      void loadSessions();
      void loadOverview();
    } else {
      notify('error', data?.message || 'Could not revoke session.');
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    const res = await authFetch(`/api/admin/security/fraud-alerts/${encodeURIComponent(alertId)}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ note: resolveNote.trim() || 'Reviewed and cleared by administrator.' }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      setResolvingAlertId(null);
      setResolveNote('');
      notify('success', 'Fraud alert resolved.');
      void loadFraud();
      void loadOverview();
    }
  };

  const downloadArtifact = () => {
    if (!artifactContent) return;
    const blob = new Blob([artifactContent.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifactContent.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Bank Security Architecture
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Argon2id · Rate Limiting · HMAC Webhooks · Zod Validation · MFA · Device Sessions · Fraud Monitoring · Daily Limits · Audit Chain
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('tests');
              void handleRunTests();
            }}
            disabled={runningTests}
            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{runningTests ? 'Running Tests…' : 'Run Security Self-Test'}</span>
          </button>
          <button
            type="button"
            onClick={() => void loadOverview()}
            aria-label="Refresh security architecture"
            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">Controls Online</div>
            <div className="text-xl font-semibold font-mono tabular-nums mt-1">
              {overview.controls.filter((c) => c.state === 'active' || c.state === 'ready').length}/{overview.controls.length}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">All 20 tracked</div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">Active Sessions</div>
            <div className="text-xl font-semibold font-mono tabular-nums mt-1">{overview.summary.activeSessions}</div>
            <div className="text-xs text-slate-500 mt-0.5">Tracked JWT devices</div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">Open Fraud Alerts</div>
            <div className="text-xl font-semibold font-mono tabular-nums mt-1">{overview.summary.unresolvedFraudAlerts}</div>
            <div className="text-xs text-slate-500 mt-0.5">{overview.summary.fraudAlertsTotal} total recorded</div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">Daily Limit (USD)</div>
            <div className="text-xl font-semibold font-mono tabular-nums mt-1">
              ${overview.summary.globalDailyLimitUsd.toLocaleString('en-US')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Default per customer</div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">Audit Chain</div>
            <div className="text-xl font-semibold tabular-nums mt-1 flex items-center gap-1.5">
              {overview.summary.auditChainValid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              )}
              <span>{overview.summary.auditChainValid ? 'Intact' : 'Alert'}</span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5 font-mono">{overview.summary.auditLogCount} records</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-6 overflow-x-auto">
        {(
          [
            { id: 'overview', label: '20 Controls Matrix' },
            { id: 'tests', label: 'Automated Tests & Webhooks' },
            { id: 'fraud', label: 'Fraud Alerts & Daily Limits' },
            { id: 'sessions', label: 'Active Devices & Sessions' },
            { id: 'audit', label: 'Immutable Audit Logs' },
            { id: 'specs', label: 'SQL RLS & Python Specs' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && overview && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-medium">Security Control</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Active Implementation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {overview.controls.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">{c.name}</td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          c.state === 'active'
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : c.state === 'ready'
                              ? 'text-sky-700 dark:text-sky-400 font-medium'
                              : c.state === 'fail_closed'
                                ? 'text-amber-700 dark:text-amber-400 font-medium'
                                : 'text-rose-700 dark:text-rose-400 font-medium'
                        }
                      >
                        {c.state === 'active'
                          ? 'Active'
                          : c.state === 'ready'
                            ? 'Ready (env needed)'
                            : c.state === 'fail_closed'
                              ? 'Fail-Closed (set secret)'
                              : 'Attention'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">{c.mode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tests & Webhook Probe */}
      {tab === 'tests' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold">Live Automated Security Verification</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Executes real cryptographic, validation, webhook replay, limit, fraud, and artifact checks against the live server.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunTests}
                disabled={runningTests}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                {runningTests ? 'Running…' : 'Run All Checks'}
              </button>
            </div>
            {testReport && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {testReport.results.map((r) => (
                  <div key={r.id} className="px-4 py-3 flex items-start justify-between gap-4 text-xs">
                    <div className="flex items-start gap-2.5">
                      {r.status === 'passed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                      )}
                      <div>
                        <div className="font-medium text-slate-900 dark:text-white">{r.control}</div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">{r.detail}</div>
                      </div>
                    </div>
                    <div className="font-mono text-slate-500 whitespace-nowrap tabular-nums">{r.durationMs} ms</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Webhook className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <h3 className="text-base font-semibold">HMAC-SHA256 Webhook Signature Probe</h3>
            </div>
            <p className="text-xs text-slate-500">
              Test live webhook signature verification against valid, tampered, and expired (&gt;5 minute replay window) payloads.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleWebhookProbe('valid')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Test Valid Signature
              </button>
              <button
                type="button"
                onClick={() => handleWebhookProbe('invalid')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Test Invalid Signature
              </button>
              <button
                type="button"
                onClick={() => handleWebhookProbe('expired')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Test Expired Timestamp
              </button>
            </div>
            {webhookProbe && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3.5 py-2.5 text-xs">
                <span className="font-mono font-semibold uppercase">{webhookProbe.mode}</span> ·{' '}
                <span className={webhookProbe.verified ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-rose-700 dark:text-rose-400 font-medium'}>
                  {webhookProbe.verified ? 'ACCEPTED' : 'REJECTED'}
                </span>{' '}
                · {webhookProbe.reason}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fraud & Daily Limits */}
      {tab === 'fraud' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveLimit}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Daily Withdrawal Limit (USD)
              </label>
              <input
                type="number"
                min="100"
                step="50"
                value={limitInputUsd}
                onChange={(e) => setLimitInputUsd(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Customer Email (leave blank to update global default)
              </label>
              <input
                type="email"
                value={limitEmail}
                onChange={(e) => setLimitEmail(e.target.value)}
                placeholder="global default"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingLimit}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {savingLimit ? 'Saving…' : 'Update Limit'}
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] overflow-hidden">
            {fraudAlerts.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>No suspicious activity alerts recorded.</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {fraudAlerts.map((a) => (
                  <div key={a.alertId} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                        <span className="font-mono font-semibold">{a.alertId}</span>
                        <span>· {a.email}</span>
                        <span>· Score {a.riskScore}/100 ({a.riskLevel})</span>
                        <span>· {formatMinorUnits(a.amountMinor, a.currency)}</span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-400">{a.reasons.join(' · ')}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {a.deviceLabel} · IP {a.ipAddress} · {formatDate(a.createdAt)}
                      </div>
                    </div>
                    <div>
                      {a.resolved ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          Resolved by {a.resolvedBy || 'system'}
                        </span>
                      ) : resolvingAlertId === a.alertId ? (
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={resolveNote}
                            onChange={(e) => setResolveNote(e.target.value)}
                            placeholder="Review note…"
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleResolveAlert(a.alertId)}
                            className="px-2.5 py-1 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-medium cursor-pointer"
                          >
                            Close
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setResolvingAlertId(a.alertId)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium cursor-pointer"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sessions */}
      {tab === 'sessions' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-medium">User / Role</th>
                  <th className="py-3 px-4 font-medium">Device</th>
                  <th className="py-3 px-4 font-medium">IP Address</th>
                  <th className="py-3 px-4 font-medium">Last Seen</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {sessions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No active tracked device sessions yet.
                    </td>
                  </tr>
                ) : (
                  sessions.map((s) => (
                    <tr key={s.jti}>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">{s.email}</div>
                        <div className="text-[11px] text-slate-500">{s.role}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                          <span>{s.deviceLabel}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">{s.ipAddress}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{formatDate(s.lastSeenAt)}</td>
                      <td className="py-3 px-4">
                        {s.revoked ? (
                          <span className="text-rose-600">Revoked</span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400">Active</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!s.revoked && (
                          <button
                            type="button"
                            onClick={() => handleRevokeSession(s.jti)}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Revoke</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Immutable Audit Logs */}
      {tab === 'audit' && (
        <div className="space-y-3">
          <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              SHA-256 hash chain {auditChainValid ? 'verified intact' : 'integrity error detected'} · {auditLogs.length} immutable record(s)
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-4 font-medium">Seq / ID</th>
                    <th className="py-2.5 px-4 font-medium">Event</th>
                    <th className="py-2.5 px-4 font-medium">Actor</th>
                    <th className="py-2.5 px-4 font-medium">Detail</th>
                    <th className="py-2.5 px-4 font-medium">Hash</th>
                    <th className="py-2.5 px-4 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {auditLogs.map((l) => (
                    <tr key={l.auditId}>
                      <td className="py-2.5 px-4 font-mono whitespace-nowrap">#{l.sequenceNumber}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900 dark:text-white">{l.eventType}</div>
                        <div className="text-[10px] text-slate-500">{l.category} · {l.severity}</div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">{l.actorEmail}</td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300 max-w-md">{l.detail}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-500">{shortHash(l.entryHash)}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-500 text-right whitespace-nowrap">
                        {formatDate(l.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Companion Specs */}
      {tab === 'specs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'rls-sql', label: 'PostgreSQL RLS SQL' },
                  { id: 'sqlalchemy', label: 'SQLAlchemy 2.0 ORM' },
                  { id: 'pydantic', label: 'Pydantic v2 Schemas' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setArtifactKey(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    artifactKey === item.id
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {artifactContent && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(artifactContent.content).catch(() => {});
                    notify('info', `Copied ${artifactContent.name}.`);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={downloadArtifact}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-4 overflow-x-auto">
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-3 font-mono">
              <Code2 className="w-3.5 h-3.5" />
              <span>{artifactContent?.name || 'Loading…'}</span>
            </div>
            <pre className="text-[11px] leading-relaxed font-mono whitespace-pre">
              {artifactContent?.content || 'Loading specification…'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
