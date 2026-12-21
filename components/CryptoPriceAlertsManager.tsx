import React, { useState } from 'react';
import { 
    Bell, 
    BellRing, 
    TrendingUp, 
    TrendingDown, 
    Volume2, 
    VolumeX, 
    Trash2, 
    Plus, 
    Check, 
    X, 
    AlertCircle, 
    Clock, 
    CheckCircle2, 
    Play, 
    Sliders,
    ArrowUpRight,
    RefreshCw
} from 'lucide-react';
import { RealisticCryptoCoin } from './RealisticCryptoCoin';
import { NotificationType } from '../types';

export interface CryptoPriceAlert {
    id: string;
    pair: string;          // e.g. 'BTC/USD'
    symbol: string;        // e.g. 'BTC'
    targetPrice: number;   // Target USD price
    condition: 'ABOVE' | 'BELOW'; // 'ABOVE' = rises above (>=), 'BELOW' = falls below (<=)
    createdAt: string;
    triggered: boolean;
    triggeredAt?: string;
    triggeredPrice?: number;
    note?: string;
    soundEnabled: boolean;
    active: boolean;
}

// Synthesize pleasant audio chime for alert using Web Audio API
export const playAlertChime = () => {
    try {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        const ctx = new AudioContextClass();
        
        // Two-tone bell harmonic
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(880, ctx.currentTime); // A5
        osc1.frequency.exponentialRampToValueAtTime(1318.5, ctx.currentTime + 0.12); // E6

        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(1760, ctx.currentTime); // A6
        osc2.frequency.exponentialRampToValueAtTime(2093, ctx.currentTime + 0.15); // C7

        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);

        osc1.start();
        osc2.start();
        osc1.stop(ctx.currentTime + 0.6);
        osc2.stop(ctx.currentTime + 0.6);
    } catch {
        // AudioContext blocked or not supported
    }
};

interface SetPriceAlertModalProps {
    isOpen: boolean;
    onClose: () => void;
    selectedSymbol: string;
    currentPrice: number;
    availableCoins: { [symbol: string]: { price: number; change24h: number } };
    onSaveAlert: (alert: Omit<CryptoPriceAlert, 'id' | 'createdAt' | 'triggered'>) => void;
    onTestNotification: (pair: string, price: number) => void;
}

export const SetPriceAlertModal: React.FC<SetPriceAlertModalProps> = ({
    isOpen,
    onClose,
    selectedSymbol,
    currentPrice,
    availableCoins,
    onSaveAlert,
    onTestNotification
}) => {
    const [symbol, setSymbol] = useState<string>(selectedSymbol || 'BTC');
    const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
    
    // Compute current live price for chosen symbol
    const activeCurrentPrice = availableCoins[symbol]?.price || currentPrice || 1000;
    
    // Default target: +2% for ABOVE, -2% for BELOW
    const [targetPriceStr, setTargetPriceStr] = useState<string>(() => {
        const initial = activeCurrentPrice * (1.02);
        return symbol === 'USDT' ? initial.toFixed(4) : initial.toFixed(2);
    });

    const [note, setNote] = useState<string>('Take Profit Target');
    const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

    if (!isOpen) return null;

    const targetNum = parseFloat(targetPriceStr) || activeCurrentPrice;
    const diffUsd = targetNum - activeCurrentPrice;
    const diffPct = activeCurrentPrice > 0 ? (diffUsd / activeCurrentPrice) * 100 : 0;

    const applyOffset = (pct: number) => {
        const newTarget = activeCurrentPrice * (1 + pct / 100);
        setTargetPriceStr(symbol === 'USDT' ? newTarget.toFixed(4) : newTarget.toFixed(2));
        if (pct >= 0) {
            setCondition('ABOVE');
        } else {
            setCondition('BELOW');
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (targetNum <= 0) return;

        onSaveAlert({
            pair: `${symbol}/USD`,
            symbol: symbol,
            targetPrice: targetNum,
            condition: condition,
            note: note.trim() || undefined,
            soundEnabled: soundEnabled,
            active: true
        });

        onClose();
    };

    return (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
            <div className="bg-[#0b1220] border border-amber-400/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-[0_0_50px_rgba(251,191,36,0.2)] space-y-6 relative overflow-hidden">
                
                {/* Decorative glow */}
                <div className="absolute top-0 right-0 w-48 h-48 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-white/10 relative z-10">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-amber-400/15 text-amber-400 rounded-2xl border border-amber-400/30 shadow-[0_0_15px_rgba(251,191,36,0.3)]">
                            <BellRing className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded text-[9px] font-mono font-black uppercase bg-amber-400/20 text-amber-300 border border-amber-400/30">
                                    High-Frequency Radar
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">
                                    Sub-millisecond Check
                                </span>
                            </div>
                            <h3 className="text-xl font-black uppercase text-white tracking-tight mt-0.5">
                                Set Custom Price Alert
                            </h3>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl bg-slate-900 text-slate-400 hover:text-white border border-white/10 transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
                    {/* 1. Currency Pair Selector */}
                    <div>
                        <label className="text-xs font-mono uppercase font-bold text-slate-300 block mb-2">
                            Select Currency Pair
                        </label>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                            {Object.keys(availableCoins).map(sym => {
                                const isSelected = symbol === sym;
                                return (
                                    <button
                                        key={sym}
                                        type="button"
                                        onClick={() => {
                                            setSymbol(sym);
                                            const newPrice = availableCoins[sym]?.price || 1000;
                                            const updated = newPrice * (condition === 'ABOVE' ? 1.02 : 0.98);
                                            setTargetPriceStr(sym === 'USDT' ? updated.toFixed(4) : updated.toFixed(2));
                                        }}
                                        className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center gap-1 cursor-pointer ${
                                            isSelected
                                                ? 'bg-amber-400/15 border-amber-400 text-white ring-1 ring-amber-400'
                                                : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
                                        }`}
                                    >
                                        <RealisticCryptoCoin symbol={sym} size="sm" />
                                        <span className="text-xs font-mono font-black">{sym}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Current Market Price Banner */}
                    <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-white/10 flex justify-between items-center">
                        <div className="flex items-center gap-2.5">
                            <RealisticCryptoCoin symbol={symbol} size="sm" />
                            <div>
                                <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">Current Spot Price</span>
                                <span className="text-lg font-black font-mono text-white">
                                    ${activeCurrentPrice.toLocaleString(undefined, { minimumFractionDigits: symbol === 'USDT' ? 4 : 2 })}
                                </span>
                            </div>
                        </div>
                        <div className="text-right font-mono">
                            <span className="text-[10px] text-slate-400 uppercase block font-bold">24h Change</span>
                            <span className={`text-xs font-bold ${
                                (availableCoins[symbol]?.change24h || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}>
                                {(availableCoins[symbol]?.change24h || 0) >= 0 ? '+' : ''}
                                {availableCoins[symbol]?.change24h || 0}%
                            </span>
                        </div>
                    </div>

                    {/* 2. Trigger Condition Toggle */}
                    <div>
                        <label className="text-xs font-mono uppercase font-bold text-slate-300 block mb-2">
                            Trigger Condition
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setCondition('ABOVE')}
                                className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                                    condition === 'ABOVE'
                                        ? 'bg-emerald-500/15 border-emerald-400 text-white ring-1 ring-emerald-400'
                                        : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                                }`}
                            >
                                <div className={`p-2 rounded-xl ${condition === 'ABOVE' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-emerald-400'}`}>
                                    <TrendingUp className="w-4 h-4 stroke-[2.5]" />
                                </div>
                                <div>
                                    <div className="text-xs font-black uppercase text-white">Price Rises Above</div>
                                    <div className="text-[10px] font-mono text-slate-400">Target ≥ Current</div>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setCondition('BELOW')}
                                className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                                    condition === 'BELOW'
                                        ? 'bg-rose-500/15 border-rose-400 text-white ring-1 ring-rose-400'
                                        : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                                }`}
                            >
                                <div className={`p-2 rounded-xl ${condition === 'BELOW' ? 'bg-rose-500 text-white' : 'bg-slate-800 text-rose-400'}`}>
                                    <TrendingDown className="w-4 h-4 stroke-[2.5]" />
                                </div>
                                <div>
                                    <div className="text-xs font-black uppercase text-white">Price Falls Below</div>
                                    <div className="text-[10px] font-mono text-slate-400">Target ≤ Current</div>
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* 3. Target Price Input & Quick Offset Shortcuts */}
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-xs font-mono uppercase font-bold text-slate-300">
                                Target Alert Price (USD)
                            </label>
                            <span className={`text-[11px] font-mono font-bold ${
                                diffPct > 0 ? 'text-emerald-400' : diffPct < 0 ? 'text-rose-400' : 'text-slate-400'
                            }`}>
                                {diffPct >= 0 ? `+${diffPct.toFixed(2)}%` : `${diffPct.toFixed(2)}%`} ({diffUsd >= 0 ? `+$${diffUsd.toFixed(2)}` : `-$${Math.abs(diffUsd).toFixed(2)}`})
                            </span>
                        </div>

                        <div className="relative">
                            <span className="absolute left-4 top-3.5 text-base font-mono font-bold text-slate-400">$</span>
                            <input
                                type="number"
                                step="any"
                                value={targetPriceStr}
                                onChange={e => setTargetPriceStr(e.target.value)}
                                placeholder="0.00"
                                required
                                className="w-full bg-slate-900 border border-white/15 focus:border-amber-400 rounded-2xl pl-8 pr-16 py-3.5 text-base font-mono font-black text-white focus:outline-none transition-colors"
                            />
                            <span className="absolute right-4 top-3.5 text-xs font-mono font-bold text-slate-400">USD</span>
                        </div>

                        {/* Quick Offset Percentage Buttons */}
                        <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto pb-1">
                            <span className="text-[10px] font-mono text-slate-400 uppercase mr-1 shrink-0">Presets:</span>
                            {[-10, -5, -2, -1, 1, 2, 5, 10].map(pct => (
                                <button
                                    key={pct}
                                    type="button"
                                    onClick={() => applyOffset(pct)}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-all shrink-0 cursor-pointer ${
                                        pct > 0 
                                            ? 'bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 border border-emerald-500/20' 
                                            : 'bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 border border-rose-500/20'
                                    }`}
                                >
                                    {pct > 0 ? `+${pct}%` : `${pct}%`}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 4. Alert Note & Sound Toggle */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                            <label className="text-[11px] font-mono uppercase font-bold text-slate-300 block mb-1">
                                Strategy Note (Optional)
                            </label>
                            <input
                                type="text"
                                value={note}
                                onChange={e => setNote(e.target.value)}
                                placeholder="e.g. Resistance Breakout / Dip Buy"
                                maxLength={40}
                                className="w-full bg-slate-900 border border-white/15 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="text-[11px] font-mono uppercase font-bold text-slate-300 block mb-1">
                                Audio Chime
                            </label>
                            <button
                                type="button"
                                onClick={() => {
                                    setSoundEnabled(!soundEnabled);
                                    if (!soundEnabled) playAlertChime();
                                }}
                                className={`w-full py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-mono font-bold transition-all cursor-pointer ${
                                    soundEnabled
                                        ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                                        : 'bg-slate-900 border-white/10 text-slate-500'
                                }`}
                            >
                                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                                <span>{soundEnabled ? 'Enabled' : 'Muted'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-center gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                playAlertChime();
                                onTestNotification(`${symbol}/USD`, targetNum);
                            }}
                            className="w-full sm:w-auto px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-400/30 text-xs font-mono font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                            <Play className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>Test Alert Audio & Toast</span>
                        </button>

                        <div className="flex-1 flex gap-2 w-full">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-black uppercase tracking-wider border border-white/10 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="flex-1 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-400/25 transition-all transform hover:scale-[1.02] active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                            >
                                <Check className="w-4 h-4 stroke-[3]" />
                                <span>Arm Price Alert</span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

interface PriceAlertsViewProps {
    alerts: CryptoPriceAlert[];
    availableCoins: { [symbol: string]: { price: number; change24h: number } };
    onOpenCreateModal: () => void;
    onToggleActive: (id: string) => void;
    onDeleteAlert: (id: string) => void;
    onRearmAlert: (id: string) => void;
    onTestNotification: (pair: string, price: number) => void;
}

export const PriceAlertsView: React.FC<PriceAlertsViewProps> = ({
    alerts,
    availableCoins,
    onOpenCreateModal,
    onToggleActive,
    onDeleteAlert,
    onRearmAlert,
    onTestNotification
}) => {
    const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'TRIGGERED'>('ALL');

    const activeCount = alerts.filter(a => a.active && !a.triggered).length;
    const triggeredCount = alerts.filter(a => a.triggered).length;

    const filteredAlerts = alerts.filter(a => {
        if (filter === 'ACTIVE') return a.active && !a.triggered;
        if (filter === 'TRIGGERED') return a.triggered;
        return true;
    });

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header & Metric Tiles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-3xl bg-slate-950/80 border border-white/10 flex items-center justify-between shadow-lg">
                    <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">Active Armed Alerts</span>
                        <div className="text-3xl font-black font-mono text-amber-400 mt-1 flex items-baseline gap-2">
                            <span>{activeCount}</span>
                            <span className="text-xs text-slate-400 font-normal">monitoring</span>
                        </div>
                    </div>
                    <div className="p-3 bg-amber-400/10 text-amber-400 rounded-2xl border border-amber-400/20">
                        <BellRing className="w-6 h-6 animate-pulse" />
                    </div>
                </div>

                <div className="p-5 rounded-3xl bg-slate-950/80 border border-white/10 flex items-center justify-between shadow-lg">
                    <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">Triggered Hits</span>
                        <div className="text-3xl font-black font-mono text-emerald-400 mt-1 flex items-baseline gap-2">
                            <span>{triggeredCount}</span>
                            <span className="text-xs text-slate-400 font-normal">executed</span>
                        </div>
                    </div>
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20">
                        <CheckCircle2 className="w-6 h-6" />
                    </div>
                </div>

                <div className="p-5 rounded-3xl bg-slate-950/80 border border-white/10 flex items-center justify-between shadow-lg">
                    <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">Engine Latency</span>
                        <div className="text-3xl font-black font-mono text-primary mt-1 flex items-baseline gap-2">
                            <span>&lt;1 ms</span>
                            <span className="text-xs text-slate-400 font-normal">real-time</span>
                        </div>
                    </div>
                    <div className="p-3 bg-primary/10 text-primary rounded-2xl border border-primary/20">
                        <Clock className="w-6 h-6" />
                    </div>
                </div>
            </div>

            {/* Action Bar & Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950/60 border border-white/10">
                <div className="flex items-center gap-2">
                    {(['ALL', 'ACTIVE', 'TRIGGERED'] as const).map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase transition-all cursor-pointer ${
                                filter === f
                                    ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                                    : 'text-slate-400 hover:text-white bg-slate-900/60 border border-white/5'
                            }`}
                        >
                            {f} ({f === 'ALL' ? alerts.length : f === 'ACTIVE' ? activeCount : triggeredCount})
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => {
                            playAlertChime();
                            onTestNotification('BTC/USD', (availableCoins['BTC']?.price || 91400) * 1.02);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-400/30 text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                        <Play className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>Test Alert Sound & Toast</span>
                    </button>

                    <button
                        onClick={onOpenCreateModal}
                        className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-400/25 flex items-center gap-2 cursor-pointer"
                    >
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>Set Price Alert</span>
                    </button>
                </div>
            </div>

            {/* Alerts List */}
            {filteredAlerts.length === 0 ? (
                <div className="p-12 text-center rounded-3xl bg-slate-950/40 border border-white/10 space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-amber-400/10 text-amber-400 flex items-center justify-center mx-auto border border-amber-400/20">
                        <Bell className="w-8 h-8" />
                    </div>
                    <div className="max-w-md mx-auto">
                        <h4 className="text-base font-black uppercase text-white">No Price Alerts in this View</h4>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            Configure real-time target price alerts for Bitcoin, Ethereum, Solana, and other assets. You will receive an immediate notification when targets are achieved.
                        </p>
                    </div>
                    <button
                        onClick={onOpenCreateModal}
                        className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-amber-400/20 inline-flex items-center gap-2 cursor-pointer"
                    >
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>Create Your First Price Alert</span>
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredAlerts.map(alert => {
                        const currentVal = availableCoins[alert.symbol]?.price || 1;
                        const diffUsd = alert.targetPrice - currentVal;
                        const diffPct = currentVal > 0 ? (diffUsd / currentVal) * 100 : 0;
                        const isTriggered = alert.triggered;

                        return (
                            <div
                                key={alert.id}
                                className={`p-5 rounded-3xl border transition-all duration-200 relative overflow-hidden flex flex-col justify-between ${
                                    isTriggered
                                        ? 'bg-slate-950/90 border-emerald-500/40 shadow-[0_0_25px_rgba(16,185,129,0.15)]'
                                        : alert.active
                                            ? 'bg-slate-950/90 border-white/10 hover:border-amber-400/40'
                                            : 'bg-slate-950/50 border-white/5 opacity-60'
                                }`}
                            >
                                <div>
                                    {/* Top row: Coin, Pair, Condition & Actions */}
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <RealisticCryptoCoin symbol={alert.symbol} size="md" />
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h4 className="text-base font-black text-white font-mono">
                                                        {alert.pair}
                                                    </h4>
                                                    <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-black uppercase flex items-center gap-1 ${
                                                        alert.condition === 'ABOVE'
                                                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                                    }`}>
                                                        {alert.condition === 'ABOVE' ? (
                                                            <>
                                                                <TrendingUp className="w-3 h-3" />
                                                                <span>≥ Rises To</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <TrendingDown className="w-3 h-3" />
                                                                <span>≤ Drops To</span>
                                                            </>
                                                        )}
                                                    </span>
                                                </div>
                                                {alert.note && (
                                                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                                                        "{alert.note}"
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Status Badge */}
                                        <div>
                                            {isTriggered ? (
                                                <span className="px-2.5 py-1 rounded-xl text-[10px] font-mono font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 shadow-[0_0_10px_rgba(16,185,129,0.3)]">
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    Target Hit
                                                </span>
                                            ) : alert.active ? (
                                                <span className="px-2.5 py-1 rounded-xl text-[10px] font-mono font-black uppercase bg-amber-400/15 text-amber-300 border border-amber-400/30 flex items-center gap-1.5">
                                                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                                                    Armed
                                                </span>
                                            ) : (
                                                <span className="px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold uppercase bg-slate-800 text-slate-400 border border-white/5">
                                                    Paused
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Price Comparison Grid */}
                                    <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-white/5 font-mono text-xs mb-4">
                                        <div>
                                            <span className="text-[10px] text-slate-400 block uppercase font-bold">Target Price</span>
                                            <strong className="text-white text-base">
                                                ${alert.targetPrice.toLocaleString(undefined, { minimumFractionDigits: alert.symbol === 'USDT' ? 4 : 2 })}
                                            </strong>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[10px] text-slate-400 block uppercase font-bold">Current Spot</span>
                                            <strong className="text-primary text-base">
                                                ${currentVal.toLocaleString(undefined, { minimumFractionDigits: alert.symbol === 'USDT' ? 4 : 2 })}
                                            </strong>
                                        </div>
                                        <div className="col-span-2 pt-2 border-t border-white/5 flex justify-between items-center text-[11px]">
                                            <span className="text-slate-400">Target Distance:</span>
                                            <span className={`font-bold ${
                                                isTriggered ? 'text-emerald-400' : Math.abs(diffPct) < 2 ? 'text-amber-300' : 'text-slate-300'
                                            }`}>
                                                {isTriggered 
                                                    ? `Filled at $${(alert.triggeredPrice || alert.targetPrice).toLocaleString()}` 
                                                    : `${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(2)}% away ($${Math.abs(diffUsd).toLocaleString(undefined, { minimumFractionDigits: 2 })})`
                                                }
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Bottom Controls */}
                                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs font-mono">
                                    <div className="flex items-center gap-2 text-slate-500 text-[10px]">
                                        <Clock className="w-3 h-3" />
                                        <span>
                                            {isTriggered && alert.triggeredAt 
                                                ? `Hit ${new Date(alert.triggeredAt).toLocaleTimeString()}`
                                                : `Set ${new Date(alert.createdAt).toLocaleDateString()}`
                                            }
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        {isTriggered ? (
                                            <button
                                                type="button"
                                                onClick={() => onRearmAlert(alert.id)}
                                                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/15 text-emerald-300 hover:text-slate-950 text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer border border-emerald-500/30"
                                                title="Re-arm alert"
                                            >
                                                <RefreshCw className="w-3 h-3" />
                                                <span>Re-arm</span>
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => onToggleActive(alert.id)}
                                                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                                                    alert.active
                                                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                                        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                                }`}
                                            >
                                                {alert.active ? 'Pause' : 'Resume'}
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => onDeleteAlert(alert.id)}
                                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                                            title="Delete Alert"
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
    );
};
