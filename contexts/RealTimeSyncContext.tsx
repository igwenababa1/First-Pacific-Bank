import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback, useRef } from 'react';
import { Account, Transaction, CryptoAsset, CryptoHolding } from '../types';
import { db } from '../services/database';
import { socket } from '../services/socket';
import { useNetWorthSync } from '../hooks/useNetWorthSync';
import { verifyAndRectifyBalances } from '../services/driftDetectionService';
import { db as firestore } from '../services/firebase';
import { collection, onSnapshot } from 'firebase/firestore';

interface RealTimeSyncContextType {
  accounts: Account[];
  transactions: Transaction[];
  isAccountsLoading: boolean;
  totalNetWorth: number;
  setAccounts: React.Dispatch<React.SetStateAction<Account[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  cryptoHoldings: CryptoHolding[];
  cryptoAssets: CryptoAsset[];
  setCryptoHoldings: React.Dispatch<React.SetStateAction<CryptoHolding[]>>;
  setCryptoAssets: React.Dispatch<React.SetStateAction<CryptoAsset[]>>;
  syncError: string | null;
  isWsConnected: boolean;
  retrySync: () => void;
  forceSync: () => Promise<void>;
  broadcastOverrideApplied: (payload: {
    email: string;
    oldEmail?: string;
    user?: any;
    accounts?: any[];
    cards?: any[];
    note?: string;
  }) => void;
  isSyncing: boolean;
  lastSyncedAt: Date | null;
}

const RealTimeSyncContext = createContext<RealTimeSyncContextType | undefined>(undefined);

export const useRealTimeSync = () => {
  const context = useContext(RealTimeSyncContext);
  if (!context) {
    throw new Error('useRealTimeSync must be used within a RealTimeSyncProvider');
  }
  return context;
};

interface RealTimeSyncProviderProps {
  children: ReactNode;
  email: string | undefined;
  isAuthenticated: boolean;
  initialCryptoAssets: CryptoAsset[];
  initialCryptoHoldings: CryptoHolding[];
  
  // Optional external state to bind to parent (e.g. App.tsx)
  externalAccounts?: Account[];
  externalSetAccounts?: React.Dispatch<React.SetStateAction<Account[]>>;
  externalTransactions?: Transaction[];
  externalSetTransactions?: React.Dispatch<React.SetStateAction<Transaction[]>>;
  externalIsAccountsLoading?: boolean;
  externalSetIsAccountsLoading?: React.Dispatch<React.SetStateAction<boolean>>;
  isAdmin?: boolean;
}

export const RealTimeSyncProvider: React.FC<RealTimeSyncProviderProps> = ({
  children,
  email,
  isAuthenticated,
  initialCryptoAssets,
  initialCryptoHoldings,
  externalAccounts,
  externalSetAccounts,
  externalTransactions,
  externalSetTransactions,
  externalIsAccountsLoading,
  externalSetIsAccountsLoading,
  isAdmin = false,
}) => {
  const [localAccounts, localSetAccounts] = useState<Account[]>([]);
  const [localTransactions, localSetTransactions] = useState<Transaction[]>([]);
  const [localIsAccountsLoading, localSetIsAccountsLoading] = useState(true);
  const [cryptoAssets, setCryptoAssets] = useState<CryptoAsset[]>(initialCryptoAssets);
  const [cryptoHoldings, setCryptoHoldings] = useState<CryptoHolding[]>(initialCryptoHoldings);
  
  // Bind to external or local
  const accounts = externalAccounts !== undefined ? externalAccounts : localAccounts;
  const setAccounts = externalSetAccounts !== undefined ? externalSetAccounts : localSetAccounts;
  const transactions = externalTransactions !== undefined ? externalTransactions : localTransactions;
  const setTransactions = externalSetTransactions !== undefined ? externalSetTransactions : localSetTransactions;
  const isAccountsLoading = externalIsAccountsLoading !== undefined ? externalIsAccountsLoading : localIsAccountsLoading;
  const setIsAccountsLoading = externalSetIsAccountsLoading !== undefined ? externalSetIsAccountsLoading : localSetIsAccountsLoading;

  // Centralized Real-time Sync & WebSocket Error Boundary States
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isWsConnected, setIsWsConnected] = useState<boolean>(socket.connected);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(new Date());

  // Manual Retry Handler
  const retrySync = useCallback(() => {
    try {
      setSyncError(null);
      if (!socket.connected) {
        socket.connect();
      }
    } catch (err) {
      console.error('[RealTimeSyncProvider] Manual retry sync failed:', err);
      setSyncError('Retry connection failed. Please check network.');
    }
  }, []);

  // ForceSync: Flushes local transaction ledger to Firestore and triggers state refresh for active components
  const forceSync = useCallback(async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      console.log('[RealTimeSyncProvider] forceSync: flushing local transaction ledger and triggering refresh...');
      // 1. Manually flush local transaction ledger to Firestore
      if (typeof db.flushLocalLedgerToFirestore === 'function') {
        await db.flushLocalLedgerToFirestore();
      }

      // 2. Fetch fresh database states
      const cleanEmail = (email || '').toLowerCase().trim();
      const [freshUsers, freshAccounts, freshTransactions, freshCards] = await Promise.all([
        db.getAllUsers(),
        cleanEmail ? db.getAccounts(cleanEmail) : Promise.resolve([]),
        db.getAllTransactions(),
        cleanEmail ? db.getUserCards(cleanEmail) : Promise.resolve([]),
      ]);

      if (cleanEmail && freshAccounts && freshAccounts.length > 0) {
        setAccounts(freshAccounts);
      }
      if (freshTransactions && freshTransactions.length > 0) {
        setTransactions(freshTransactions);
      }

      setLastSyncedAt(new Date());
      setSyncError(null);

      // 3. Dispatch global state events
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('db_users_updated', { detail: { source: 'RealTimeSyncProvider.forceSync', users: freshUsers } }));
        window.dispatchEvent(new CustomEvent('db_accounts_updated', { detail: { source: 'RealTimeSyncProvider.forceSync', accounts: freshAccounts } }));
        window.dispatchEvent(new CustomEvent('db_transactions_updated', { detail: { source: 'RealTimeSyncProvider.forceSync', transactions: freshTransactions } }));
        window.dispatchEvent(new CustomEvent('db_cards_updated', { detail: { source: 'RealTimeSyncProvider.forceSync', cards: freshCards } }));
        window.dispatchEvent(new CustomEvent('STATE_OVERRIDE_APPLIED', { detail: { email: cleanEmail, accounts: freshAccounts, cards: freshCards, source: 'RealTimeSyncProvider.forceSync' } }));
      }
    } catch (err: any) {
      console.warn('[RealTimeSyncProvider] forceSync notice:', err?.message || err);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, email, setAccounts, setTransactions]);

  // Broadcasts STATE_OVERRIDE_APPLIED event globally whenever a Super-Edit is saved
  const broadcastOverrideApplied = useCallback((payload: {
    email: string;
    oldEmail?: string;
    user?: any;
    accounts?: any[];
    cards?: any[];
    note?: string;
  }) => {
    try {
      console.log('[RealTimeSyncProvider] Globally broadcasting STATE_OVERRIDE_APPLIED:', payload);
      // Socket broadcast to server and other clients
      socket.emit('STATE_OVERRIDE_APPLIED', payload);
      socket.emit('admin:force_accounts_update', payload);

      // Local browser window broadcast
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('STATE_OVERRIDE_APPLIED', { detail: payload }));
        window.dispatchEvent(new CustomEvent('db_users_updated', { detail: payload }));
        window.dispatchEvent(new CustomEvent('db_accounts_updated', { detail: payload }));
      }

      // Flush ledger and sync
      forceSync();
    } catch (err) {
      console.error('[RealTimeSyncProvider] Error broadcasting override applied:', err);
    }
  }, [forceSync]);

  // Centralized WebSocket Connection & Error Boundary Listener
  useEffect(() => {
    const handleConnect = () => {
      console.log('[RealTimeSyncProvider] WebSocket connected successfully');
      setIsWsConnected(true);
      setSyncError(null);
    };

    const handleConnectError = (err: Error) => {
      try {
        console.warn('[RealTimeSyncProvider Error Boundary] Caught WebSocket Connection Error:', err?.message || err);
        setIsWsConnected(false);
        setSyncError('Real-time connection warning: Reconnecting to institutional network...');
      } catch (boundaryErr) {
        console.error('[RealTimeSyncProvider Error Boundary Fatal]', boundaryErr);
      }
    };

    const handleDisconnect = (reason: string) => {
      try {
        console.warn('[RealTimeSyncProvider Error Boundary] WebSocket Disconnected:', reason);
        setIsWsConnected(false);
        if (reason === 'io server disconnect') {
          socket.connect();
        }
      } catch (boundaryErr) {
        console.error('[RealTimeSyncProvider Error Boundary Disconnect Handler]', boundaryErr);
      }
    };

    const handleRemoteStateOverride = (data: any) => {
      console.log('[RealTimeSyncProvider] Received STATE_OVERRIDE_APPLIED over WebSocket:', data);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('STATE_OVERRIDE_APPLIED', { detail: data }));
        window.dispatchEvent(new CustomEvent('db_users_updated', { detail: data }));
        window.dispatchEvent(new CustomEvent('db_accounts_updated', { detail: data }));
      }
      forceSync();
    };

    try {
      socket.on('connect', handleConnect);
      socket.on('connect_error', handleConnectError);
      socket.on('disconnect', handleDisconnect);
      socket.on('error', handleConnectError);
      socket.on('STATE_OVERRIDE_APPLIED', handleRemoteStateOverride);
    } catch (err) {
      console.error('[RealTimeSyncProvider] Error attaching WebSocket error handlers:', err);
      setSyncError('Failed to initialize real-time socket monitoring.');
    }

    return () => {
      try {
        socket.off('connect', handleConnect);
        socket.off('connect_error', handleConnectError);
        socket.off('disconnect', handleDisconnect);
        socket.off('error', handleConnectError);
        socket.off('STATE_OVERRIDE_APPLIED', handleRemoteStateOverride);
      } catch (err) {
        console.error('[RealTimeSyncProvider] Error removing WebSocket error handlers:', err);
      }
    };
  }, [forceSync]);

  // Separate ref to hold current account IDs for the transaction filter without triggering re-subscriptions
  const accountIdsRef = useRef<string[]>([]);

  // 1. Firestore Snapshot Listener for Accounts
  useEffect(() => {
    let unsubscribeAccounts: (() => void) | undefined;
    
    if (isAuthenticated && email) {
      setIsAccountsLoading(true);
      const cleanEmail = email.toLowerCase().trim();

      try {
        unsubscribeAccounts = db.subscribeToAccounts(cleanEmail, (updatedAccounts) => {
          try {
            setAccounts(updatedAccounts);
            accountIdsRef.current = updatedAccounts.map((a) => a.id);
            setIsAccountsLoading(false);
            setSyncError(null);
          } catch (accErr) {
            console.error('[RealTimeSyncProvider] Error processing account updates:', accErr);
            setIsAccountsLoading(false);
          }
        });
      } catch (err) {
        console.error('[RealTimeSyncProvider] Centralized Error Boundary caught subscription failure:', err);
        setSyncError('Data subscription error. Re-establishing secure channel...');
        setIsAccountsLoading(false);
      }
    } else {
      setAccounts([]);
      setIsAccountsLoading(false);
      accountIdsRef.current = [];
    }

    return () => {
      if (unsubscribeAccounts) unsubscribeAccounts();
    };
  }, [isAuthenticated, email]);

  // 2. Incremental Delta Snapshot Listener for Transactions
  useEffect(() => {
    let unsubscribeTransactions: (() => void) | undefined;

    if (isAuthenticated && email && !(typeof db.isFirestoreQuotaExceeded === 'function' && db.isFirestoreQuotaExceeded())) {
      const cleanEmail = email.toLowerCase().trim();
      
      try {
        Promise.resolve().then(() => {
          (() => {
            if (typeof db.isFirestoreQuotaExceeded === 'function' && db.isFirestoreQuotaExceeded()) return;
            unsubscribeTransactions = onSnapshot(collection(firestore, "transactions"), (snap) => {
              try {
                // Instead of processing all, we leverage the snapshot's internal cache.
                // The SDK only downloads deltas, reducing bandwidth.
                const currentIds = accountIdsRef.current;
                const loadedTxs: any[] = [];
                snap.forEach((docSnap) => {
                  const tx = docSnap.data() as any;
                  if (tx && tx.id && (isAdmin || currentIds.includes(tx.accountId))) {
                    if (!isAdmin && tx.id.startsWith('tx_init_')) return;
                    
                    const fallbackRaw = tx.statusTimestamps?.Submitted || tx.statusTimestamps?.submitted || tx.createdAt || tx.date || tx.timestamp || tx.estimatedArrival || Date.now();
                    const fallbackDate = fallbackRaw?.toDate ? fallbackRaw.toDate() : new Date(fallbackRaw);
                    const safeFallbackDate = Number.isNaN(fallbackDate.getTime()) ? new Date() : fallbackDate;

                    const parsedTimestamps: Record<string, Date> = {};
                    if (tx.statusTimestamps && typeof tx.statusTimestamps === 'object') {
                      for (const [k, v] of Object.entries(tx.statusTimestamps)) {
                        const d = v && (v as any).toDate ? (v as any).toDate() : new Date(v as string);
                        parsedTimestamps[k] = Number.isNaN(d.getTime()) ? safeFallbackDate : d;
                      }
                    }
                    if (!parsedTimestamps['Submitted']) {
                      parsedTimestamps['Submitted'] = safeFallbackDate;
                    }

                    const parsedTx = {
                      ...tx,
                      estimatedArrival: tx.estimatedArrival ? (tx.estimatedArrival.toDate ? tx.estimatedArrival.toDate() : new Date(tx.estimatedArrival)) : safeFallbackDate,
                      statusTimestamps: parsedTimestamps,
                      recipient: tx.recipient || {
                        id: `rcp_${tx.id}`,
                        fullName: tx.recipientName || tx.description || 'Counterparty',
                        bankName: 'First Pacific Bank',
                        accountNumber: '•••• 0000',
                        country: { code: 'US', name: 'United States', currency: 'USD', symbol: '$' }
                      }
                    };
                    loadedTxs.push(parsedTx);
                  }
                });
                
                loadedTxs.sort((a, b) => {
                  const timeA = new Date(a.statusTimestamps?.['Submitted'] || a.createdAt || a.date || a.timestamp || 0).getTime();
                  const timeB = new Date(b.statusTimestamps?.['Submitted'] || b.createdAt || b.date || b.timestamp || 0).getTime();
                  return timeB - timeA;
                });
                
                setTransactions(loadedTxs);
                setSyncError(null);
              } catch (txErr) {
                console.error('[RealTimeSyncProvider] Error processing transaction updates:', txErr);
              }
            }, (error) => {
              const errMsg = String(error?.message || error || '');
              if (errMsg.includes('quota') || errMsg.includes('Quota') || (error as any)?.code === 'resource-exhausted') {
                if (typeof db.markFirestoreQuotaExceeded === 'function') {
                  db.markFirestoreQuotaExceeded();
                }
                if (unsubscribeTransactions) {
                  unsubscribeTransactions();
                  unsubscribeTransactions = undefined;
                }
              } else {
                console.warn('[RealTimeSyncProvider] Transaction snapshot listener notice:', error.message);
              }
            });
          })();
        });
      } catch (err) {
        console.error('[RealTimeSyncProvider] Transaction subscription error:', err);
      }
    } else {
      setTransactions([]);
    }

    return () => {
      if (unsubscribeTransactions) unsubscribeTransactions();
    };
  }, [isAuthenticated, email]);

  // Background drift verification service with try-catch
  useEffect(() => {
    if (!isAuthenticated || !email || accounts.length === 0) return;

    const timer = setTimeout(() => {
      try {
        verifyAndRectifyBalances(email, accounts, transactions)
          .catch(err => {
            const msg = String(err?.message || err || '');
            if (msg.includes('Quota') || msg.includes('quota')) {
              console.warn('[DriftService] Firestore quota paused balance audit.');
            } else {
              console.warn('[DriftService Background]', msg);
            }
          });
      } catch (err) {
        console.warn('[RealTimeSyncProvider] Drift check initialization notice:', err);
      }
    }, 3000); // Debounce drift check to allow batched updates

    return () => clearTimeout(timer);
  }, [accounts, transactions, email, isAuthenticated]);

  const totalNetWorth = useNetWorthSync(accounts, cryptoHoldings, cryptoAssets);

  const value = useMemo(() => ({
    accounts,
    transactions,
    isAccountsLoading,
    totalNetWorth,
    setAccounts,
    setTransactions,
    cryptoHoldings,
    cryptoAssets,
    setCryptoHoldings,
    setCryptoAssets,
    syncError,
    isWsConnected,
    retrySync,
    forceSync,
    broadcastOverrideApplied,
    isSyncing,
    lastSyncedAt,
  }), [accounts, transactions, isAccountsLoading, totalNetWorth, cryptoHoldings, cryptoAssets, syncError, isWsConnected, retrySync, forceSync, broadcastOverrideApplied, isSyncing, lastSyncedAt]);

  return (
    <RealTimeSyncContext.Provider value={value}>
      {children}
    </RealTimeSyncContext.Provider>
  );
};
