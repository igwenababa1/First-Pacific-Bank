import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileCode2,
  FolderGit2,
  History,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { authFetch } from '../services/authSession';

type ViewTab =
  | 'overview'
  | 'typescript'
  | 'security'
  | 'deadcode'
  | 'dependencies'
  | 'autofix'
  | 'runtime';

type SafeFixActionId =
  | 'prune_client_console_logs'
  | 'sync_env_example'
  | 'clear_error_buffer'
  | 'reset_firestore_cooldown'
  | 'refresh_runtime_indexes';

interface TypeScriptDiagnostic {
  file: string;
  line: number;
  column: number;
  code: string;
  message: string;
  severity: 'error' | 'warning';
}

interface SecurityFinding {
  id: string;
  category: string;
  severity: 'high' | 'medium' | 'low' | 'info';
  file: string;
  line: number;
  title: string;
  detail: string;
  snippetRedacted: string;
  recommendation: string;
}

interface DependencyAuditItem {
  name: string;
  declared: string;
  installed: string | null;
  section: 'dependencies' | 'devDependencies';
  status: 'ok' | 'missing' | 'major_behind_hint' | 'unused_candidate';
  note: string;
}

interface RemediationItem {
  id: SafeFixActionId;
  title: string;
  description: string;
  category: 'code_hygiene' | 'configuration' | 'runtime';
  modifiesFiles: boolean;
  available: boolean;
  impactCount: number;
  requiresBackup: boolean;
}

interface MaintenanceReport {
  reportId: string;
  scannedAt: string;
  durationMs: number;
  workspaceWritable: boolean;
  mode: 'development' | 'production';
  codebaseStats: {
    totalFiles: number;
    codeFiles: number;
    totalLines: number;
    totalBytes: number;
    byExtension: Record<string, { files: number; lines: number }>;
    largestFiles: Array<{ file: string; lines: number; kb: number }>;
  };
  typescript: {
    executed: boolean;
    ok: boolean;
    errorCount: number;
    warningCount: number;
    durationMs: number;
    commandNote: string;
    diagnostics: TypeScriptDiagnostic[];
  };
  security: {
    findingsCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    findings: SecurityFinding[];
  };
  deadCode: {
    unreferencedFiles: Array<{ file: string; lines: number; kb: number; reason: string }>;
    todoMarkers: Array<{ file: string; line: number; text: string }>;
    consoleLogSites: Array<{ file: string; line: number; text: string }>;
    brokenLocalAssets: Array<{ file: string; line: number; assetPath: string }>;
    missingEnvDocs: Array<{ key: string; usedIn: string; line: number }>;
    duplicateAssetOrTempFiles: string[];
  };
  dependencies: {
    totalDeclared: number;
    installedCount: number;
    missingCount: number;
    unusedCandidateCount: number;
    items: DependencyAuditItem[];
    suggestedCommands: string[];
  };
  runtime: {
    capturedAt: string;
    nodeVersion: string;
    uptimeSeconds: number;
    platform: string;
    cpuCount: number;
    loadAvg1m: number;
    memoryRssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
    externalMb: number;
    activeSockets: number;
    firestoreCooldownActive: boolean;
    firestoreCooldownRemainingSec: number;
    firestoreConnected: boolean;
    giftCardProvider: string | null;
    giftCardMode: string;
    emailGatewayConfigured: boolean;
    sentryActive: boolean;
    capturedErrorCount: number;
    recentErrors: Array<{
      id: string;
      timestamp: string;
      source: string;
      level: string;
      message: string;
      route?: string;
      stackPreview?: string;
    }>;
  };
  remediations: RemediationItem[];
  summary: {
    criticalIssues: number;
    warnings: number;
    infoItems: number;
    healthLabel: 'Healthy' | 'Attention needed' | 'Action required';
  };
}

interface ScanSummaryHistory {
  reportId: string;
  scannedAt: string;
  durationMs: number;
  totalFiles: number;
  totalLines: number;
  tsErrors: number;
  securityHigh: number;
  securityTotal: number;
  unreferencedFiles: number;
  brokenAssets: number;
  missingEnvDocs: number;
  consoleLogSites: number;
  runtimeErrors: number;
  healthLabel: 'Healthy' | 'Attention needed' | 'Action required';
  triggeredBy?: string;
}

interface BackupRecord {
  backupId: string;
  actionId: SafeFixActionId;
  title: string;
  createdAt: string;
  createdBy: string;
  files: string[];
  totalChanges: number;
  tscVerified: boolean;
  rolledBack: boolean;
  rolledBackAt?: string;
}

interface FixPreview {
  actionId: SafeFixActionId;
  title: string;
  description: string;
  writable: boolean;
  modifiesFiles: boolean;
  fileCount: number;
  totalChanges: number;
  diffs: Array<{
    file: string;
    removedCount: number;
    addedCount: number;
    preview: Array<{ type: 'remove' | 'add' | 'context'; line: number; text: string }>;
  }>;
  warning?: string;
}

interface LiveStatusSnapshot {
  nodeVersion: string;
  uptimeSeconds: number;
  memoryRssMb: number;
  heapUsedMb: number;
  activeSockets: number;
  firestoreCooldownActive: boolean;
  firestoreCooldownRemainingSec: number;
  capturedErrorCount: number;
}

interface AdminMaintenanceCenterProps {
  addToast?: (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => void;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${rem}s`;
  return `${rem}s`;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

export const AdminMaintenanceCenter: React.FC<AdminMaintenanceCenterProps> = ({ addToast }) => {
  const [activeView, setActiveView] = useState<ViewTab>('overview');
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanPhase, setScanPhase] = useState<string>('');
  const [scanStartedAt, setScanStartedAt] = useState<string | null>(null);
  const [scanElapsedSec, setScanElapsedSec] = useState(0);
  const [error, setError] = useState('');
  const [report, setReport] = useState<MaintenanceReport | null>(null);
  const [history, setHistory] = useState<ScanSummaryHistory[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [liveStatus, setLiveStatus] = useState<LiveStatusSnapshot | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [depFilter, setDepFilter] = useState<'all' | 'missing' | 'unused_candidate' | 'ok'>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [previewLoadingId, setPreviewLoadingId] = useState<SafeFixActionId | null>(null);
  const [applyingId, setApplyingId] = useState<SafeFixActionId | null>(null);
  const [rollingBackId, setRollingBackId] = useState<string | null>(null);
  const [activePreview, setActivePreview] = useState<FixPreview | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'json' | 'md' | null>(null);

  const copyText = useCallback((text: string, key: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
  }, []);

  const pollTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const reportIdRef = useRef<string | null>(null);

  useEffect(() => {
    reportIdRef.current = report?.reportId ?? null;
  }, [report?.reportId]);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopPolling();
    };
  }, [stopPolling]);

  useEffect(() => {
    if (!scanning || !scanStartedAt) {
      setScanElapsedSec(0);
      return;
    }
    const updateElapsed = () => {
      const startedMs = new Date(scanStartedAt).getTime();
      if (Number.isFinite(startedMs)) {
        setScanElapsedSec(Math.max(0, Math.floor((Date.now() - startedMs) / 1000)));
      }
    };
    updateElapsed();
    const id = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(id);
  }, [scanning, scanStartedAt]);

  const parseJsonSafe = useCallback(async (res: Response): Promise<{ data: any; isJson: boolean }> => {
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return { data: null, isJson: false };
    }
    try {
      const data = await res.json();
      return { data, isJson: true };
    } catch {
      return { data: null, isJson: false };
    }
  }, []);

  const pollScanStatus = useCallback(
    async (baselineReportId: string | null, attempt = 0) => {
      stopPolling();
      if (!mountedRef.current) return;

      // Safety cap: ~3 minutes of polling (90 * 2s)
      if (attempt > 90) {
        setScanning(false);
        setScanPhase('');
        setScanStartedAt(null);
        const msg = 'Scan is taking longer than expected. Refresh status in a moment to view results.';
        setError(msg);
        addToast?.('warning', 'Scan still running', msg);
        return;
      }

      try {
        const qs = baselineReportId ? `?sinceReportId=${encodeURIComponent(baselineReportId)}` : '';
        const res = await authFetch(`/api/admin/maintenance/status${qs}`);
        const { data, isJson } = await parseJsonSafe(res);
        if (!mountedRef.current) return;

        if (!res.ok || !isJson || !data?.success) {
          throw new Error(data?.message || `Unable to check scan status (HTTP ${res.status}).`);
        }

        if (data.liveStatus) setLiveStatus(data.liveStatus);
        if (data.scanPhase) setScanPhase(data.scanPhase);
        if (data.scanStartedAt) setScanStartedAt(data.scanStartedAt);

        if (data.scanInProgress) {
          pollTimerRef.current = window.setTimeout(() => {
            void pollScanStatus(baselineReportId, attempt + 1);
          }, 2000);
          return;
        }

        // Scan finished
        setScanning(false);
        setScanPhase('');
        setScanStartedAt(null);

        if (data.lastScanError) {
          setError(data.lastScanError);
          addToast?.('error', 'Scan failed', data.lastScanError);
          return;
        }

        if (data.latestReport) {
          setReport(data.latestReport);
          if (Array.isArray(data.history)) setHistory(data.history);
          if (Array.isArray(data.backups)) setBackups(data.backups);
          addToast?.(
            data.latestReport.summary.criticalIssues > 0 ? 'warning' : 'success',
            'Full scan completed',
            `${data.latestReport.codebaseStats.totalFiles} files scanned in ${(data.latestReport.durationMs / 1000).toFixed(1)}s · ${data.latestReport.typescript.errorCount} TypeScript error(s).`
          );
          return;
        }

        // Fallback: fetch overview once if report finished without payload delta
        const ovRes = await authFetch('/api/admin/maintenance/overview');
        const ov = await parseJsonSafe(ovRes);
        if (mountedRef.current && ovRes.ok && ov.data?.success) {
          if (ov.data.latestReport) setReport(ov.data.latestReport);
          if (Array.isArray(ov.data.history)) setHistory(ov.data.history);
          if (Array.isArray(ov.data.backups)) setBackups(ov.data.backups);
          if (ov.data.liveStatus) setLiveStatus(ov.data.liveStatus);
        }
      } catch (err: any) {
        if (!mountedRef.current) return;
        // Tolerate brief transient network blips during polling
        if (attempt < 3) {
          pollTimerRef.current = window.setTimeout(() => {
            void pollScanStatus(baselineReportId, attempt + 1);
          }, 2500);
          return;
        }
        setScanning(false);
        setScanPhase('');
        setScanStartedAt(null);
        const msg = err?.message || 'Lost connection while checking scan progress.';
        setError(msg);
        addToast?.('error', 'Scan status error', msg);
      }
    },
    [addToast, parseJsonSafe, stopPolling]
  );

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/maintenance/overview');
      const { data, isJson } = await parseJsonSafe(res);
      if (!res.ok || !isJson || !data?.success) {
        throw new Error(
          data?.message ||
            (!isJson
              ? `Maintenance endpoint returned an unexpected response (HTTP ${res.status}).`
              : `Failed to load maintenance status (${res.status}).`)
        );
      }
      if (data.latestReport) setReport(data.latestReport);
      setHistory(Array.isArray(data.history) ? data.history : []);
      setBackups(Array.isArray(data.backups) ? data.backups : []);
      if (data.liveStatus) setLiveStatus(data.liveStatus);
      if (data.scanInProgress) {
        setScanning(true);
        setScanPhase(data.scanPhase || 'Scanning workspace source files');
        setScanStartedAt(data.scanStartedAt || new Date().toISOString());
        void pollScanStatus(data.latestReport?.reportId || null, 0);
      } else if (data.lastScanError) {
        setError(data.lastScanError);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to reach maintenance diagnostics endpoint.');
    } finally {
      setLoading(false);
    }
  }, [parseJsonSafe, pollScanStatus]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleRunScan = async () => {
    stopPolling();
    setScanning(true);
    setError('');
    setScanPhase('Starting full codebase scan');
    const startedIso = new Date().toISOString();
    setScanStartedAt(startedIso);
    const baselineId = reportIdRef.current;

    try {
      const res = await authFetch('/api/admin/maintenance/scan', { method: 'POST' });
      const { data, isJson } = await parseJsonSafe(res);
      if (!res.ok || !isJson || !data?.success) {
        throw new Error(
          data?.message ||
            (!isJson
              ? `Maintenance scan request failed with a non-JSON server response (HTTP ${res.status}).`
              : `Maintenance scan failed (${res.status}).`)
        );
      }

      // Backward-compatible immediate report response
      if (data.report) {
        setReport(data.report);
        setHistory(Array.isArray(data.history) ? data.history : []);
        setBackups(Array.isArray(data.backups) ? data.backups : []);
        setScanning(false);
        setScanPhase('');
        setScanStartedAt(null);
        addToast?.(
          data.report.summary.criticalIssues > 0 ? 'warning' : 'success',
          'Full scan completed',
          `${data.report.codebaseStats.totalFiles} files scanned in ${(data.report.durationMs / 1000).toFixed(1)}s · ${data.report.typescript.errorCount} TypeScript error(s).`
        );
        return;
      }

      // Standard async background scan (HTTP 202)
      setScanPhase(data.scanPhase || 'Scanning workspace source files');
      setScanStartedAt(data.scanStartedAt || startedIso);
      const pollBaseline = data.previousReportId ?? baselineId;
      pollTimerRef.current = window.setTimeout(() => {
        void pollScanStatus(pollBaseline, 0);
      }, 1500);
    } catch (err: any) {
      setScanning(false);
      setScanPhase('');
      setScanStartedAt(null);
      const msg = err?.message || 'Full scan failed to start.';
      setError(msg);
      addToast?.('error', 'Scan failed', msg);
    }
  };

  const handlePreviewFix = async (actionId: SafeFixActionId) => {
    setPreviewLoadingId(actionId);
    setError('');
    try {
      const res = await authFetch('/api/admin/maintenance/fix/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId }),
      });
      const data = await res.json().catch(() => ({} as any));
      if (!res.ok || !data?.success || !data?.preview) {
        throw new Error(data?.message || 'Could not generate fix preview.');
      }
      setActivePreview(data.preview);
    } catch (err: any) {
      addToast?.('error', 'Preview failed', err?.message || 'Unable to generate diff preview.');
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const handleApplyFix = async (actionId: SafeFixActionId) => {
    setApplyingId(actionId);
    setError('');
    try {
      const res = await authFetch('/api/admin/maintenance/fix/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId }),
      });
      const data = await res.json().catch(() => ({} as any));
      if (Array.isArray(data?.backups)) setBackups(data.backups);
      if (!res.ok || !data?.success) {
        addToast?.(
          data?.rolledBack ? 'warning' : 'error',
          data?.rolledBack ? 'Automatically rolled back' : 'Fix not applied',
          data?.message || 'Unable to apply maintenance action.'
        );
        setActivePreview(null);
        return;
      }
      addToast?.('success', 'Maintenance action applied', data.message || 'Done.');
      setActivePreview(null);
      if (actionId === 'prune_client_console_logs' || actionId === 'sync_env_example') {
        await handleRunScan();
      } else {
        await loadOverview();
      }
    } catch (err: any) {
      addToast?.('error', 'Apply failed', err?.message || 'Unexpected error applying patch.');
    } finally {
      setApplyingId(null);
    }
  };

  const handleRollback = async (backupId: string) => {
    setRollingBackId(backupId);
    try {
      const res = await authFetch(`/api/admin/maintenance/backups/${encodeURIComponent(backupId)}/rollback`, {
        method: 'POST',
      });
      const data = await res.json().catch(() => ({} as any));
      if (Array.isArray(data?.backups)) setBackups(data.backups);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Rollback failed.');
      }
      addToast?.('success', 'Backup restored', data.message);
      await handleRunScan();
    } catch (err: any) {
      addToast?.('error', 'Rollback failed', err?.message || 'Unable to restore backup snapshot.');
    } finally {
      setRollingBackId(null);
    }
  };

  const handleExport = async (format: 'json' | 'md') => {
    if (!report) return;
    setExportingFormat(format);
    try {
      const res = await authFetch(`/api/admin/maintenance/export?format=${format}`);
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `maintenance-${report.reportId}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      addToast?.('error', 'Export failed', err?.message || 'Unable to download report.');
    } finally {
      setExportingFormat(null);
    }
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredDiagnostics = useMemo(() => {
    if (!report) return [];
    return report.typescript.diagnostics.filter(
      (d) =>
        !q ||
        d.file.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        d.message.toLowerCase().includes(q)
    );
  }, [report, q]);

  const filteredSecurity = useMemo(() => {
    if (!report) return [];
    return report.security.findings.filter((f) => {
      if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        f.file.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.detail.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [report, q, severityFilter]);

  const filteredDependencies = useMemo(() => {
    if (!report) return [];
    return report.dependencies.items.filter((d) => {
      if (depFilter !== 'all' && d.status !== depFilter) return false;
      if (!q) return true;
      return d.name.toLowerCase().includes(q) || d.note.toLowerCase().includes(q);
    });
  }, [report, q, depFilter]);

  const tabs: Array<{ id: ViewTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'typescript', label: 'TypeScript', count: report?.typescript.errorCount },
    { id: 'security', label: 'Security', count: report?.security.findingsCount },
    {
      id: 'deadcode',
      label: 'Dead Code & Assets',
      count: report
        ? report.deadCode.unreferencedFiles.length +
          report.deadCode.brokenLocalAssets.length +
          report.deadCode.missingEnvDocs.length
        : undefined,
    },
    { id: 'dependencies', label: 'Dependencies', count: report?.dependencies.missingCount || undefined },
    { id: 'autofix', label: 'Auto-Fix & Backups', count: backups.length || undefined },
    {
      id: 'runtime',
      label: 'Runtime & Logs',
      count: report?.runtime.capturedErrorCount ?? liveStatus?.capturedErrorCount,
    },
  ];

  const statusTone = (label?: MaintenanceReport['summary']['healthLabel']) => {
    if (label === 'Action required') return 'text-rose-700 dark:text-rose-400';
    if (label === 'Attention needed') return 'text-amber-700 dark:text-amber-400';
    return 'text-emerald-700 dark:text-emerald-400';
  };

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Maintenance &amp; Code Health
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {report ? (
              <>
                <span className={statusTone(report.summary.healthLabel)}>
                  {report.summary.healthLabel}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{report.codebaseStats.totalFiles} files scanned</span>
                <span aria-hidden="true"> · </span>
                <span>{report.codebaseStats.totalLines.toLocaleString()} lines</span>
                <span aria-hidden="true"> · </span>
                <span>{formatBytes(report.codebaseStats.totalBytes)}</span>
                <span aria-hidden="true"> · </span>
                <span>Last scan {new Date(report.scannedAt).toLocaleTimeString()}</span>
              </>
            ) : liveStatus ? (
              <>
                <span>Node {liveStatus.nodeVersion}</span>
                <span aria-hidden="true"> · </span>
                <span>Uptime {formatDuration(liveStatus.uptimeSeconds)}</span>
                <span aria-hidden="true"> · </span>
                <span>RSS {liveStatus.memoryRssMb} MB</span>
                <span aria-hidden="true"> · </span>
                <span>Run a full scan to inspect the codebase</span>
              </>
            ) : (
              'Real-time static code audit, TypeScript verification, dependency inspection, and backup-guarded remediation.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {report && (
            <>
              <button
                type="button"
                onClick={() => handleExport('md')}
                disabled={exportingFormat !== null}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {exportingFormat === 'md' ? 'Exporting…' : 'Markdown'}
              </button>
              <button
                type="button"
                onClick={() => handleExport('json')}
                disabled={exportingFormat !== null}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {exportingFormat === 'json' ? 'Exporting…' : 'JSON'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleRunScan}
            disabled={scanning}
            className="h-9 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {scanning ? 'Scanning Codebase…' : 'Run Full Scan'}
          </button>
        </div>
      </div>

      {scanning && (
        <div className="px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-700 dark:text-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Loader2 className="w-4 h-4 animate-spin shrink-0 text-slate-900 dark:text-white" />
            <span className="truncate font-medium">
              {scanPhase || 'Running full codebase scan…'}
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            {scanElapsedSec}s elapsed
          </span>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 rounded-lg border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-rose-600 dark:text-rose-400 hover:opacity-75"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Segmented Navigation */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-lg overflow-x-auto border border-slate-200/70 dark:border-slate-800/80">
        {tabs.map((tab) => {
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveView(tab.id);
                setSearchQuery('');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                active
                  ? 'bg-white dark:bg-[#0f141d] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
              {typeof tab.count === 'number' && (
                <span className="ml-1.5 font-mono text-[11px] opacity-70">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Loading State */}
      {loading && !report && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] p-8 flex items-center justify-center gap-2.5 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading maintenance diagnostics…
        </div>
      )}

      {/* Empty Initial State */}
      {!loading && !report && activeView !== 'runtime' && activeView !== 'autofix' && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] p-10 text-center space-y-4">
          <div className="mx-auto w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500">
            <FileCode2 className="w-5 h-5" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Ready to audit the full workspace
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Reads every source file on disk, runs TypeScript (<span className="font-mono">tsc --noEmit</span>), inspects dependencies, flags dead code and missing assets, and surfaces safe backup-guarded fixes.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunScan}
            disabled={scanning}
            className="h-9 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2 disabled:opacity-60"
          >
            {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {scanning ? 'Scanning Codebase…' : 'Start First Full Scan'}
          </button>
        </div>
      )}

      {/* OVERVIEW */}
      {report && activeView === 'overview' && (
        <div className="space-y-6">
          {/* 4-Metric Key Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                label: 'TypeScript Errors',
                value: report.typescript.errorCount,
                meta: report.typescript.executed
                  ? report.typescript.ok
                    ? `Passed in ${(report.typescript.durationMs / 1000).toFixed(1)}s`
                    : `${report.typescript.warningCount} warning(s)`
                  : 'Check unavailable',
                tone: report.typescript.errorCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400',
                target: 'typescript' as ViewTab,
              },
              {
                label: 'Security Findings',
                value: report.security.findingsCount,
                meta: `${report.security.highCount} high · ${report.security.mediumCount} medium · ${report.security.lowCount} low`,
                tone: report.security.highCount > 0 ? 'text-rose-600 dark:text-rose-400' : report.security.mediumCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400',
                target: 'security' as ViewTab,
              },
              {
                label: 'Unreferenced Files',
                value: report.deadCode.unreferencedFiles.length,
                meta: `${report.deadCode.brokenLocalAssets.length} broken assets · ${report.deadCode.consoleLogSites.length} log sites`,
                tone: report.deadCode.brokenLocalAssets.length > 0 ? 'text-rose-600 dark:text-rose-400' : report.deadCode.unreferencedFiles.length > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white',
                target: 'deadcode' as ViewTab,
              },
              {
                label: 'Runtime Errors',
                value: report.runtime.capturedErrorCount,
                meta: `Heap ${report.runtime.heapUsedMb}/${report.runtime.heapTotalMb} MB · ${report.runtime.activeSockets} sockets`,
                tone: report.runtime.capturedErrorCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400',
                target: 'runtime' as ViewTab,
              },
            ].map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={() => setActiveView(card.target)}
                className="text-left border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{card.label}</p>
                <p className={`text-2xl font-semibold font-mono tabular-nums mt-1.5 ${card.tone}`}>
                  {card.value}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums truncate">
                  {card.meta}
                </p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Available Safe Fixes */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Safe Maintenance Actions
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveView('autofix')}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Open panel
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {report.remediations.map((item) => (
                  <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {item.modifiesFiles ? 'Backed up & tsc-verified' : 'Runtime action'}
                        <span aria-hidden="true"> · </span>
                        <span>{item.impactCount} item{item.impactCount === 1 ? '' : 's'}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!item.available || previewLoadingId === item.id || applyingId === item.id}
                      onClick={() =>
                        item.modifiesFiles ? handlePreviewFix(item.id) : handleApplyFix(item.id)
                      }
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      {previewLoadingId === item.id || applyingId === item.id
                        ? 'Working…'
                        : item.modifiesFiles
                          ? 'Preview Fix'
                          : 'Run'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Largest Source Files */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Largest Source Modules
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {report.codebaseStats.codeFiles} code files
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[320px] overflow-y-auto">
                {report.codebaseStats.largestFiles.slice(0, 8).map((f) => (
                  <div key={f.file} className="px-5 py-2.5 flex items-center justify-between gap-4 text-xs">
                    <span className="font-mono text-slate-700 dark:text-slate-300 truncate">{f.file}</span>
                    <span className="font-mono tabular-nums text-slate-500 shrink-0">
                      {f.lines.toLocaleString()} ln · {f.kb} KB
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Scan History */}
          {history.length > 0 && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800/80">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Scan History
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                      <th className="px-5 py-2.5 font-medium">Report</th>
                      <th className="px-4 py-2.5 font-medium">Timestamp</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium text-right">Files</th>
                      <th className="px-4 py-2.5 font-medium text-right">TS</th>
                      <th className="px-4 py-2.5 font-medium text-right">Security</th>
                      <th className="px-5 py-2.5 font-medium text-right">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                    {history.slice(0, 10).map((h) => (
                      <tr key={h.reportId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-2.5 text-slate-700 dark:text-slate-300">{h.reportId}</td>
                        <td className="px-4 py-2.5 text-slate-500 font-sans">
                          {new Date(h.scannedAt).toLocaleString()}
                        </td>
                        <td className={`px-4 py-2.5 font-sans font-medium ${statusTone(h.healthLabel)}`}>
                          {h.healthLabel}
                        </td>
                        <td className="px-4 py-2.5 text-right">{h.totalFiles}</td>
                        <td className="px-4 py-2.5 text-right">{h.tsErrors}</td>
                        <td className="px-4 py-2.5 text-right">{h.securityTotal}</td>
                        <td className="px-5 py-2.5 text-right text-slate-500">
                          {(h.durationMs / 1000).toFixed(1)}s
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TYPESCRIPT DIAGNOSTICS */}
      {report && activeView === 'typescript' && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                TypeScript Compiler Check
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {report.typescript.commandNote} · {(report.typescript.durationMs / 1000).toFixed(1)}s · {report.typescript.errorCount} error(s)
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter file or TS code…"
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs focus:outline-none focus:border-slate-400"
              />
            </div>
          </div>

          {filteredDiagnostics.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <ShieldCheck className="w-6 h-6 mx-auto text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {report.typescript.executed
                  ? report.typescript.ok
                    ? 'Zero TypeScript errors across the entire codebase'
                    : 'No diagnostics match your filter'
                  : report.typescript.commandNote}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[520px] overflow-y-auto">
              {filteredDiagnostics.map((d, idx) => {
                const loc = `${d.file}:${d.line}:${d.column}`;
                return (
                  <div key={`${loc}-${idx}`} className="px-5 py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0 text-xs">
                        <span className={d.severity === 'error' ? 'text-rose-600 dark:text-rose-400 font-medium' : 'text-amber-600 font-medium'}>
                          {d.code}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 truncate">{loc}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(loc, `ts_${idx}`)}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 shrink-0"
                        aria-label="Copy location"
                      >
                        {copiedKey === `ts_${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{d.message}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECURITY FINDINGS */}
      {report && activeView === 'security' && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg self-start">
              {(['all', 'high', 'medium', 'low'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize ${
                    severityFilter === sev
                      ? 'bg-white dark:bg-[#0f141d] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search file or rule…"
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs focus:outline-none focus:border-slate-400"
              />
            </div>
          </div>

          {filteredSecurity.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No security findings match this filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[560px] overflow-y-auto">
              {filteredSecurity.map((f) => (
                <div key={f.id} className="px-5 py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs flex items-center gap-2 min-w-0">
                      <span
                        className={`font-medium capitalize ${
                          f.severity === 'high'
                            ? 'text-rose-600 dark:text-rose-400'
                            : f.severity === 'medium'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {f.severity}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{f.title}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {f.file}:{f.line}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{f.detail}</p>
                  {f.snippetRedacted && (
                    <pre className="text-[11px] font-mono bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 rounded-lg px-3 py-2 overflow-x-auto text-slate-700 dark:text-slate-300">
                      {f.snippetRedacted}
                    </pre>
                  )}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Guidance: {f.recommendation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DEAD CODE, ASSETS & ENV */}
      {report && activeView === 'deadcode' && (
        <div className="space-y-6">
          {/* Broken Assets */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Broken Local Asset References</h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {report.deadCode.brokenLocalAssets.length}
              </span>
            </div>
            {report.deadCode.brokenLocalAssets.length === 0 ? (
              <p className="px-5 py-6 text-xs text-slate-500">All local /assets/ references resolve on disk.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {report.deadCode.brokenLocalAssets.map((a, idx) => (
                  <div key={`${a.file}-${a.line}-${idx}`} className="px-5 py-2.5 flex justify-between gap-4 text-xs font-mono">
                    <span className="text-rose-600 dark:text-rose-400 truncate">{a.assetPath}</span>
                    <span className="text-slate-500 shrink-0">{a.file}:{a.line}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unreferenced Files */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Potentially Unreferenced Source Files</h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {report.deadCode.unreferencedFiles.length}
              </span>
            </div>
            {report.deadCode.unreferencedFiles.length === 0 ? (
              <p className="px-5 py-6 text-xs text-slate-500">No unreferenced source files detected.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[340px] overflow-y-auto">
                {report.deadCode.unreferencedFiles.map((u) => (
                  <div key={u.file} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                    <div className="min-w-0">
                      <p className="font-mono text-slate-800 dark:text-slate-200 truncate">{u.file}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{u.reason}</p>
                    </div>
                    <span className="font-mono tabular-nums text-slate-500 shrink-0">
                      {u.lines} ln · {u.kb} KB
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Missing Env Docs & Console Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Undocumented Env Variables</h3>
                <button
                  type="button"
                  disabled={!report.workspaceWritable || report.deadCode.missingEnvDocs.length === 0}
                  onClick={() => handlePreviewFix('sync_env_example')}
                  className="text-xs font-medium text-slate-700 dark:text-slate-200 hover:underline disabled:opacity-40"
                >
                  Sync .env.example
                </button>
              </div>
              {report.deadCode.missingEnvDocs.length === 0 ? (
                <p className="px-5 py-6 text-xs text-slate-500">All detected server env keys are documented.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[260px] overflow-y-auto">
                  {report.deadCode.missingEnvDocs.map((m) => (
                    <div key={m.key} className="px-5 py-2.5 flex justify-between gap-3 text-xs font-mono">
                      <span className="text-slate-800 dark:text-slate-200">{m.key}</span>
                      <span className="text-slate-500 truncate">{m.usedIn}:{m.line}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Removable Client Console Logs</h3>
                <button
                  type="button"
                  disabled={!report.workspaceWritable || report.deadCode.consoleLogSites.length === 0}
                  onClick={() => handlePreviewFix('prune_client_console_logs')}
                  className="text-xs font-medium text-slate-700 dark:text-slate-200 hover:underline disabled:opacity-40"
                >
                  Preview cleanup
                </button>
              </div>
              {report.deadCode.consoleLogSites.length === 0 ? (
                <p className="px-5 py-6 text-xs text-slate-500">No standalone debug console.log() lines found.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[260px] overflow-y-auto">
                  {report.deadCode.consoleLogSites.slice(0, 40).map((c, idx) => (
                    <div key={`${c.file}-${c.line}-${idx}`} className="px-5 py-2.5 text-xs space-y-0.5">
                      <p className="font-mono text-slate-500">{c.file}:{c.line}</p>
                      <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">{c.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* TODO/FIXME markers */}
          {report.deadCode.todoMarkers.length > 0 && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold">TODO / FIXME Markers</h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {report.deadCode.todoMarkers.length}
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[260px] overflow-y-auto">
                {report.deadCode.todoMarkers.map((t, idx) => (
                  <div key={`${t.file}-${t.line}-${idx}`} className="px-5 py-2.5 flex justify-between gap-4 text-xs">
                    <span className="text-slate-700 dark:text-slate-300 truncate">{t.text}</span>
                    <span className="font-mono text-slate-500 shrink-0">{t.file}:{t.line}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* DEPENDENCIES */}
      {report && activeView === 'dependencies' && (
        <div className="space-y-4">
          {report.dependencies.suggestedCommands.length > 0 && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] p-4 space-y-2">
              <p className="text-xs font-medium text-slate-900 dark:text-white">
                Suggested install command
              </p>
              {report.dependencies.suggestedCommands.map((cmd) => (
                <div key={cmd} className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 rounded-lg px-3 py-2">
                  <code className="text-xs font-mono truncate">{cmd}</code>
                  <button
                    type="button"
                    onClick={() => copyText(cmd, cmd)}
                    className="text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
                  >
                    {copiedKey === cmd ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg self-start">
                {(
                  [
                    { id: 'all', label: `All (${report.dependencies.totalDeclared})` },
                    { id: 'missing', label: `Missing (${report.dependencies.missingCount})` },
                    { id: 'unused_candidate', label: `Unused? (${report.dependencies.unusedCandidateCount})` },
                    { id: 'ok', label: 'Verified' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDepFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                      depFilter === f.id
                        ? 'bg-white dark:bg-[#0f141d] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter package name…"
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-slate-500">
                    <th className="px-5 py-2.5 font-medium">Package</th>
                    <th className="px-4 py-2.5 font-medium">Section</th>
                    <th className="px-4 py-2.5 font-medium">Declared</th>
                    <th className="px-4 py-2.5 font-medium">Installed</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filteredDependencies.map((d) => (
                    <tr key={`${d.section}-${d.name}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-2.5 font-mono text-slate-800 dark:text-slate-200">{d.name}</td>
                      <td className="px-4 py-2.5 text-slate-500">{d.section === 'devDependencies' ? 'dev' : 'runtime'}</td>
                      <td className="px-4 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-400">{d.declared}</td>
                      <td className="px-4 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {d.installed || '—'}
                      </td>
                      <td
                        className={`px-5 py-2.5 ${
                          d.status === 'missing'
                            ? 'text-rose-600 dark:text-rose-400 font-medium'
                            : d.status === 'unused_candidate'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {d.status === 'missing'
                          ? 'Missing'
                          : d.status === 'unused_candidate'
                            ? 'Verify usage'
                            : 'OK'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* AUTO-FIX & BACKUPS */}
      {activeView === 'autofix' && (
        <div className="space-y-6">
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-semibold">Safe Automated Fixes</h3>
              </div>
              <span className="text-[11px] text-slate-500">
                {report
                  ? report.workspaceWritable
                    ? 'Writable workspace · Backups & tsc verification enabled'
                    : 'Read-only filesystem · Preview only'
                  : 'Run a full scan to compute exact impact counts'}
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {(
                report?.remediations || [
                  {
                    id: 'prune_client_console_logs' as SafeFixActionId,
                    title: 'Prune standalone debug console logs',
                    description: 'Safely remove single-line console.log() debug calls in components/, services/, and utils/ with diff preview and automatic TypeScript verification.',
                    category: 'code_hygiene' as const,
                    modifiesFiles: true,
                    available: true,
                    impactCount: 0,
                    requiresBackup: true,
                  },
                  {
                    id: 'sync_env_example' as SafeFixActionId,
                    title: 'Document missing environment variables',
                    description: 'Append referenced server process.env keys missing from .env.example as empty placeholders.',
                    category: 'configuration' as const,
                    modifiesFiles: true,
                    available: true,
                    impactCount: 0,
                    requiresBackup: true,
                  },
                  {
                    id: 'clear_error_buffer' as SafeFixActionId,
                    title: 'Clear runtime error buffer',
                    description: 'Flush captured in-memory runtime error events.',
                    category: 'runtime' as const,
                    modifiesFiles: false,
                    available: true,
                    impactCount: liveStatus?.capturedErrorCount || 0,
                    requiresBackup: false,
                  },
                  {
                    id: 'reset_firestore_cooldown' as SafeFixActionId,
                    title: 'Reset Firestore quota cooldown',
                    description: 'Clear active Firestore quota backoff timer.',
                    category: 'runtime' as const,
                    modifiesFiles: false,
                    available: Boolean(liveStatus?.firestoreCooldownActive),
                    impactCount: liveStatus?.firestoreCooldownActive ? 1 : 0,
                    requiresBackup: false,
                  },
                  {
                    id: 'refresh_runtime_indexes' as SafeFixActionId,
                    title: 'Refresh runtime memory & indexes',
                    description: 'Verify cached server ledger indexes and invoke safe GC hint when available.',
                    category: 'runtime' as const,
                    modifiesFiles: false,
                    available: true,
                    impactCount: 1,
                    requiresBackup: false,
                  },
                ]
              ).map((item) => (
                <div key={item.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{item.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{item.description}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Category: {item.category.replace('_', ' ')}
                      <span aria-hidden="true"> · </span>
                      {item.modifiesFiles ? 'File patch with backup + rollback' : 'Immediate runtime operation'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!item.available || previewLoadingId === item.id || applyingId === item.id}
                      onClick={() =>
                        item.modifiesFiles ? handlePreviewFix(item.id) : handleApplyFix(item.id)
                      }
                      className="h-9 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium hover:opacity-90 disabled:opacity-40 whitespace-nowrap"
                    >
                      {previewLoadingId === item.id || applyingId === item.id
                        ? 'Working…'
                        : item.modifiesFiles
                          ? 'Preview Diff'
                          : 'Execute'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Backup Snapshots */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-semibold">Patch Backups &amp; Rollback</h3>
            </div>
            {backups.length === 0 ? (
              <p className="px-5 py-8 text-xs text-slate-500">
                No file patches have been applied yet. Every code modification creates a restorable snapshot automatically.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {backups.map((b) => (
                  <div key={b.backupId} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white">{b.title}</span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="font-mono text-slate-500">{b.backupId}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {new Date(b.createdAt).toLocaleString()}
                        <span aria-hidden="true"> · </span>
                        {b.files.length} file(s), {b.totalChanges} change(s)
                        <span aria-hidden="true"> · </span>
                        {b.rolledBack ? 'Rolled back' : b.tscVerified ? 'TypeScript verified' : 'Pending verification'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={b.rolledBack || rollingBackId === b.backupId}
                      onClick={() => handleRollback(b.backupId)}
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {b.rolledBack ? 'Restored' : rollingBackId === b.backupId ? 'Restoring…' : 'Rollback'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RUNTIME & LOGS */}
      {activeView === 'runtime' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Node Runtime', value: report?.runtime.nodeVersion || liveStatus?.nodeVersion || '—' },
              {
                label: 'Process RSS',
                value: `${report?.runtime.memoryRssMb ?? liveStatus?.memoryRssMb ?? 0} MB`,
              },
              {
                label: 'Active Sockets',
                value: String(report?.runtime.activeSockets ?? liveStatus?.activeSockets ?? 0),
              },
              {
                label: 'Uptime',
                value: formatDuration(report?.runtime.uptimeSeconds ?? liveStatus?.uptimeSeconds ?? 0),
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] p-4"
              >
                <p className="text-xs text-slate-500">{stat.label}</p>
                <p className="text-lg font-semibold font-mono tabular-nums mt-1 text-slate-900 dark:text-white">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {report && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <Server className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-semibold">Live Integrations &amp; Process State</h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {[
                  {
                    label: 'Firestore Database',
                    value: report.runtime.firestoreCooldownActive
                      ? `Cooldown (${report.runtime.firestoreCooldownRemainingSec}s remaining)`
                      : report.runtime.firestoreConnected
                        ? 'Connected'
                        : 'Not initialized',
                  },
                  {
                    label: 'Gift Card Distributor',
                    value: report.runtime.giftCardProvider
                      ? `${report.runtime.giftCardProvider} (${report.runtime.giftCardMode})`
                      : 'Not configured',
                  },
                  {
                    label: 'Email Delivery Gateway',
                    value: report.runtime.emailGatewayConfigured ? 'Configured' : 'Not configured',
                  },
                  {
                    label: 'Sentry Server Monitoring',
                    value: report.runtime.sentryActive ? 'Active' : 'Inactive (no DSN)',
                  },
                  {
                    label: 'Heap Usage',
                    value: `${report.runtime.heapUsedMb} MB / ${report.runtime.heapTotalMb} MB`,
                  },
                  {
                    label: 'CPU / Load (1m)',
                    value: `${report.runtime.cpuCount} core(s) · ${report.runtime.loadAvg1m}`,
                  },
                ].map((row) => (
                  <div key={row.label} className="px-5 py-3 flex justify-between gap-4">
                    <span className="text-slate-500">{row.label}</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Captured Runtime Errors */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0f141d] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-semibold">Captured Runtime Errors</h3>
              </div>
              <button
                type="button"
                disabled={(report?.runtime.capturedErrorCount ?? liveStatus?.capturedErrorCount ?? 0) === 0 || applyingId === 'clear_error_buffer'}
                onClick={() => handleApplyFix('clear_error_buffer')}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-40"
              >
                Clear buffer
              </button>
            </div>
            {!report || report.runtime.recentErrors.length === 0 ? (
              <p className="px-5 py-8 text-xs text-slate-500">
                No runtime errors captured in memory.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[420px] overflow-y-auto">
                {report.runtime.recentErrors.map((e) => (
                  <div key={e.id} className="px-5 py-3.5 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-rose-600 dark:text-rose-400">
                        {e.source} · {e.level}
                        {e.route ? ` · ${e.route}` : ''}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {new Date(e.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-800 dark:text-slate-200">{e.message}</p>
                    {e.stackPreview && (
                      <pre className="text-[11px] font-mono text-slate-500 bg-slate-50 dark:bg-slate-900/70 rounded-md px-3 py-2 overflow-x-auto">
                        {e.stackPreview}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Diff Preview Modal */}
      {activePreview && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={() => !applyingId && setActivePreview(null)}
          />
          <div className="relative z-10 w-full max-w-2xl max-h-[85vh] bg-white dark:bg-[#0f141d] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Preview: {activePreview.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {activePreview.fileCount} file(s) · {activePreview.totalChanges} change(s) · Automatic backup &amp; rollback on error
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePreview(null)}
                disabled={Boolean(applyingId)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {activePreview.description}
              </p>
              {activePreview.warning && (
                <p className="text-xs text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 rounded-lg px-3 py-2">
                  {activePreview.warning}
                </p>
              )}
              {activePreview.diffs.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No matching lines found to change.</p>
              ) : (
                activePreview.diffs.map((d) => (
                  <div key={d.file} className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex justify-between text-[11px] font-mono">
                      <span className="truncate">{d.file}</span>
                      <span className="text-slate-500 shrink-0">
                        +{d.addedCount} / -{d.removedCount}
                      </span>
                    </div>
                    <div className="p-3 font-mono text-[11px] space-y-1 overflow-x-auto">
                      {d.preview.map((p, idx) => (
                        <div
                          key={`${p.line}-${idx}`}
                          className={`whitespace-pre px-2 py-0.5 rounded ${
                            p.type === 'remove'
                              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {p.type === 'remove' ? '- ' : '+ '}
                          <span className="opacity-60 mr-2">{p.line}</span>
                          {p.text}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActivePreview(null)}
                disabled={Boolean(applyingId)}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!activePreview.writable || activePreview.totalChanges === 0 || applyingId === activePreview.actionId}
                onClick={() => handleApplyFix(activePreview.actionId)}
                className="h-9 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium hover:opacity-90 disabled:opacity-40 inline-flex items-center gap-2"
              >
                {applyingId === activePreview.actionId && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {applyingId === activePreview.actionId ? 'Applying & Verifying…' : 'Apply with Backup'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
