import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { socket } from '../services/socket';
import { db } from '../services/database';

interface RealTimeSyncContextType {
    isConnected: boolean;
    lastSyncedAt: Date | null;
    isSyncing: boolean;
    forceSync: () => Promise<void>;
    broadcastOverrideApplied: (payload: {
        email: string;
        oldEmail?: string;
        user?: any;
        accounts?: any[];
        cards?: any[];
        note?: string;
    }) => void;
}

const RealTimeSyncContext = createContext<RealTimeSyncContextType>({
    isConnected: true,
    lastSyncedAt: null,
    isSyncing: false,
    forceSync: async () => {},
    broadcastOverrideApplied: () => {},
});

export const RealTimeSyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isConnected, setIsConnected] = useState<boolean>(socket.connected ?? true);
    const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(new Date());
    const [isSyncing, setIsSyncing] = useState<boolean>(false);

    const performSync = useCallback(async (isManual: boolean = false) => {
        if (isSyncing) return;
        setIsSyncing(true);
        try {
            // Manually flush local transaction ledger to Firestore database
            if (typeof db.flushLocalLedgerToFirestore === 'function') {
                await db.flushLocalLedgerToFirestore();
            }

            // Re-validate database entities and alerts directly against Firestore snapshot
            await Promise.all([
                db.getAllUsers(),
                db.getAdminDismissedAlerts(),
                db.getAdminReadAlerts(),
                db.getAllTransactions()
            ]);
            
            setLastSyncedAt(new Date());

            if (isManual && typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('db_users_updated', { detail: { source: 'RealTimeSyncProvider' } }));
                window.dispatchEvent(new CustomEvent('db_accounts_updated', { detail: { source: 'RealTimeSyncProvider' } }));
                window.dispatchEvent(new CustomEvent('db_alerts_updated', { detail: { source: 'RealTimeSyncProvider' } }));
                window.dispatchEvent(new CustomEvent('db_transactions_updated', { detail: { source: 'RealTimeSyncProvider' } }));
                window.dispatchEvent(new CustomEvent('STATE_OVERRIDE_APPLIED', { detail: { source: 'RealTimeSyncProvider' } }));
            }
        } catch (error) {
            console.warn('[RealTimeSyncProvider] Re-validation sync note:', error);
        } finally {
            setIsSyncing(false);
        }
    }, [isSyncing]);

    const broadcastOverrideApplied = useCallback((payload: {
        email: string;
        oldEmail?: string;
        user?: any;
        accounts?: any[];
        cards?: any[];
        note?: string;
    }) => {
        try {
            console.log('[RealTimeSyncProvider] Broadcasting STATE_OVERRIDE_APPLIED:', payload);
            socket.emit('STATE_OVERRIDE_APPLIED', payload);
            socket.emit('admin:force_accounts_update', payload);
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('STATE_OVERRIDE_APPLIED', { detail: payload }));
                window.dispatchEvent(new CustomEvent('db_users_updated', { detail: payload }));
                window.dispatchEvent(new CustomEvent('db_accounts_updated', { detail: payload }));
            }
            performSync(true);
        } catch (e) {
            console.warn('[RealTimeSyncProvider] Error broadcasting override:', e);
        }
    }, [performSync]);

    useEffect(() => {
        const handleConnect = () => {
            console.log('[RealTimeSyncProvider] WebSocket connected. State active.');
            setIsConnected(true);
            performSync(false);
        };

        const handleDisconnect = (reason: string) => {
            console.warn(`[RealTimeSyncProvider] WebSocket disconnected (${reason}).`);
            setIsConnected(false);
        };

        const handleConnectError = (err: Error) => {
            console.warn('[RealTimeSyncProvider] WebSocket connection note:', err.message);
            setIsConnected(false);
        };

        socket.on('connect', handleConnect);
        socket.on('disconnect', handleDisconnect);
        socket.on('connect_error', handleConnectError);

        // Gentle periodic background check every 60 seconds
        const syncInterval = setInterval(() => {
            performSync(false);
        }, 60000);

        // Network status change listeners
        const handleOnline = () => {
            console.log('[RealTimeSyncProvider] Network online.');
            performSync(true);
        };

        const handleRemoteOverride = (data: any) => {
            console.log('[RealTimeSyncProvider] Received STATE_OVERRIDE_APPLIED from socket:', data);
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('STATE_OVERRIDE_APPLIED', { detail: data }));
                window.dispatchEvent(new CustomEvent('db_users_updated', { detail: data }));
                window.dispatchEvent(new CustomEvent('db_accounts_updated', { detail: data }));
            }
            performSync(true);
        };

        socket.on('STATE_OVERRIDE_APPLIED', handleRemoteOverride);

        window.addEventListener('online', handleOnline);

        return () => {
            socket.off('connect', handleConnect);
            socket.off('disconnect', handleDisconnect);
            socket.off('connect_error', handleConnectError);
            socket.off('STATE_OVERRIDE_APPLIED', handleRemoteOverride);
            clearInterval(syncInterval);
            window.removeEventListener('online', handleOnline);
        };
    }, [performSync]);

    return (
        <RealTimeSyncContext.Provider
            value={{
                isConnected,
                lastSyncedAt,
                isSyncing,
                forceSync: () => performSync(true),
                broadcastOverrideApplied
            }}
        >
            {children}
        </RealTimeSyncContext.Provider>
    );
};

export const useRealTimeSync = () => useContext(RealTimeSyncContext);
