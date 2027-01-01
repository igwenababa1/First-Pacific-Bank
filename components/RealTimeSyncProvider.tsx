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
            // Re-validate database entities directly against authoritative server/cache immediately
            await Promise.all([
                db.getAllUsers({ forceRefresh: isManual }),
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

            // Flush any queued local ledger writes in the background without delaying UI sync
            if (typeof db.flushLocalLedgerToFirestore === 'function') {
                void db.flushLocalLedgerToFirestore().catch(() => {});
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
        profile?: any;
        accounts?: any[];
        cards?: any[];
        note?: string;
    }) => {
        try {
            const enrichedPayload = { ...payload, timestamp: new Date().toISOString() };
            console.log('[RealTimeSyncProvider] Broadcasting STATE_OVERRIDE_APPLIED:', enrichedPayload);
            // 1. Real-time WebSocket broadcast to server & all connected clients/devices
            socket.emit('STATE_OVERRIDE_APPLIED', enrichedPayload);
            socket.emit('admin:force_accounts_update', enrichedPayload);
            socket.emit('admin:users_updated', enrichedPayload);

            // 2. Instant same-tab window broadcast
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('STATE_OVERRIDE_APPLIED', { detail: enrichedPayload }));
                window.dispatchEvent(new CustomEvent('db_users_updated', { detail: enrichedPayload }));
                window.dispatchEvent(new CustomEvent('db_accounts_updated', { detail: enrichedPayload }));

                // 3. Instant cross-tab BroadcastChannel + localStorage ping
                if ('BroadcastChannel' in window) {
                    try {
                        const bc = new BroadcastChannel('fpb_realtime_sync');
                        bc.postMessage({ type: 'STATE_OVERRIDE_APPLIED', payload: enrichedPayload });
                        bc.postMessage({ type: 'USERS_UPDATED', email: enrichedPayload.email });
                        bc.postMessage({ type: 'ACCOUNTS_UPDATED', email: enrichedPayload.email });
                        bc.close();
                    } catch (_) {}
                }
                try {
                    localStorage.setItem('fpb_realtime_sync_event', `${Date.now()}:${enrichedPayload.email || ''}`);
                } catch (_) {}
            }
            setLastSyncedAt(new Date());
        } catch (e) {
            console.warn('[RealTimeSyncProvider] Error broadcasting override:', e);
        }
    }, []);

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

        // Background consistency check every 20 seconds (non-blocking)
        const syncInterval = setInterval(() => {
            performSync(false);
        }, 20000);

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
            setLastSyncedAt(new Date());
        };

        socket.on('STATE_OVERRIDE_APPLIED', handleRemoteOverride);
        socket.on('admin:user_updated', handleRemoteOverride);

        let bc: BroadcastChannel | null = null;
        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
            try {
                bc = new BroadcastChannel('fpb_realtime_sync');
                bc.onmessage = (event) => {
                    const msgType = event?.data?.type;
                    if (
                        msgType === 'STATE_OVERRIDE_APPLIED' ||
                        msgType === 'USERS_UPDATED' ||
                        msgType === 'ACCOUNTS_UPDATED' ||
                        msgType === 'TRANSACTIONS_UPDATED' ||
                        msgType === 'SYSTEM_OPTIONS_UPDATED' ||
                        msgType === 'db_users_updated' ||
                        msgType === 'db_accounts_updated'
                    ) {
                        const detail = event?.data?.payload || event?.data;
                        if (msgType === 'STATE_OVERRIDE_APPLIED') {
                            window.dispatchEvent(new CustomEvent('STATE_OVERRIDE_APPLIED', { detail }));
                        } else if (msgType === 'SYSTEM_OPTIONS_UPDATED' && detail?.options) {
                            window.dispatchEvent(new CustomEvent('admin_system_options_updated', { detail: detail.options }));
                        } else if (msgType === 'USERS_UPDATED' || msgType === 'db_users_updated') {
                            window.dispatchEvent(new CustomEvent('db_users_updated', { detail }));
                        } else if (msgType === 'ACCOUNTS_UPDATED' || msgType === 'db_accounts_updated') {
                            window.dispatchEvent(new CustomEvent('db_accounts_updated', { detail }));
                        } else if (msgType === 'TRANSACTIONS_UPDATED') {
                            window.dispatchEvent(new CustomEvent('db_transactions_updated', { detail }));
                        }
                        setLastSyncedAt(new Date());
                    }
                };
            } catch (_) {}
        }

        const handleStorageSync = (e: StorageEvent) => {
            if (e.key === 'fpb_realtime_sync_event') {
                window.dispatchEvent(new CustomEvent('db_users_updated', { detail: { source: 'storage_event' } }));
                window.dispatchEvent(new CustomEvent('db_accounts_updated', { detail: { source: 'storage_event' } }));
                setLastSyncedAt(new Date());
            } else if (e.key === 'prb_system_options_v2' && e.newValue) {
                try {
                    const parsed = JSON.parse(e.newValue);
                    window.dispatchEvent(new CustomEvent('admin_system_options_updated', { detail: parsed }));
                } catch (_) {}
            }
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('storage', handleStorageSync);

        return () => {
            socket.off('connect', handleConnect);
            socket.off('disconnect', handleDisconnect);
            socket.off('connect_error', handleConnectError);
            socket.off('STATE_OVERRIDE_APPLIED', handleRemoteOverride);
            socket.off('admin:user_updated', handleRemoteOverride);
            clearInterval(syncInterval);
            if (bc) {
                try { bc.close(); } catch (_) {}
            }
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('storage', handleStorageSync);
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
