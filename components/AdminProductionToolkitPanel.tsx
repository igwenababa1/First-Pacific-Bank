import React, { useState, useEffect, useCallback } from 'react';
import {
  Bug,
  Activity,
  Gauge,
  KeyRound,
  ShieldCheck,
  GitBranch,
  RefreshCw,
  Play,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Terminal,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { authFetch } from '../services/authSession';
import { isSentryClientActive, captureSentryError } from '../services/sentryClient';

interface AdminProductionToolkitPanelProps {
  addToast?: (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => void;
}

type ToolkitTab = 'sentry' | 'grafana' | 'k6' | 'gitleaks' | 'owasp_zap' | 'rederive';

const REDERIVE_STORAGE_KEY = 'fpb_rederive_understood_nodes_v1';

export const AdminProductionToolkitPanel: React.FC<AdminProductionToolkitPanelProps> = ({ addToast }) => {
  const [activeTab, setActiveTab] = useState<ToolkitTab>('sentry');
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [overview, setOverview] = useState<any>(null);

  // k6 Load Benchmark state
  const [k6Target, setK6Target] = useState('/api/health');
  const [k6Vus, setK6Vus] = useState(8);
  const [k6Requests, setK6Requests] = useState(40);
  const [k6Running, setK6Running] = useState(false);
  const [k6Result, setK6Result] = useState<any>(null);

  // Gitleaks state
  const [gitleaksRunning, setGitleaksRunning] = useState(false);
  const [gitleaksResult, setGitleaksResult] = useState<any>(null);

  // OWASP ZAP state
  const [zapRunning, setZapRunning] = useState(false);
  const [zapResult, setZapResult] = useState<any>(null);

  // Sentry test state
  const [sentryTesting, setSentryTesting] = useState(false);

  // Rederive understood checklist persisted in localStorage
  const [understoodNodes, setUnderstoodNodes] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(REDERIVE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});

  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await authFetch('/api/admin/toolkit/overview');
      if (res.ok) {
        const data = await res.json();
        setOverview(data);
      }
    } catch (err) {
      console.warn('[TOOLKIT] Overview fetch error:', err);
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleTriggerSentryProbe = async () => {
    setSentryTesting(true);
    try {
      captureSentryError(new Error('Admin diagnostic browser verification probe'), { source: 'manual' });
      const res = await authFetch('/api/admin/toolkit/sentry-test', { method: 'POST' });
      if (res.ok) {
        addToast?.('info', 'Sentry Telemetry Captured', 'Controlled client & server diagnostic events recorded.');
        await fetchOverview();
      }
    } finally {
      setSentryTesting(false);
    }
  };

  const handleRunK6 = async () => {
    setK6Running(true);
    try {
      const res = await authFetch('/api/admin/toolkit/load-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetPath: k6Target, vus: k6Vus, totalRequests: k6Requests }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setK6Result(data.result);
        addToast?.('success', 'k6 Benchmark Complete', `Completed ${data.result.totalRequests} requests at ${data.result.rps} RPS.`);
      } else {
        addToast?.('error', 'k6 Benchmark Error', data.message || 'Load test failed.');
      }
    } finally {
      setK6Running(false);
    }
  };

  const handleRunGitleaks = async () => {
    setGitleaksRunning(true);
    try {
      const res = await authFetch('/api/admin/toolkit/gitleaks-scan', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        setGitleaksResult(data.result);
        addToast?.(
          data.result.passed ? 'success' : 'warning',
          'Gitleaks Audit Finished',
          `Scanned ${data.result.scannedFiles} files (${data.result.criticalFindingsCount} critical findings).`
        );
      }
    } finally {
      setGitleaksRunning(false);
    }
  };

  const handleRunZap = async () => {
    setZapRunning(true);
    try {
      const res = await authFetch('/api/admin/toolkit/owasp-zap-audit', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        setZapResult(data.result);
        addToast?.(
          data.result.failCount === 0 ? 'success' : 'warning',
          'OWASP ZAP Audit Finished',
          `Security Score: ${data.result.scorePercent}% (${data.result.passedCount} passed, ${data.result.failCount} failed).`
        );
      }
    } finally {
      setZapRunning(false);
    }
  };

  const toggleNodeUnderstood = (id: string) => {
    setUnderstoodNodes((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(REDERIVE_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const tabs: { id: ToolkitTab; label: string; subtitle: string; icon: React.ReactNode }[] = [
    { id: 'sentry', label: 'Sentry', subtitle: 'Investigate errors', icon: <Bug className="w-4 h-4" /> },
    { id: 'grafana', label: 'Grafana', subtitle: 'Monitor metrics', icon: <Activity className="w-4 h-4" /> },
    { id: 'k6', label: 'k6', subtitle: 'Test under load', icon: <Gauge className="w-4 h-4" /> },
    { id: 'gitleaks', label: 'Gitleaks', subtitle: 'Detect exposed secrets', icon: <KeyRound className="w-4 h-4" /> },
    { id: 'owasp_zap', label: 'OWASP ZAP', subtitle: 'Inspect web security', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'rederive', label: '∂ rederive', subtitle: 'Codebase & gap map', icon: <GitBranch className="w-4 h-4" /> },
  ];

  return (
    <div className="bg-[#0e1116] text-slate-100 border border-amber-500/20 rounded-3xl p-6 space-y-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
            First Pacific Bank Engineering &amp; Security
          </span>
          <h3 className="text-xl font-black tracking-tight text-white mt-1">
            Production Toolkit &amp; Rederive Suite
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Live error tracing, Prometheus/Grafana telemetry, k6 concurrency testing, Gitleaks secret auditing, OWASP security probes, and first-principles codebase mapping.
          </p>
        </div>
        <button
          onClick={fetchOverview}
          disabled={loadingOverview}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white transition cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
          Refresh Telemetry
        </button>
      </div>

      {/* Toolkit Navigation Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                active
                  ? 'bg-amber-500/15 border-amber-400/60 text-white shadow-lg'
                  : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <div className={`mb-2 ${active ? 'text-amber-300' : 'text-amber-400/80'}`}>{tab.icon}</div>
              <div className="text-xs font-bold">{tab.label}</div>
              <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">{tab.subtitle}</div>
            </button>
          );
        })}
      </div>

      {/* 1. SENTRY */}
      {activeTab === 'sentry' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Client SDK (@sentry/react)</div>
              <div className="text-sm font-bold mt-1 text-white">
                {isSentryClientActive() || overview?.sentry?.clientConfigured ? 'DSN Connected' : 'Local Collector Active'}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Server SDK (@sentry/node)</div>
              <div className="text-sm font-bold mt-1 text-white">
                {overview?.sentry?.serverActive ? 'DSN Connected' : 'Ring Buffer + Bridge Active'}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Captured Events</div>
                <div className="text-lg font-black mt-0.5 text-amber-300">
                  {overview?.sentry?.capturedCount ?? 0}
                </div>
              </div>
              <button
                onClick={handleTriggerSentryProbe}
                disabled={sentryTesting}
                className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {sentryTesting ? 'Sending...' : 'Test Capture'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-black/40 border border-white/10 p-4 space-y-2 max-h-64 overflow-y-auto">
            {(overview?.sentry?.recentErrors || []).length === 0 ? (
              <div className="text-xs text-slate-400 py-4 text-center">
                No runtime exceptions captured in this session.
              </div>
            ) : (
              (overview?.sentry?.recentErrors || []).map((ev: any) => (
                <div key={ev.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-amber-300 uppercase text-[10px]">
                      {ev.source} · {ev.level}
                    </span>
                    <span className="text-[10px] text-slate-400">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="font-mono text-white">{ev.message}</div>
                  {ev.route && <div className="text-[10px] text-slate-400">Route: {ev.route}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 2. GRAFANA / PROMETHEUS */}
      {activeTab === 'grafana' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="text-[10px] uppercase text-slate-400">Requests / Min</div>
              <div className="text-lg font-black text-white mt-1">{overview?.grafana?.requestsPerMinute ?? 0}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="text-[10px] uppercase text-slate-400">P95 Latency</div>
              <div className="text-lg font-black text-emerald-400 mt-1">{overview?.grafana?.latencyMs?.p95 ?? 0} ms</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="text-[10px] uppercase text-slate-400">Heap / RSS Memory</div>
              <div className="text-lg font-black text-white mt-1">
                {overview?.grafana?.memoryMb?.heapUsed ?? 0} / {overview?.grafana?.memoryMb?.rss ?? 0} MB
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="text-[10px] uppercase text-slate-400">Prometheus Scrape Path</div>
              <div className="text-xs font-mono text-amber-300 mt-2">/metrics (OpenMetrics)</div>
            </div>
          </div>

          <div className="h-52 w-full bg-black/30 border border-white/10 rounded-2xl p-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview?.grafana?.series || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: 'rgba(255,255,255,0.12)',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="avgLatencyMs" name="Avg Latency (ms)" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.2} />
                <Area type="monotone" dataKey="rps" name="Req / sec" stroke="#10b981" fill="#10b981" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 3. K6 LOAD TEST */}
      {activeTab === 'k6' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-[10px] uppercase text-slate-400 block mb-1">Target Endpoint</label>
              <select
                value={k6Target}
                onChange={(e) => setK6Target(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white"
              >
                <option value="/api/health">/api/health</option>
                <option value="/api/payments/config">/api/payments/config</option>
                <option value="/api/security/checkmates/status">/api/security/checkmates/status</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase text-slate-400 block mb-1">Virtual Users (1–20)</label>
              <input
                type="number"
                min={1}
                max={20}
                value={k6Vus}
                onChange={(e) => setK6Vus(Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase text-slate-400 block mb-1">Total Requests (10–100)</label>
              <input
                type="number"
                min={10}
                max={100}
                value={k6Requests}
                onChange={(e) => setK6Requests(Math.min(100, Math.max(10, Number(e.target.value) || 10)))}
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white"
              />
            </div>
            <button
              onClick={handleRunK6}
              disabled={k6Running}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              {k6Running ? 'Running Load...' : 'Run k6 Benchmark'}
            </button>
          </div>

          {k6Result && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase">Throughput</div>
                <div className="text-base font-black text-emerald-400">{k6Result.rps} RPS</div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase">P50 Latency</div>
                <div className="text-base font-black text-white">{k6Result.latencyMs.p50} ms</div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase">P95 Latency</div>
                <div className="text-base font-black text-amber-300">{k6Result.latencyMs.p95} ms</div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase">P99 Latency</div>
                <div className="text-base font-black text-white">{k6Result.latencyMs.p99} ms</div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase">Thresholds</div>
                <div className={`text-xs font-bold mt-1 ${k6Result.thresholds.p95Under300ms && k6Result.thresholds.errorRateUnder1Pct ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {k6Result.thresholds.p95Under300ms && k6Result.thresholds.errorRateUnder1Pct ? 'PASSED' : 'BREACHED'}
                </div>
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-black/40 border border-white/10 text-[11px] font-mono text-slate-300 flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            CLI / GitHub Actions script: tests/k6/load-test.js (npm run test:k6)
          </div>
        </div>
      )}

      {/* 4. GITLEAKS SECRET SCAN */}
      {activeTab === 'gitleaks' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-300">
              Scans workspace source &amp; configuration files against <span className="font-mono text-amber-300">.gitleaks.toml</span> rulesets with automatic secret redaction.
            </p>
            <button
              onClick={handleRunGitleaks}
              disabled={gitleaksRunning}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
            >
              {gitleaksRunning ? 'Scanning Repo...' : 'Run Gitleaks Scan'}
            </button>
          </div>

          {gitleaksResult && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="text-[10px] uppercase text-slate-400">Files Scanned</div>
                  <div className="text-base font-black text-white">{gitleaksResult.scannedFiles}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="text-[10px] uppercase text-slate-400">Critical Leaks</div>
                  <div className={`text-base font-black ${gitleaksResult.criticalFindingsCount === 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {gitleaksResult.criticalFindingsCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="text-[10px] uppercase text-slate-400">Audit Verdict</div>
                  <div className={`text-xs font-black mt-1 ${gitleaksResult.passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {gitleaksResult.passed ? 'CLEAN (ZERO SECRETS)' : 'ACTION REQUIRED'}
                  </div>
                </div>
              </div>

              {(gitleaksResult.findings || []).length > 0 && (
                <div className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-2 max-h-48 overflow-y-auto">
                  {gitleaksResult.findings.map((f: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-xs p-2 rounded-lg bg-white/[0.03]">
                      <div>
                        <span className={`font-bold mr-2 ${f.severity === 'INFO' ? 'text-sky-400' : 'text-rose-400'}`}>
                          [{f.severity}]
                        </span>
                        <span className="font-mono text-white">{f.file}:{f.line}</span>
                        <div className="text-[10px] text-slate-400">{f.description}</div>
                      </div>
                      <span className="font-mono text-[11px] text-amber-300">{f.redactedPreview}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. OWASP ZAP AUDIT */}
      {activeTab === 'owasp_zap' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-300">
              Executes live OWASP Top-10 security header, CORS reflection, dotfile armor, path traversal, and auth barrier probes against the local server.
            </p>
            <button
              onClick={handleRunZap}
              disabled={zapRunning}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
            >
              {zapRunning ? 'Auditing...' : 'Run OWASP ZAP Audit'}
            </button>
          </div>

          {zapResult && (
            <div className="space-y-3">
              <div className="flex items-center gap-4 p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs">
                <span className="font-black text-lg text-emerald-400">{zapResult.scorePercent}% Score</span>
                <span className="text-emerald-300 font-semibold">{zapResult.passedCount} Passed</span>
                <span className="text-amber-300 font-semibold">{zapResult.warnCount} Warnings</span>
                <span className="text-rose-400 font-semibold">{zapResult.failCount} Failed</span>
              </div>
              <div className="space-y-2">
                {zapResult.checks.map((c: any) => (
                  <div key={c.id} className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-white flex items-center gap-2">
                        <span className="font-mono text-[10px] text-amber-300">{c.id}</span>
                        {c.control}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{c.category} — {c.evidence}</div>
                    </div>
                    <span className="shrink-0">
                      {c.status === 'PASS' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : c.status === 'WARN' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400" />
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. REDERIVE ARCHITECTURE & GAP MAP */}
      {activeTab === 'rederive' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2 text-[10px] font-bold">
              <span className="px-2.5 py-1 rounded-md bg-sky-500/15 text-sky-300 border border-sky-400/30">ai-built</span>
              <span className="px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/30">asked</span>
              <span className="px-2.5 py-1 rounded-md bg-rose-500/15 text-rose-300 border border-rose-400/30">gap</span>
              <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">understood</span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              {overview?.rederive?.summary?.componentsCount ?? 0} Components · {overview?.rederive?.summary?.servicesCount ?? 0} Services · {overview?.rederive?.summary?.apiRoutesCount ?? 0} API Routes
            </div>
          </div>

          <div className="space-y-3">
            {(overview?.rederive?.nodes || []).map((node: any) => {
              const marked = Boolean(understoodNodes[node.id]);
              const isAnswerVisible = Boolean(revealedAnswers[node.id]);
              return (
                <div key={node.id} className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-white text-sm">{node.pillar}</div>
                    <div className="flex items-center gap-2">
                      {node.gaps.length > 0 && (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                          {node.gaps.length} gap
                        </span>
                      )}
                      <button
                        onClick={() => toggleNodeUnderstood(node.id)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer border ${
                          marked
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {marked ? 'Understood ✓' : 'Mark Understood'}
                      </button>
                    </div>
                  </div>
                  <div className="text-slate-300">
                    <span className="text-amber-300 font-semibold">Asked:</span> {node.asked}
                  </div>
                  <div className="text-slate-400 font-mono text-[11px]">
                    <span className="text-sky-300 font-sans font-semibold">AI-Built:</span> {node.aiBuilt.join(' · ')}
                  </div>
                  {node.gaps.length > 0 && (
                    <div className="text-rose-300 text-[11px]">
                      Gap: {node.gaps.join('; ')}
                    </div>
                  )}
                  <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
                    <div className="text-[11px] text-slate-300 italic">
                      First-principles check: {node.derivationPrompt}
                    </div>
                    <button
                      onClick={() => setRevealedAnswers((p) => ({ ...p, [node.id]: !p[node.id] }))}
                      className="self-start text-[10px] font-bold text-amber-300 hover:underline cursor-pointer"
                    >
                      {isAnswerVisible ? 'Hide design rationale' : 'Reveal design rationale'}
                    </button>
                    {isAnswerVisible && (
                      <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-2.5">
                        {node.firstPrinciplesAnswer}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
