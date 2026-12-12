import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  Search,
  Filter,
  RefreshCw,
  Download,
  Shield,
  Key,
  ArrowLeftRight,
  UserCheck,
  AlertTriangle,
  Clock,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  FileText,
  Copy,
  Check,
  Database,
  ExternalLink,
  Layers,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../services/database';

export interface SystemActionLogItem {
  id: string;
  userId?: string;
  userEmail: string;
  action: string;
  details: string | any;
  timestamp: string;
}

interface AdminSystemActionLogsProps {
  onSelectUser?: (email: string) => void;
  className?: string;
}

export const AdminSystemActionLogs: React.FC<AdminSystemActionLogsProps> = ({
  onSelectUser,
  className = ''
}) => {
  const [logs, setLogs] = useState<SystemActionLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'auth' | 'transaction' | 'compliance' | 'admin'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | '1h' | '24h' | '7d'>('all');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);

  // Fetch real-time logs from db.getUserActionLogs() & localStorage
  const fetchLogs = async () => {
    try {
      setIsRefreshing(true);
      const fetched = await db.getUserActionLogs();
      setLogs(fetched || []);
    } catch (err) {
      console.warn('[AdminSystemActionLogs] Error fetching logs:', err);
      // Fallback directly to local cache
      try {
        const local = JSON.parse(localStorage.getItem('prb_user_audit_logs_v1') || '[]');
        setLogs(local);
      } catch (e) {
        setLogs([]);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLogs();

    // Listen for real-time window events dispatched by db.logUserAction
    const handleLiveActionLogged = (event: any) => {
      const newLog = event.detail;
      if (newLog) {
        setLogs((prev) => {
          if (prev.some((item) => item.id === newLog.id)) return prev;
          return [newLog, ...prev].slice(0, 1000);
        });
      }
    };

    window.addEventListener('db_user_action_logged', handleLiveActionLogged);
    window.addEventListener('db_users_updated', fetchLogs);

    // Auto-poll every 8 seconds if enabled
    let pollInterval: NodeJS.Timeout | null = null;
    if (autoRefreshEnabled) {
      pollInterval = setInterval(fetchLogs, 8000);
    }

    return () => {
      window.removeEventListener('db_user_action_logged', handleLiveActionLogged);
      window.removeEventListener('db_users_updated', fetchLogs);
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [autoRefreshEnabled]);

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Helper to categorize actions
  const getActionCategory = (action: string): 'auth' | 'transaction' | 'compliance' | 'admin' => {
    const act = (action || '').toLowerCase();
    if (act.includes('auth') || act.includes('login') || act.includes('unlock') || act.includes('logout') || act.includes('password')) {
      return 'auth';
    }
    if (act.includes('transaction') || act.includes('transfer') || act.includes('settle') || act.includes('refund') || act.includes('deposit') || act.includes('withdrawal') || act.includes('apex')) {
      return 'transaction';
    }
    if (act.includes('kyc') || act.includes('dossier') || act.includes('compliance') || act.includes('verify') || act.includes('risk') || act.includes('halt')) {
      return 'compliance';
    }
    return 'admin';
  };

  // Helper to parse details
  const parseDetails = (details: any) => {
    if (!details) return {};
    if (typeof details === 'object') return details;
    try {
      return JSON.parse(details);
    } catch {
      return { raw: String(details) };
    }
  };

  // Filtered logs
  const filteredLogs = useMemo(() => {
    const now = Date.now();
    return logs.filter((log) => {
      // Category filter
      if (selectedCategory !== 'all') {
        const cat = getActionCategory(log.action);
        if (cat !== selectedCategory) return false;
      }

      // Date range filter
      if (dateFilter !== 'all') {
        const logTime = new Date(log.timestamp).getTime();
        const diffMs = now - logTime;
        if (dateFilter === '1h' && diffMs > 3600 * 1000) return false;
        if (dateFilter === '24h' && diffMs > 24 * 3600 * 1000) return false;
        if (dateFilter === '7d' && diffMs > 7 * 24 * 3600 * 1000) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const emailMatch = (log.userEmail || '').toLowerCase().includes(q);
        const actionMatch = (log.action || '').toLowerCase().includes(q);
        const idMatch = (log.id || '').toLowerCase().includes(q);
        const userIdMatch = (log.userId || '').toLowerCase().includes(q);
        const detailsString = typeof log.details === 'object' ? JSON.stringify(log.details) : String(log.details || '');
        const detailsMatch = detailsString.toLowerCase().includes(q);

        return emailMatch || actionMatch || idMatch || userIdMatch || detailsMatch;
      }

      return true;
    });
  }, [logs, selectedCategory, dateFilter, searchQuery]);

  // Metrics
  const stats = useMemo(() => {
    const total = logs.length;
    const authLogs = logs.filter((l) => getActionCategory(l.action) === 'auth');
    const loginAttempts = authLogs.length;
    const txModifications = logs.filter((l) => getActionCategory(l.action) === 'transaction').length;
    const uniqueActors = new Set(logs.map((l) => l.userEmail).filter(Boolean)).size;

    return {
      total,
      loginAttempts,
      txModifications,
      uniqueActors
    };
  }, [logs]);

  // Action badge UI renderer
  const renderActionBadge = (action: string) => {
    const act = (action || '').toLowerCase();
    const cat = getActionCategory(action);

    if (act.includes('fail') || act.includes('reject') || act.includes('banned') || act.includes('blocked')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-mono text-[11px] font-bold">
          <XCircle className="w-3 h-3 text-rose-500" />
          {action}
        </span>
      );
    }

    if (act.includes('success') || act.includes('verified') || act.includes('approve') || act.includes('active')) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-mono text-[11px] font-bold">
          <CheckCircle className="w-3 h-3 text-emerald-500" />
          {action}
        </span>
      );
    }

    if (cat === 'auth') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 font-mono text-[11px] font-bold">
          <Key className="w-3 h-3 text-sky-500" />
          {action}
        </span>
      );
    }

    if (cat === 'transaction') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 font-mono text-[11px] font-bold">
          <ArrowLeftRight className="w-3 h-3 text-amber-500" />
          {action}
        </span>
      );
    }

    if (cat === 'compliance') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 font-mono text-[11px] font-bold">
          <UserCheck className="w-3 h-3 text-purple-500" />
          {action}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-500/10 border border-slate-500/20 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-bold">
        <Activity className="w-3 h-3 text-slate-400" />
        {action}
      </span>
    );
  };

  // Export to CSV
  const handleExportCsv = () => {
    if (filteredLogs.length === 0) return;
    const headers = ['ID', 'Timestamp (UTC)', 'User / Actor', 'Action', 'Details'];
    const rows = filteredLogs.map((log) => [
      log.id,
      new Date(log.timestamp).toISOString(),
      log.userEmail,
      log.action,
      typeof log.details === 'object' ? JSON.stringify(log.details).replace(/"/g, '""') : String(log.details || '').replace(/"/g, '""')
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => `"${e.join('","')}"`)].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `system_action_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to JSON
  const handleExportJson = () => {
    if (filteredLogs.length === 0) return;
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(filteredLogs, null, 2))}`;
    const link = document.createElement('a');
    link.setAttribute('href', jsonString);
    link.setAttribute('download', `system_action_logs_${Date.now()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Top Header & Live Telemetry Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-sky-500 to-amber-500" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                  Real-Time System Action Logs
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Live Telemetry Stream
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Searchable, real-time audit ledger of all user actions, authentication attempts, and transaction adjustments via <code className="font-mono text-emerald-600 dark:text-emerald-400">db.logUserAction</code>.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setAutoRefreshEnabled((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                autoRefreshEnabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-600/40'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${autoRefreshEnabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              Auto-Refresh {autoRefreshEnabled ? 'On (8s)' : 'Paused'}
            </button>

            <button
              type="button"
              onClick={fetchLogs}
              disabled={isRefreshing}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-500' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
            >
              <FileText className="w-3.5 h-3.5" />
              JSON
            </button>
          </div>
        </div>

        {/* 4 Statistical Metric Tiles */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-100 dark:border-white/10">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 font-mono block">
              Total Logged Actions
            </span>
            <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
              {stats.total.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400">All audit events</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-sky-600 dark:text-sky-400 font-mono block">
              Auth & Login Attempts
            </span>
            <div className="text-xl font-bold font-mono text-sky-600 dark:text-sky-400 mt-1">
              {stats.loginAttempts.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400">Logins, unlocks, 2FA</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-amber-600 dark:text-amber-400 font-mono block">
              Transaction Modifications
            </span>
            <div className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">
              {stats.txModifications.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400">Creates, status updates</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 font-mono block">
              Unique Active Actors
            </span>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.uniqueActors.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400">Users, admins & system</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by action, email, user ID, or payload keyword..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All Actions ({logs.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory('auth')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === 'auth'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Auth & Login
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory('transaction')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === 'transaction'
                ? 'bg-amber-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Transactions
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory('compliance')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === 'compliance'
                ? 'bg-purple-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Compliance & KYC
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory('admin')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === 'admin'
                ? 'bg-slate-700 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Admin Directives
          </button>
        </div>

        {/* Date Filter Dropdown */}
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="all">All Time</option>
            <option value="1h">Last 1 Hour</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
          </select>
        </div>
      </div>

      {/* Main Table / Logs Card List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-mono">
              Filtered Records:
            </span>
            <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {filteredLogs.length} items
            </span>
          </div>

          <span className="text-[11px] font-mono text-slate-400">
            Source: db.logUserAction · Firestore audit_logs & Local Enclave
          </span>
        </div>

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-xs font-mono text-slate-500">Querying real-time system action logs...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="py-20 text-center space-y-2">
            <Database className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">No action logs found</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No system action entries matched your filter criteria. Try resetting search terms or switching the category.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/5 overflow-x-auto">
            {filteredLogs.map((log) => {
              const isExpanded = expandedLogId === log.id;
              const detailsObj = parseDetails(log.details);
              const formattedDate = new Date(log.timestamp).toLocaleString();
              const isCopied = copiedId === log.id;

              return (
                <div
                  key={log.id}
                  className="p-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Left: Action & Actor */}
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="mt-0.5 shrink-0">
                        {renderActionBadge(log.action)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {log.userEmail || 'system@firstpacific.com'}
                          </span>

                          {onSelectUser && log.userEmail && log.userEmail !== 'system@firstpacific.com' && (
                            <button
                              type="button"
                              onClick={() => onSelectUser(log.userEmail)}
                              title="Inspect this user profile"
                              className="text-[10px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                            >
                              Inspect User <ExternalLink className="w-2.5 h-2.5" />
                            </button>
                          )}

                          <span className="text-[10px] font-mono text-slate-400 truncate">
                            ID: {log.id}
                          </span>
                        </div>

                        {/* Quick preview of details */}
                        <div className="mt-1 text-xs text-slate-600 dark:text-slate-300 font-mono truncate max-w-2xl">
                          {typeof log.details === 'object'
                            ? JSON.stringify(log.details)
                            : String(log.details || '—')}
                        </div>
                      </div>
                    </div>

                    {/* Right: Timestamp & Expand Action */}
                    <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-xs font-mono font-medium text-slate-700 dark:text-slate-300 block">
                          {formattedDate}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {new Date(log.timestamp).toISOString().substring(11, 19)} UTC
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(JSON.stringify(log, null, 2), log.id)}
                          title="Copy Full Log JSON"
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 transition-colors cursor-pointer"
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              <span>Hide</span>
                              <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              <span>Inspect</span>
                              <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Payload Inspector */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="mt-3 pt-3 border-t border-slate-100 dark:border-white/5 overflow-hidden"
                      >
                        <div className="p-4 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 font-mono text-xs space-y-2">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px] text-slate-400">
                            <span>RAW TELEMETRY PAYLOAD</span>
                            <span>TRACE ID: {log.id}</span>
                          </div>
                          <pre className="overflow-x-auto p-2 bg-slate-900 rounded-lg text-emerald-400 custom-scrollbar max-h-60">
                            {JSON.stringify(
                              {
                                id: log.id,
                                action: log.action,
                                actor: log.userEmail,
                                userId: log.userId,
                                timestamp: log.timestamp,
                                parsedDetails: detailsObj,
                                rawDetails: log.details
                              },
                              null,
                              2
                            )}
                          </pre>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
