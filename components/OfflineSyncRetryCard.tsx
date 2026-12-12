import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Zap,
  Activity
} from 'lucide-react';
import { Transaction, TransactionStatus } from '../types';
import { offlineSyncService, OfflineSyncStatus, SmartRetryResult } from '../services/offlineSyncService';
import { useCurrency } from '../contexts/CurrencyContext';

interface OfflineSyncRetryCardProps {
  transactions: Transaction[];
  userEmail: string;
  onTransactionsUpdated?: (updated: Transaction[]) => void;
  className?: string;
}

export const OfflineSyncRetryCard: React.FC<OfflineSyncRetryCardProps> = ({
  transactions,
  userEmail,
  onTransactionsUpdated,
  className = ''
}) => {
  const { formatCurrency } = useCurrency();
  const [status, setStatus] = useState<OfflineSyncStatus>(() => offlineSyncService.getStatus(transactions));
  const [retryResult, setRetryResult] = useState<SmartRetryResult | null>(null);
  const [currentProgress, setCurrentProgress] = useState<{ current: number; total: number; txId: string } | null>(null);
  const [retryLogs, setRetryLogs] = useState<string[]>([]);

  const stuckTxs = offlineSyncService.getStuckTransactions(transactions);

  useEffect(() => {
    const unsubscribe = offlineSyncService.subscribe((newStatus) => {
      setStatus(newStatus);
    });
    return unsubscribe;
  }, []);

  // Update status when transactions change
  useEffect(() => {
    setStatus(offlineSyncService.getStatus(transactions));
  }, [transactions]);

  // Handle auto-retry event triggered by network restoration
  useEffect(() => {
    const handleAutoRetryEvent = () => {
      if (stuckTxs.length > 0 && !status.isRetrying) {
        handleExecuteSmartRetry();
      }
    };

    window.addEventListener('TRIGGER_OFFLINE_SMART_RETRY', handleAutoRetryEvent);
    return () => {
      window.removeEventListener('TRIGGER_OFFLINE_SMART_RETRY', handleAutoRetryEvent);
    };
  }, [stuckTxs.length, status.isRetrying, userEmail]);

  const handleExecuteSmartRetry = async () => {
    if (status.isRetrying || stuckTxs.length === 0) return;

    try {
      setRetryLogs(prev => [`[${new Date().toLocaleTimeString()}] Triggering smart backoff synchronization...`, ...prev.slice(0, 4)]);
      const result = await offlineSyncService.retryStuckTransactions(
        userEmail,
        transactions,
        (progress) => {
          setCurrentProgress(progress);
        }
      );

      setRetryResult(result);
      if (result.logs) {
        setRetryLogs(prev => [...result.logs, ...prev].slice(0, 8));
      }

      if (onTransactionsUpdated && result.updatedTransactions) {
        onTransactionsUpdated(result.updatedTransactions);
      }
    } catch (err: any) {
      console.error('[OfflineSyncRetryCard] Smart retry failed:', err);
    } finally {
      setCurrentProgress(null);
    }
  };

  // If there are no stuck transactions and no recent retry logs, hide or show minimal standby
  if (stuckTxs.length === 0 && !retryResult) {
    return null;
  }

  return (
    <div
      id="smart-offline-sync-retry-card"
      className={`bank-widget-card bg-surface-card border rounded-3xl p-5 sm:p-6 transition-all duration-300 shadow-widget text-content-primary ${
        stuckTxs.length > 0
          ? 'border-amber-500/40'
          : 'border-stroke-DEFAULT'
      } ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left Side: Status Info */}
        <div className="flex items-start gap-3.5">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border ${
            stuckTxs.length > 0
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
          }`}>
            {status.isRetrying ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : stuckTxs.length > 0 ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-base font-bold text-content-primary tracking-tight">
                {stuckTxs.length > 0
                  ? 'Pending Transactions Synchronization'
                  : 'All Pending Transactions Synchronized'}
              </h4>
              {stuckTxs.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-content-dim">·</span>
                  <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300">
                    {stuckTxs.length} Pending Settlement
                  </span>
                </>
              )}
              <span aria-hidden="true" className="text-content-dim">·</span>
              <span className={`text-[11px] font-medium flex items-center gap-1 ${
                status.isOnline
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-content-muted'
              }`}>
                {status.isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                {status.isOnline ? 'Online Satellite' : 'Offline Enclave'}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {stuckTxs.length > 0
                ? 'Transactions initiated during intermittent network disruptions are queued in the offline synchronization service. The smart retry engine automatically reconciles them with exponential backoff.'
                : 'All queued transactions have been confirmed and reconciled to the immutable remote ledger.'}
            </p>
          </div>
        </div>

        {/* Right Side: Action Trigger */}
        {stuckTxs.length > 0 && (
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <button
              type="button"
              disabled={status.isRetrying}
              onClick={handleExecuteSmartRetry}
              className={`px-4 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all shadow-sm ${
                status.isRetrying
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  : 'bg-amber-600 hover:bg-amber-700 active:scale-95 text-white shadow-amber-600/20'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${status.isRetrying ? 'animate-spin' : ''}`} />
              {status.isRetrying ? (
                <span>Retrying {currentProgress ? `(${currentProgress.current}/${currentProgress.total})...` : '...'}</span>
              ) : (
                <span>Retry Stuck Transactions</span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Stuck Transactions Drawer */}
      {stuckTxs.length > 0 && (
        <div className="mt-4 pt-4 border-t border-amber-500/20">
          <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-amber-500" />
            Queued Transactions ({stuckTxs.length})
          </p>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {stuckTxs.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-white/70 dark:bg-slate-900/60 border border-amber-500/20 text-xs text-slate-800 dark:text-slate-200 font-mono"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                  <div className="truncate">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {tx.recipient?.fullName || tx.description || 'Pending Transfer'}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-normal truncate">
                      ID: {tx.id} • {tx.type?.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatCurrency(tx.sendAmount || tx.receiveAmount || 0)}
                  </span>
                  <span className="block text-[9px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                    {tx.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Logs or Feedback */}
      {retryLogs.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800/80 text-[10px] font-mono text-slate-500 dark:text-slate-400 space-y-1">
          {retryLogs.slice(0, 3).map((log, idx) => (
            <div key={idx} className="flex items-center gap-1.5 truncate">
              <Zap className="w-3 h-3 text-amber-500 shrink-0" />
              <span className="truncate">{log}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
