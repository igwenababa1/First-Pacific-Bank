import { db } from './database';
import { Transaction, TransactionStatus } from '../types';
import { retryWithBackoff } from './balanceSyncService';

export interface SmartRetryResult {
  totalStuck: number;
  retried: number;
  resolved: number;
  failed: number;
  updatedTransactions: Transaction[];
  logs: string[];
}

export interface OfflineSyncStatus {
  isOnline: boolean;
  isRetrying: boolean;
  stuckCount: number;
  lastRetryTimestamp?: string;
  lastRetryResult?: 'success' | 'partial' | 'failure';
  retryAttempts: number;
}

type SyncStatusListener = (status: OfflineSyncStatus) => void;

class OfflineSyncService {
  private isRetrying: boolean = false;
  private retryAttempts: number = 0;
  private lastRetryTimestamp?: string;
  private lastRetryResult?: 'success' | 'partial' | 'failure';
  private statusListeners: Set<SyncStatusListener> = new Set();
  private autoRetryIntervalId: any = null;
  private processedRetryIds: Set<string> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        console.log('[OfflineSyncService] Network restored. Scheduling smart retry for stuck transactions...');
        this.notifyListeners();
        // Give socket and network 1.5s to stabilize before executing backoff queue
        setTimeout(() => {
          this.triggerAutoRetry();
        }, 1500);
      });

      window.addEventListener('offline', () => {
        console.warn('[OfflineSyncService] Network dropped. Offline queue active.');
        this.notifyListeners();
      });

      // Periodic check every 25 seconds for any transactions stuck in SUBMITTED
      this.autoRetryIntervalId = setInterval(() => {
        if (this.isNetworkOnline() && !this.isRetrying) {
          this.triggerAutoRetry();
        }
      }, 25000);
    }
  }

  public isNetworkOnline(): boolean {
    if (typeof navigator === 'undefined') return true;
    const isOverrideOffline = typeof localStorage !== 'undefined' && localStorage.getItem('fpb_offline_mode_override') === 'true';
    return navigator.onLine && !isOverrideOffline;
  }

  public getStatus(transactions?: Transaction[]): OfflineSyncStatus {
    const stuck = transactions ? this.getStuckTransactions(transactions).length : 0;
    return {
      isOnline: this.isNetworkOnline(),
      isRetrying: this.isRetrying,
      stuckCount: stuck,
      lastRetryTimestamp: this.lastRetryTimestamp,
      lastRetryResult: this.lastRetryResult,
      retryAttempts: this.retryAttempts
    };
  }

  public subscribe(listener: SyncStatusListener): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  private notifyListeners(transactions?: Transaction[]) {
    const status = this.getStatus(transactions);
    this.statusListeners.forEach(listener => {
      try {
        listener(status);
      } catch (err) {
        console.error('[OfflineSyncService] Error in listener callback:', err);
      }
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('OFFLINE_SYNC_STATUS_CHANGED', { detail: status }));
    }
  }

  /**
   * Identifies transactions that strictly have pending local-to-cloud syncState.
   * Never unilaterally picks up transactions awaiting Customer Care approval or settlement.
   */
  public getStuckTransactions(transactions: Transaction[]): Transaction[] {
    if (!transactions || !Array.isArray(transactions)) return [];
    
    return transactions.filter(tx => {
      if (!tx || !tx.id) return false;
      // Skip terminal failed/cancelled states
      if (tx.status === TransactionStatus.FAILED || tx.status === TransactionStatus.CANCELLED || (tx as any).status === 'Failed') {
        return false;
      }
      
      // Only sync items explicitly queued with pending local syncState
      return tx.syncState === 'pending';
    });
  }

  /**
   * Smart retry mechanism with exponential backoff and jitter to synchronize pending offline writes
   * without altering approval status or triggering unsolicited credit/receipt emails.
   */
  public async retryStuckTransactions(
    userEmail: string,
    currentTransactions: Transaction[],
    onProgress?: (progress: { current: number; total: number; txId: string }) => void
  ): Promise<SmartRetryResult> {
    if (this.isRetrying) {
      console.warn('[OfflineSyncService] Retry already in progress. Skipping concurrent run.');
      return {
        totalStuck: 0,
        retried: 0,
        resolved: 0,
        failed: 0,
        updatedTransactions: currentTransactions,
        logs: ['Retry cycle already actively running.']
      };
    }

    const stuckTxs = this.getStuckTransactions(currentTransactions);
    if (stuckTxs.length === 0) {
      return {
        totalStuck: 0,
        retried: 0,
        resolved: 0,
        failed: 0,
        updatedTransactions: currentTransactions,
        logs: ['No pending offline transactions awaiting synchronization.']
      };
    }

    this.isRetrying = true;
    this.retryAttempts++;
    this.notifyListeners(currentTransactions);

    const logs: string[] = [];
    logs.push(`[${new Date().toLocaleTimeString()}] Synchronizing ${stuckTxs.length} queued offline records...`);

    let resolvedCount = 0;
    let failedCount = 0;
    const resolvedMap = new Map<string, Transaction>();

    try {
      for (let i = 0; i < stuckTxs.length; i++) {
        const tx = stuckTxs[i];
        if (onProgress) {
          onProgress({ current: i + 1, total: stuckTxs.length, txId: tx.id });
        }

        try {
          logs.push(`Synchronizing offline state for tx ${tx.id} (${tx.type?.toUpperCase()} $${tx.sendAmount || tx.receiveAmount || 0})...`);

          // Apply exponential backoff operation for network resilience
          const syncedTx = await retryWithBackoff(async () => {
            // Check network availability
            if (!this.isNetworkOnline()) {
              throw new Error('Network offline during smart retry attempt.');
            }

            // Remote synchronization via Firestore
            const { db: firestore, sanitizeForFirestore } = await import('./firebase');
            const { doc, setDoc } = await import('firebase/firestore');

            const now = new Date();
            const updatedTimestamps = {
              ...(tx.statusTimestamps || {}),
              [tx.status || TransactionStatus.SUBMITTED]: tx.statusTimestamps?.[tx.status || TransactionStatus.SUBMITTED] || now,
            };

            // Preserve original transaction status (Customer Care approval decides completion)
            const resolvedTx: Transaction = {
              ...tx,
              status: tx.status,
              syncState: 'synced',
              estimatedArrival: tx.estimatedArrival instanceof Date ? tx.estimatedArrival : new Date(),
              statusTimestamps: updatedTimestamps,
            };

            const serializedTx = sanitizeForFirestore({
              ...resolvedTx,
              estimatedArrival: resolvedTx.estimatedArrival instanceof Date ? resolvedTx.estimatedArrival.toISOString() : resolvedTx.estimatedArrival,
              statusTimestamps: Object.fromEntries(
                Object.entries(updatedTimestamps).map(([k, v]) => [k, v instanceof Date ? v.toISOString() : v])
              )
            });

            // Commit atomic write to remote Firestore
            await setDoc(doc(firestore, "transactions", tx.id), serializedTx, { merge: true });

            // Update in local DB memory repository while suppressing duplicate receipt emails
            await db.saveTransaction({ ...(resolvedTx as any), suppressAutoReceiptEmail: true });

            return resolvedTx;
          }, {
            maxAttempts: 3,
            initialDelayMs: 350,
            backoffMultiplier: 1.8,
            jitter: true
          });

          resolvedMap.set(syncedTx.id, syncedTx);
          this.processedRetryIds.add(syncedTx.id);
          resolvedCount++;
          logs.push(`Successfully synchronized tx ${tx.id} (status preserved: ${syncedTx.status}).`);
        } catch (txError: any) {
          failedCount++;
          console.warn(`[OfflineSyncService] Failed smart retry for transaction ${tx.id}:`, txError.message);
          logs.push(`Failed to sync tx ${tx.id}: ${txError.message}`);
        }
      }

      // Also trigger balance & account synchronization if any succeeded
      if (resolvedCount > 0) {
        try {
          await db.syncAccounts(userEmail);
          logs.push('Remote account ledger balances successfully synchronized.');
        } catch (accErr: any) {
          console.warn('[OfflineSyncService] Note on account balance sync:', accErr.message);
        }
      }

      // Construct updated list of transactions
      const updatedTransactions = currentTransactions.map(t => {
        if (resolvedMap.has(t.id)) {
          return resolvedMap.get(t.id)!;
        }
        return t;
      });

      // Dispatch global events for real-time ledger update
      if (resolvedCount > 0 && typeof window !== 'undefined') {
        const resolvedList = Array.from(resolvedMap.values());
        window.dispatchEvent(new CustomEvent('REALTIME_LEDGER_UPDATE', { detail: resolvedList }));
        window.dispatchEvent(new CustomEvent('db_transactions_updated', { detail: resolvedList }));
      }

      this.lastRetryTimestamp = new Date().toISOString();
      this.lastRetryResult = failedCount === 0 ? 'success' : (resolvedCount > 0 ? 'partial' : 'failure');

      return {
        totalStuck: stuckTxs.length,
        retried: stuckTxs.length,
        resolved: resolvedCount,
        failed: failedCount,
        updatedTransactions,
        logs
      };
    } finally {
      this.isRetrying = false;
      this.notifyListeners(currentTransactions);
    }
  }

  private triggerAutoRetry() {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('TRIGGER_OFFLINE_SMART_RETRY'));
  }

  public destroy() {
    if (this.autoRetryIntervalId) {
      clearInterval(this.autoRetryIntervalId);
      this.autoRetryIntervalId = null;
    }
    this.statusListeners.clear();
  }
}

export const offlineSyncService = new OfflineSyncService();
