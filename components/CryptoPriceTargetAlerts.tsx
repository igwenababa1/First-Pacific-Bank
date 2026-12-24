import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CryptoAsset } from '../types';
import { 
    Bell, 
    Plus, 
    Trash2, 
    CheckCircle2, 
    AlertTriangle, 
    TrendingUp, 
    TrendingDown, 
    Zap, 
    Clock, 
    ShieldCheck, 
    Sliders,
    X,
    Sparkles,
    Play,
    Pause
} from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';

export interface CryptoPriceAlert {
    id: string;
    assetId: string;
    symbol: string;
    name: string;
    targetPrice: number;
    initialPrice: number;
    condition: 'RISE_ABOVE' | 'FALL_BELOW';
    status: 'ACTIVE' | 'TRIGGERED' | 'PAUSED';
    note?: string;
    createdAt: string;
    triggeredAt?: string;
    lastNotifiedPrice?: number;
}

interface CryptoPriceTargetAlertsProps {
    cryptoAssets?: CryptoAsset[];
    addNotification: (type: any, title: string, message: string) => void;
    className?: string;
}

const STORAGE_KEY = 'fpb_crypto_price_target_alerts';

export const CryptoPriceTargetAlerts: React.FC<CryptoPriceTargetAlertsProps> = ({
    cryptoAssets = [],
    addNotification,
    className = ''
}) => {
    const { formatCurrency } = useCurrency();

    // Default seed alerts if none exist
    const defaultAlerts: CryptoPriceAlert[] = useMemo(() => {
        const btc = cryptoAssets.find(a => a.id === 'btc');
        const eth = cryptoAssets.find(a => a.id === 'eth');
        const sol = cryptoAssets.find(a => a.id === 'sol');

        const btcPrice = btc ? btc.price : 92000;
        const ethPrice = eth ? eth.price : 3400;
        const solPrice = sol ? sol.price : 180;

        return [
            {
                id: 'alert-btc-target',
                assetId: 'btc',
                symbol: 'BTC',
                name: 'Bitcoin',
                targetPrice: Math.round(btcPrice * 1.05),
                initialPrice: btcPrice,
                condition: 'RISE_ABOVE',
                status: 'ACTIVE',
                note: 'Breakout Resistance Target',
                createdAt: new Date(Date.now() - 3600000).toISOString()
            },
            {
                id: 'alert-eth-dip',
                assetId: 'eth',
                symbol: 'ETH',
                name: 'Ethereum',
                targetPrice: Math.round(ethPrice * 0.95),
                initialPrice: ethPrice,
                condition: 'FALL_BELOW',
                status: 'ACTIVE',
                note: 'Support Retest / Buy Dip Zone',
                createdAt: new Date(Date.now() - 7200000).toISOString()
            }
        ];
    }, [cryptoAssets]);

    // Alerts state loaded from localStorage
    const [alerts, setAlerts] = useState<CryptoPriceAlert[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (e) {
            console.error('Failed to load crypto price alerts', e);
        }
        return defaultAlerts;
    });

    // Save to localStorage
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
        } catch (e) {
            console.error('Failed to save alerts', e);
        }
    }, [alerts]);

    // Modal state for creating an alert
    const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
    const [selectedAssetId, setSelectedAssetId] = useState<string>('btc');
    const [targetPriceInput, setTargetPriceInput] = useState<string>('');
    const [conditionInput, setConditionInput] = useState<'RISE_ABOVE' | 'FALL_BELOW'>('RISE_ABOVE');
    const [alertNoteInput, setAlertNoteInput] = useState<string>('');
    const [filterTab, setFilterTab] = useState<'ACTIVE' | 'TRIGGERED' | 'ALL'>('ACTIVE');

    // Currently selected asset in form
    const currentFormAsset = useMemo(() => {
        return cryptoAssets.find(a => a.id === selectedAssetId) || cryptoAssets[0] || {
            id: 'btc',
            symbol: 'BTC',
            name: 'Bitcoin',
            price: 92000
        };
    }, [selectedAssetId, cryptoAssets]);

    // Initialize target price input when opening create modal
    const openCreateModal = (assetId?: string) => {
        const id = assetId || selectedAssetId || (cryptoAssets[0] ? cryptoAssets[0].id : 'btc');
        setSelectedAssetId(id);
        const asset = cryptoAssets.find(a => a.id === id);
        const price = asset ? asset.price : 1000;
        // Default target to +5% above
        setTargetPriceInput((price * 1.05).toFixed(price >= 100 ? 0 : 2));
        setConditionInput('RISE_ABOVE');
        setAlertNoteInput('');
        setIsCreateModalOpen(true);
    };

    // Watch for price changes and trigger alerts
    const alertedIdsRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        if (!cryptoAssets || cryptoAssets.length === 0) return;

        setAlerts(prevAlerts => {
            let hasChanges = false;
            const updated = prevAlerts.map(alert => {
                if (alert.status !== 'ACTIVE') return alert;

                const asset = cryptoAssets.find(a => a.id.toLowerCase() === alert.assetId.toLowerCase() || a.symbol.toLowerCase() === alert.symbol.toLowerCase());
                if (!asset) return alert;

                const currentPrice = asset.price;
                let isBreached = false;

                if (alert.condition === 'RISE_ABOVE' && currentPrice >= alert.targetPrice) {
                    isBreached = true;
                } else if (alert.condition === 'FALL_BELOW' && currentPrice <= alert.targetPrice) {
                    isBreached = true;
                }

                if (isBreached && !alertedIdsRef.current.has(alert.id)) {
                    alertedIdsRef.current.add(alert.id);
                    hasChanges = true;

                    // Send Push Notification
                    addNotification(
                        'ALERT',
                        `🚨 Price Target Alert: ${alert.symbol}`,
                        `${alert.name} has crossed your ${alert.condition === 'RISE_ABOVE' ? 'resistance' : 'support'} target of $${alert.targetPrice.toLocaleString()}! Current Market Price: $${currentPrice.toLocaleString()}.`
                    );

                    return {
                        ...alert,
                        status: 'TRIGGERED' as const,
                        triggeredAt: new Date().toISOString(),
                        lastNotifiedPrice: currentPrice
                    };
                }

                return alert;
            });

            return hasChanges ? updated : prevAlerts;
        });
    }, [cryptoAssets, addNotification]);

    // Handle Create Alert Submit
    const handleSaveAlert = (e: React.FormEvent) => {
        e.preventDefault();
        const numericTarget = parseFloat(targetPriceInput);
        if (isNaN(numericTarget) || numericTarget <= 0) return;

        const asset = currentFormAsset;
        const newAlert: CryptoPriceAlert = {
            id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            assetId: asset.id,
            symbol: asset.symbol,
            name: asset.name,
            targetPrice: numericTarget,
            initialPrice: asset.price,
            condition: conditionInput,
            status: 'ACTIVE',
            note: alertNoteInput.trim() || undefined,
            createdAt: new Date().toISOString()
        };

        setAlerts(prev => [newAlert, ...prev]);
        setIsCreateModalOpen(false);

        addNotification(
            'ALERT',
            `Price Alert Set: ${asset.symbol}`,
            `We will notify you immediately when ${asset.name} ${conditionInput === 'RISE_ABOVE' ? 'surpasses' : 'falls below'} $${numericTarget.toLocaleString()}.`
        );
    };

    // Manual Simulate / Test Trigger
    const handleTestTrigger = (alert: CryptoPriceAlert) => {
        const simulatedBreachPrice = alert.condition === 'RISE_ABOVE' 
            ? alert.targetPrice * 1.01 
            : alert.targetPrice * 0.99;

        setAlerts(prev => prev.map(a => {
            if (a.id === alert.id) {
                return {
                    ...a,
                    status: 'TRIGGERED',
                    triggeredAt: new Date().toISOString(),
                    lastNotifiedPrice: simulatedBreachPrice
                };
            }
            return a;
        }));

        addNotification(
            'ALERT',
            `🚨 Simulated Alert: ${alert.symbol} Breached Target`,
            `TEST TRIGGER: ${alert.name} target threshold of $${alert.targetPrice.toLocaleString()} breached! Live test signal routed through push delivery.`
        );
    };

    // Toggle Pause/Resume
    const handleToggleStatus = (id: string) => {
        setAlerts(prev => prev.map(a => {
            if (a.id === id) {
                const nextStatus = a.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
                if (nextStatus === 'ACTIVE') {
                    alertedIdsRef.current.delete(id);
                }
                return { ...a, status: nextStatus };
            }
            return a;
        }));
    };

    // Delete Alert
    const handleDeleteAlert = (id: string) => {
        alertedIdsRef.current.delete(id);
        setAlerts(prev => prev.filter(a => a.id !== id));
    };

    // Filtered alerts
    const filteredAlerts = useMemo(() => {
        if (filterTab === 'ALL') return alerts;
        return alerts.filter(a => a.status === filterTab);
    }, [alerts, filterTab]);

    const activeCount = alerts.filter(a => a.status === 'ACTIVE').length;
    const triggeredCount = alerts.filter(a => a.status === 'TRIGGERED').length;

    return (
        <div className={`bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative overflow-hidden group ${className}`}>
            {/* Ambient Background Glow */}
            <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[110px] pointer-events-none"></div>

            {/* Header */}
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary/15 border border-primary/30 rounded-2xl text-primary">
                        <Bell className="w-6 h-6" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-[9px] font-black uppercase tracking-[0.25em] text-primary">Threshold Sentinel</span>
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                {activeCount} Active Sentinel{activeCount === 1 ? '' : 's'}
                            </span>
                        </div>
                        <h3 className="text-xl font-black text-white uppercase tracking-tight">Crypto Price Target Alerts</h3>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="flex p-1 bg-slate-900 rounded-xl border border-white/5">
                        <button
                            onClick={() => setFilterTab('ACTIVE')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                                filterTab === 'ACTIVE'
                                    ? 'bg-primary text-slate-950 font-bold shadow'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            Active ({activeCount})
                        </button>
                        <button
                            onClick={() => setFilterTab('TRIGGERED')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                                filterTab === 'TRIGGERED'
                                    ? 'bg-primary text-slate-950 font-bold shadow'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            Triggered ({triggeredCount})
                        </button>
                        <button
                            onClick={() => setFilterTab('ALL')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                                filterTab === 'ALL'
                                    ? 'bg-primary text-slate-950 font-bold shadow'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            All ({alerts.length})
                        </button>
                    </div>

                    <button
                        onClick={() => openCreateModal()}
                        className="px-4 py-2.5 bg-primary hover:bg-primary/90 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-primary/20 flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 shrink-0"
                    >
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>Add Alert</span>
                    </button>
                </div>
            </div>

            {/* Alerts List */}
            <div className="relative z-10">
                {filteredAlerts.length === 0 ? (
                    <div className="bg-slate-900/60 border border-white/5 rounded-2xl p-8 text-center">
                        <Bell className="w-8 h-8 text-slate-500 mx-auto mb-2 opacity-50" />
                        <h4 className="text-sm font-black text-white uppercase">No {filterTab.toLowerCase()} price alerts</h4>
                        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                            Set price targets on Bitcoin, Ethereum, Solana, and other digital assets to receive immediate automated push alerts when price levels are reached.
                        </p>
                        <button
                            onClick={() => openCreateModal()}
                            className="mt-4 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            Create First Price Alert
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredAlerts.map(alert => {
                            const asset = cryptoAssets.find(a => a.id === alert.assetId) || {
                                price: alert.initialPrice
                            };
                            const currentPrice = asset.price;
                            const isAbove = alert.condition === 'RISE_ABOVE';
                            const priceDiff = alert.targetPrice - currentPrice;
                            const percentDiff = currentPrice > 0 ? (priceDiff / currentPrice) * 100 : 0;
                            const isTriggered = alert.status === 'TRIGGERED';
                            const isPaused = alert.status === 'PAUSED';

                            return (
                                <div
                                    key={alert.id}
                                    className={`p-5 rounded-2xl border transition-all relative overflow-hidden flex flex-col justify-between ${
                                        isTriggered
                                            ? 'bg-rose-950/20 border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.1)]'
                                            : isPaused
                                            ? 'bg-slate-900/40 border-white/5 opacity-60'
                                            : 'bg-slate-900/80 border-white/10 hover:border-white/20'
                                    }`}
                                >
                                    <div>
                                        {/* Card Header */}
                                        <div className="flex items-start justify-between gap-3 mb-3">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center font-mono font-black text-xs text-primary border border-white/10">
                                                    {alert.symbol}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-1.5">
                                                        <h4 className="text-sm font-black text-white">{alert.name}</h4>
                                                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider flex items-center gap-1 ${
                                                            isAbove
                                                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                                                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                                        }`}>
                                                            {isAbove ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                                                            {isAbove ? 'Rise Above' : 'Fall Below'}
                                                        </span>
                                                    </div>
                                                    {alert.note && (
                                                        <p className="text-[10px] text-slate-400 font-medium truncate max-w-[200px]">
                                                            {alert.note}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Status Badge */}
                                            <div>
                                                {isTriggered ? (
                                                    <span className="px-2 py-0.5 rounded-md text-[8px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1 animate-pulse">
                                                        <AlertTriangle className="w-2.5 h-2.5" />
                                                        Breached
                                                    </span>
                                                ) : isPaused ? (
                                                    <span className="px-2 py-0.5 rounded-md text-[8px] font-black uppercase bg-slate-800 text-slate-400 border border-slate-700">
                                                        Paused
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded-md text-[8px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                                                        Monitoring
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Target Price Comparison */}
                                        <div className="grid grid-cols-2 gap-3 bg-slate-950/60 p-3 rounded-xl border border-white/5 mb-3">
                                            <div>
                                                <span className="text-[9px] font-mono text-slate-400 uppercase block">Target Price</span>
                                                <span className="text-base font-black font-mono text-amber-400">
                                                    ${alert.targetPrice.toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-[9px] font-mono text-slate-400 uppercase block">Current Price</span>
                                                <span className="text-base font-black font-mono text-white">
                                                    ${currentPrice.toLocaleString()}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Distance to Target Metric */}
                                        <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between">
                                            <span>Distance to Trigger:</span>
                                            <span className={`font-bold ${isAbove ? (percentDiff <= 0 ? 'text-emerald-400' : 'text-slate-300') : (percentDiff >= 0 ? 'text-rose-400' : 'text-slate-300')}`}>
                                                {percentDiff > 0 ? '+' : ''}{percentDiff.toFixed(2)}% ({formatCurrency(Math.abs(priceDiff))} away)
                                            </span>
                                        </div>
                                    </div>

                                    {/* Action Bar */}
                                    <div className="flex items-center justify-between pt-3 mt-3 border-t border-white/5">
                                        <button
                                            onClick={() => handleTestTrigger(alert)}
                                            title="Simulate price threshold breach to test instant push notification"
                                            className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                                        >
                                            <Zap className="w-3 h-3 text-amber-400" />
                                            <span>Test Trigger</span>
                                        </button>

                                        <div className="flex items-center gap-1.5">
                                            <button
                                                onClick={() => handleToggleStatus(alert.id)}
                                                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-all cursor-pointer"
                                                title={isPaused ? 'Resume Sentinel' : 'Pause Sentinel'}
                                            >
                                                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                                            </button>
                                            <button
                                                onClick={() => handleDeleteAlert(alert.id)}
                                                className="p-1.5 text-slate-400 hover:text-rose-400 bg-slate-800 hover:bg-rose-950/50 rounded-lg transition-all cursor-pointer"
                                                title="Delete alert"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create Price Target Alert Modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                    <div className="relative w-full max-w-lg bg-[#0c121e] border border-slate-700/80 rounded-3xl p-6 sm:p-8 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-primary/20 rounded-xl text-primary">
                                    <Bell className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white uppercase">Set Crypto Price Alert</h3>
                                    <p className="text-[10px] text-slate-400 font-mono">Instant push delivery when threshold is crossed</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsCreateModalOpen(false)}
                                className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-all cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveAlert} className="space-y-4">
                            {/* Asset Selection */}
                            <div>
                                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1.5">
                                    Select Digital Asset
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {cryptoAssets.slice(0, 6).map(asset => {
                                        const isSelected = selectedAssetId === asset.id;
                                        return (
                                            <button
                                                type="button"
                                                key={asset.id}
                                                onClick={() => {
                                                    setSelectedAssetId(asset.id);
                                                    setTargetPriceInput((asset.price * 1.05).toFixed(asset.price >= 100 ? 0 : 2));
                                                }}
                                                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-primary/20 border-primary text-white shadow-sm'
                                                        : 'bg-slate-900 border-white/5 text-slate-400 hover:text-white'
                                                }`}
                                            >
                                                <div className="text-xs font-black text-white">{asset.symbol}</div>
                                                <div className="text-[10px] font-mono text-slate-400">${asset.price.toLocaleString()}</div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Trigger Condition */}
                            <div>
                                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1.5">
                                    Alert Condition
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setConditionInput('RISE_ABOVE')}
                                        className={`py-2.5 px-3 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                                            conditionInput === 'RISE_ABOVE'
                                                ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 font-bold'
                                                : 'bg-slate-900 border-white/5 text-slate-400'
                                        }`}
                                    >
                                        <TrendingUp className="w-4 h-4 text-emerald-400" />
                                        <span>Rises Above (Resistance)</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConditionInput('FALL_BELOW')}
                                        className={`py-2.5 px-3 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                                            conditionInput === 'FALL_BELOW'
                                                ? 'bg-rose-500/20 border-rose-500/60 text-rose-300 font-bold'
                                                : 'bg-slate-900 border-white/5 text-slate-400'
                                        }`}
                                    >
                                        <TrendingDown className="w-4 h-4 text-rose-400" />
                                        <span>Drops Below (Support)</span>
                                    </button>
                                </div>
                            </div>

                            {/* Target Price Numeric Input */}
                            <div>
                                <div className="flex justify-between items-center mb-1.5">
                                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                        Target Threshold Price (USD)
                                    </label>
                                    <span className="text-[10px] font-mono text-slate-400">
                                        Current: <strong className="text-white">${currentFormAsset.price.toLocaleString()}</strong>
                                    </span>
                                </div>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center font-mono text-slate-400">$</span>
                                    <input
                                        type="number"
                                        step="any"
                                        required
                                        value={targetPriceInput}
                                        onChange={(e) => setTargetPriceInput(e.target.value)}
                                        className="w-full pl-8 pr-4 py-2.5 bg-slate-900 border border-white/10 rounded-xl font-mono text-sm font-bold text-white focus:outline-none focus:border-primary"
                                        placeholder="e.g. 98000"
                                    />
                                </div>

                                {/* Quick Offset Buttons */}
                                <div className="flex items-center gap-1.5 mt-2">
                                    <span className="text-[9px] font-mono uppercase text-slate-500">Quick:</span>
                                    {[-10, -5, 5, 10, 20].map(pct => (
                                        <button
                                            type="button"
                                            key={pct}
                                            onClick={() => {
                                                const newPrice = currentFormAsset.price * (1 + pct / 100);
                                                setTargetPriceInput(newPrice.toFixed(newPrice >= 100 ? 0 : 2));
                                                setConditionInput(pct > 0 ? 'RISE_ABOVE' : 'FALL_BELOW');
                                            }}
                                            className="px-2 py-0.5 rounded text-[9px] font-mono bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/5 cursor-pointer"
                                        >
                                            {pct > 0 ? `+${pct}%` : `${pct}%`}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Note / Tag */}
                            <div>
                                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1.5">
                                    Alert Note / Strategy Label (Optional)
                                </label>
                                <input
                                    type="text"
                                    maxLength={40}
                                    value={alertNoteInput}
                                    onChange={(e) => setAlertNoteInput(e.target.value)}
                                    placeholder="e.g. Take profit target 1 / DCA accumulation"
                                    className="w-full px-4 py-2 bg-slate-900 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-primary"
                                />
                            </div>

                            {/* Modal Actions */}
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(false)}
                                    className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer active:scale-95"
                                >
                                    Activate Sentinel Alert
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
