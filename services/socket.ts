import { io, Socket } from 'socket.io-client';
import { Account, CryptoHolding } from '../types';
import { getAuthToken } from './authSession';

const SOCKET_URL = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

let registeredEmail: string | null = null;
let registeredRole: string | null = null;
let heartbeatTimer: NodeJS.Timeout | null = null;

export const socket: Socket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
    withCredentials: true,
    auth: (cb) => {
        cb({ token: getAuthToken() || '' });
    },
});

export const refreshSocketAuth = () => {
    try {
        if (socket.connected) {
            socket.disconnect().connect();
        } else if (!socket.active) {
            socket.connect();
        }
    } catch {
        // Non-fatal reconnect guard
    }
};

export const getRegisteredEmail = (): string | null => registeredEmail;

const startHeartbeat = () => {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => {
        if (socket.connected && registeredEmail) {
            const currentPath = typeof window !== 'undefined' ? window.location.pathname || 'Dashboard' : 'Portal';
            socket.emit('user:heartbeat', {
                email: registeredEmail.toLowerCase().trim(),
                currentPath,
                status: 'active',
                timestamp: Date.now()
            });
        }
    }, 15000);
};

socket.on('connect', () => {
    console.log('[WS CLIENT] Connected to banking central hub:', socket.id);
    if (registeredEmail) {
        socket.emit('register_user', { 
            email: registeredEmail.toLowerCase().trim(),
            role: registeredRole || 'client',
            timestamp: Date.now()
        });
        startHeartbeat();
    }
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('WS_CONNECTION_STATE_CHANGED', { detail: { connected: true, socketId: socket.id } }));
    }
});

socket.on('disconnect', (reason) => {
    console.warn('[WS CLIENT] Disconnected from banking central hub. Reason:', reason);
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('WS_CONNECTION_STATE_CHANGED', { detail: { connected: false, reason } }));
    }
});

socket.on('connect_error', (error) => {
    console.warn('[WS CLIENT] Connection error:', error.message);
});

export const registerUserSocket = (email: string, role: string = 'client') => {
    if (!email) return;
    const normalizedEmail = email.toLowerCase().trim();
    registeredEmail = normalizedEmail;
    registeredRole = role;

    const payload = { 
        email: normalizedEmail, 
        role,
        timestamp: Date.now()
    };

    if (socket.connected) {
        socket.emit('register_user', payload);
        startHeartbeat();
    } else {
        socket.once('connect', () => {
            socket.emit('register_user', payload);
            startHeartbeat();
        });
        if (!socket.active) {
            socket.connect();
        }
    }
};

export const unregisterUserSocket = () => {
    if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
    }
    registeredEmail = null;
    registeredRole = null;
};

// --- Asset Allocation Intelligence Real-Time Socket Subscription API ---

export interface SocketMarketUpdatePayload {
    crypto: Record<string, number>;
    fx?: Record<string, number>;
    source?: string;
    factor?: number;
    timestamp: string;
}

export interface SocketAllocationShiftPayload {
    eventId?: string;
    email?: string;
    accounts?: Account[];
    cryptoHoldings?: CryptoHolding[];
    selectedProfileId?: string;
    customCryptoPercent?: number;
    isCustomMode?: boolean;
    reason?: string;
    txRef?: string;
    amount?: number;
    fromLabel?: string;
    toLabel?: string;
    timestamp?: string;
}

export interface AllocationSubscriptionHandlers {
    email?: string;
    onPriceUpdate?: (payload: SocketMarketUpdatePayload) => void;
    onAllocationShift?: (payload: SocketAllocationShiftPayload) => void;
    onBalanceUpdate?: (payload: { accountId?: string; newBalance?: number; accounts?: Account[]; email?: string; reason?: string }) => void;
    onConnectionChange?: (connected: boolean, socketId?: string) => void;
}

export const subscribeToAllocationIntelligence = (handlers: AllocationSubscriptionHandlers): (() => void) => {
    const email = (handlers.email || registeredEmail || '').toLowerCase().trim();

    const handlePriceEvent = (payload: SocketMarketUpdatePayload) => {
        if (payload && payload.crypto && handlers.onPriceUpdate) {
            handlers.onPriceUpdate(payload);
        }
    };

    const handleAllocationUpdated = (payload: SocketAllocationShiftPayload) => {
        if (!payload) return;
        if (email && payload.email && payload.email.toLowerCase().trim() !== email) {
            return;
        }
        handlers.onAllocationShift?.(payload);
    };

    const handleBalanceUpdated = (payload: any) => {
        if (!payload) return;
        if (email && payload.email && payload.email.toLowerCase().trim() !== email) {
            return;
        }
        handlers.onBalanceUpdate?.(payload);
    };

    const handleConnect = () => {
        handlers.onConnectionChange?.(true, socket.id);
        socket.emit('allocation:subscribe', { email, timestamp: Date.now() });
    };

    const handleDisconnect = () => {
        handlers.onConnectionChange?.(false, undefined);
    };

    // Attach Socket.IO listeners
    socket.on('allocation:price_update', handlePriceEvent);
    socket.on('market_update', handlePriceEvent);
    socket.on('allocation:updated', handleAllocationUpdated);
    socket.on('user:balance_updated', handleBalanceUpdated);
    socket.on('server:db_accounts_updated', handleBalanceUpdated);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    // Emit initial subscription handshake immediately if connected
    if (socket.connected) {
        handlers.onConnectionChange?.(true, socket.id);
        socket.emit('allocation:subscribe', { email, timestamp: Date.now() });
    } else if (!socket.active) {
        socket.connect();
    }

    return () => {
        socket.off('allocation:price_update', handlePriceEvent);
        socket.off('market_update', handlePriceEvent);
        socket.off('allocation:updated', handleAllocationUpdated);
        socket.off('user:balance_updated', handleBalanceUpdated);
        socket.off('server:db_accounts_updated', handleBalanceUpdated);
        socket.off('connect', handleConnect);
        socket.off('disconnect', handleDisconnect);
    };
};

export const emitAllocationShift = (payload: SocketAllocationShiftPayload) => {
    const enriched: SocketAllocationShiftPayload = {
        ...payload,
        eventId: payload.eventId || `alloc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        email: (payload.email || registeredEmail || '').toLowerCase().trim() || undefined,
        timestamp: payload.timestamp || new Date().toISOString()
    };
    socket.emit('allocation:shift', enriched);
    if (enriched.accounts) {
        socket.emit('client:accounts_updated', {
            email: enriched.email,
            accounts: enriched.accounts,
            reason: enriched.reason || 'Asset Allocation Rebalance'
        });
    }
};

export const emitMarketShock = (options: { factor?: number; reset?: boolean; prices?: Record<string, number> }) => {
    socket.emit('allocation:market_shock', {
        ...options,
        timestamp: new Date().toISOString()
    });
};
