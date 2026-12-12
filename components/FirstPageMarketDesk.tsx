import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
    Activity, 
    ArrowUpRight, 
    ArrowDownRight, 
    Clock, 
    Globe, 
    Maximize2, 
    X, 
    TrendingUp, 
    TrendingDown,
    Zap, 
    Layers, 
    BarChart3, 
    ChevronRight,
    Play,
    Pause,
    RefreshCw,
    ShieldCheck,
    Lock
} from 'lucide-react';
import { Market3DIcon } from './Market3DIcon';
import { useTheme } from '../contexts/ThemeContext';

export type MarketCategory = 'ALL' | 'FX' | 'INDICES' | 'COMMODITIES' | 'CRYPTO';

export interface MarketInstrument {
    id: string;
    symbol: string;
    name: string;
    category: MarketCategory;
    price: number;
    decimals: number;
    bidSpread: number;
    change24h: number;
    changeNominal: number;
    high24h: number;
    low24h: number;
    volume24h: string;
    sparkline: number[];
    lastTickDir?: 'up' | 'down' | null;
    lastTickTime?: number;
    exchange: string;
    session: string;
}

const INITIAL_INSTRUMENTS: MarketInstrument[] = [
    {
        id: 'nasdaq',
        symbol: 'NASDAQ',
        name: 'Nasdaq 100 Index',
        category: 'INDICES',
        price: 16428.82,
        decimals: 2,
        bidSpread: 0.75,
        change24h: 0.82,
        changeNominal: 133.50,
        high24h: 16510.40,
        low24h: 16380.15,
        volume24h: '$48.2B',
        sparkline: [16380, 16395, 16410, 16390, 16405, 16420, 16415, 16435, 16422, 16438, 16428.82],
        exchange: 'NASDAQ / CME',
        session: 'REGULAR HOURS'
    },
    {
        id: 'sp500',
        symbol: 'S&P 500',
        name: 'Standard & Poor 500',
        category: 'INDICES',
        price: 5487.03,
        decimals: 2,
        bidSpread: 0.25,
        change24h: 0.39,
        changeNominal: 21.40,
        high24h: 5496.20,
        low24h: 5468.10,
        volume24h: '$39.4B',
        sparkline: [5470, 5472, 5479, 5475, 5481, 5485, 5480, 5488, 5484, 5487.03],
        exchange: 'CBOE / NYSE',
        session: 'REGULAR HOURS'
    },
    {
        id: 'eurusd',
        symbol: 'EUR/USD',
        name: 'Euro / US Dollar Spot',
        category: 'FX',
        price: 1.08425,
        decimals: 5,
        bidSpread: 0.00008,
        change24h: -0.12,
        changeNominal: -0.0013,
        high24h: 1.08720,
        low24h: 1.08290,
        volume24h: '$112.5B',
        sparkline: [1.0865, 1.0858, 1.0852, 1.0849, 1.0845, 1.0840, 1.0844, 1.0841, 1.08425],
        exchange: 'EBS / Reuters Dealing',
        session: 'GLOBAL 24/5'
    },
    {
        id: 'gbpusd',
        symbol: 'GBP/USD',
        name: 'British Pound / US Dollar',
        category: 'FX',
        price: 1.26350,
        decimals: 5,
        bidSpread: 0.00010,
        change24h: 0.05,
        changeNominal: 0.0006,
        high24h: 1.26620,
        low24h: 1.26110,
        volume24h: '$78.1B',
        sparkline: [1.2620, 1.2625, 1.2631, 1.2628, 1.2634, 1.2630, 1.2637, 1.26350],
        exchange: 'LSE / Currenex',
        session: 'GLOBAL 24/5'
    },
    {
        id: 'btc',
        symbol: 'BTC/USD',
        name: 'Bitcoin Institutional Spot',
        category: 'CRYPTO',
        price: 68420.00,
        decimals: 2,
        bidSpread: 1.50,
        change24h: 1.24,
        changeNominal: 840.00,
        high24h: 69150.00,
        low24h: 67290.00,
        volume24h: '$28.6B',
        sparkline: [67400, 67650, 67900, 67800, 68150, 68300, 68220, 68480, 68420],
        exchange: 'CME / FPB Dark Pool',
        session: '24/7 CONTINUOUS'
    },
    {
        id: 'eth',
        symbol: 'ETH/USD',
        name: 'Ethereum Institutional Spot',
        category: 'CRYPTO',
        price: 3540.80,
        decimals: 2,
        bidSpread: 0.40,
        change24h: 2.15,
        changeNominal: 74.50,
        high24h: 3585.00,
        low24h: 3460.00,
        volume24h: '$16.2B',
        sparkline: [3480, 3500, 3515, 3505, 3530, 3545, 3535, 3540.80],
        exchange: 'CME / FPB Dark Pool',
        session: '24/7 CONTINUOUS'
    },
    {
        id: 'gold',
        symbol: 'Gold (XAU)',
        name: 'Fine Gold Bullion 999.9',
        category: 'COMMODITIES',
        price: 2345.50,
        decimals: 2,
        bidSpread: 0.35,
        change24h: 0.45,
        changeNominal: 10.50,
        high24h: 2358.10,
        low24h: 2332.40,
        volume24h: '$34.1B',
        sparkline: [2335, 2338, 2342, 2340, 2344, 2348, 2343, 2345.50],
        exchange: 'LBMA / COMEX',
        session: 'LONDON FIXING'
    },
    {
        id: 'oil',
        symbol: 'Crude Oil',
        name: 'Brent Crude Oil Barrel',
        category: 'COMMODITIES',
        price: 74.20,
        decimals: 2,
        bidSpread: 0.04,
        change24h: 1.20,
        changeNominal: 0.88,
        high24h: 75.10,
        low24h: 73.40,
        volume24h: '$22.8B',
        sparkline: [73.5, 73.7, 74.0, 73.8, 74.3, 74.1, 74.20],
        exchange: 'ICE / NYMEX',
        session: 'REGULAR TRADING'
    },
    {
        id: 'usdchf',
        symbol: 'USD/CHF',
        name: 'US Dollar / Swiss Franc',
        category: 'FX',
        price: 0.88420,
        decimals: 5,
        bidSpread: 0.00009,
        change24h: -0.22,
        changeNominal: -0.0019,
        high24h: 0.88750,
        low24h: 0.88210,
        volume24h: '$41.2B',
        sparkline: [0.8860, 0.8855, 0.8848, 0.8850, 0.8842, 0.88420],
        exchange: 'SIX Swiss Exchange',
        session: 'ZURICH SPRINT'
    }
];

// Helper: Format price nicely according to asset decimals
export const formatMarketPrice = (price: number, decimals: number): string => {
    return price.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });
};

// Mini Sparkline SVG Renderer
export const MicroSparkline: React.FC<{ points: number[]; isUp: boolean; width?: number; height?: number }> = ({
    points,
    isUp,
    width = 46,
    height = 18
}) => {
    if (!points || points.length < 2) return null;
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    const padding = 2;
    const usableH = height - padding * 2;

    const coords = points.map((val, idx) => {
        const x = (idx / (points.length - 1)) * width;
        const y = height - padding - ((val - min) / range) * usableH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const pathD = `M ${coords.join(' L ')}`;
    const strokeColor = isUp ? '#34d399' : '#f87171';
    const fillGradientId = isUp ? 'sparkUpGrad' : 'sparkDownGrad';

    return (
        <svg width={width} height={height} className="overflow-visible shrink-0 opacity-85">
            <defs>
                <linearGradient id="sparkUpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="sparkDownGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f87171" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#f87171" stopOpacity="0.0" />
                </linearGradient>
            </defs>
            <path
                d={`${pathD} L ${width},${height} L 0,${height} Z`}
                fill={`url(#${fillGradientId})`}
            />
            <path
                d={pathD}
                fill="none"
                stroke={strokeColor}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
};

interface FirstPageMarketDeskProps {
    onOpenTerminal: (instrument?: MarketInstrument) => void;
    onNavigateWealthDesk: () => void;
}

export const FirstPageMarketDesk: React.FC<FirstPageMarketDeskProps> = ({
    onOpenTerminal,
    onNavigateWealthDesk
}) => {
    const { isDark } = useTheme();
    const [instruments, setInstruments] = useState<MarketInstrument[]>(INITIAL_INSTRUMENTS);
    const [isStreaming, setIsStreaming] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [selectedInstrument, setSelectedInstrument] = useState<MarketInstrument | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<MarketCategory>('ALL');

    // Real-time world clock update
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // High-frequency realistic market tick simulation
    useEffect(() => {
        if (!isStreaming) return;

        const interval = setInterval(() => {
            setInstruments(prev => {
                // Select 1 or 2 instruments to tick
                const targetIdx = Math.floor(Math.random() * prev.length);
                return prev.map((inst, idx) => {
                    if (idx !== targetIdx) return inst;

                    const isUp = Math.random() > 0.47;
                    const magnitude = (Math.random() * 0.0018 + 0.0003) * (isUp ? 1 : -1);
                    const newPrice = Math.max(0.0001, inst.price * (1 + magnitude));
                    const newNominal = inst.changeNominal + (newPrice - inst.price);
                    const newPct = (newNominal / (newPrice - newNominal)) * 100;
                    
                    const newSparkline = [...inst.sparkline.slice(1), newPrice];

                    return {
                        ...inst,
                        price: newPrice,
                        change24h: Number(newPct.toFixed(2)),
                        changeNominal: Number(newNominal.toFixed(inst.decimals)),
                        high24h: Math.max(inst.high24h, newPrice),
                        low24h: Math.min(inst.low24h, newPrice),
                        sparkline: newSparkline,
                        lastTickDir: isUp ? 'up' : 'down',
                        lastTickTime: Date.now()
                    };
                });
            });
        }, 1800);

        return () => clearInterval(interval);
    }, [isStreaming]);

    // Financial center session times (UTC, London, New York, Tokyo)
    const worldClocks = useMemo(() => {
        const utcHour = currentTime.getUTCHours();
        const nyHour = (utcHour - 4 + 24) % 24;
        const ldnHour = (utcHour + 1) % 24;
        const tyoHour = (utcHour + 9) % 24;
        const zrhHour = (utcHour + 2) % 24;

        return [
            {
                city: 'LONDON',
                exchange: 'LSE',
                time: currentTime.toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                isOpen: ldnHour >= 8 && ldnHour < 16,
                label: ldnHour >= 8 && ldnHour < 16 ? 'OPEN' : 'CLOSED'
            },
            {
                city: 'NEW YORK',
                exchange: 'NYSE',
                time: currentTime.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                isOpen: nyHour >= 9 && nyHour < 16,
                label: nyHour >= 9 && nyHour < 16 ? 'OPEN' : 'AFTER-HOURS'
            },
            {
                city: 'ZURICH',
                exchange: 'SIX',
                time: currentTime.toLocaleTimeString('de-CH', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                isOpen: zrhHour >= 9 && zrhHour < 17,
                label: zrhHour >= 9 && zrhHour < 17 ? 'OPEN' : 'CLOSED'
            },
            {
                city: 'TOKYO',
                exchange: 'TSE',
                time: currentTime.toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                isOpen: tyoHour >= 9 && tyoHour < 15,
                label: tyoHour >= 9 && tyoHour < 15 ? 'OPEN' : 'CLOSED'
            }
        ];
    }, [currentTime]);

    const filteredInstruments = useMemo(() => {
        if (activeTab === 'ALL') return instruments;
        return instruments.filter(i => i.category === activeTab);
    }, [instruments, activeTab]);

    const handleSelectInstrument = (inst: MarketInstrument) => {
        setSelectedInstrument(inst);
        setIsModalOpen(true);
    };

    return (
        <>
            {/* ============================================================ */}
            {/* FOOTER TICKER BAR: INSTITUTIONAL REAL-TIME MULTI-ASSET       */}
            {/* ============================================================ */}
            <footer
                data-native-theme="true"
                className={`relative z-20 w-full py-2.5 px-4 sm:px-6 backdrop-blur-xl overflow-hidden select-none border-t transition-colors duration-300 ${
                    isDark
                        ? 'bg-[#07090e]/95 border-white/15 text-white shadow-2xl'
                        : 'bg-white/95 border-slate-200 text-slate-950 shadow-sm'
                }`}
            >
                <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 sm:gap-6">
                    
                    {/* Left: Live Market Pulse & Institutional Status */}
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className={`flex items-center gap-2.5 shrink-0 cursor-pointer group pr-3 border-r text-left ${
                            isDark ? 'border-white/15' : 'border-slate-200'
                        }`}
                        title="Click to launch Institutional Market Desk"
                    >
                        <div className={`relative flex items-center justify-center w-5 h-5 rounded-full border ${
                            isDark ? 'bg-emerald-500/20 border-emerald-500/40' : 'bg-emerald-50 border-emerald-300'
                        }`}>
                            <span className={`w-2 h-2 rounded-full animate-pulse ${
                                isDark ? 'bg-emerald-400' : 'bg-emerald-600'
                            }`} />
                            <span className="absolute w-full h-full rounded-full bg-emerald-400/30 animate-ping" />
                        </div>
                        <div className="flex flex-col text-left">
                            <div className={`flex items-center gap-1.5 text-[10px] font-mono font-black uppercase tracking-wider transition-colors ${
                                isDark
                                    ? 'text-slate-100 group-hover:text-emerald-300'
                                    : 'text-slate-900 group-hover:text-emerald-700'
                            }`}>
                                <span>MARKETS</span>
                                <span className={isDark ? 'text-emerald-400 font-bold' : 'text-emerald-700 font-bold'}>&bull; LIVE FIXING</span>
                            </div>
                            <span className={`text-[9px] font-mono hidden xl:inline ${
                                isDark ? 'text-slate-300' : 'text-slate-600'
                            }`}>
                                0.6ms LATENCY &bull; ZERO SLIPPAGE
                            </span>
                        </div>
                    </button>

                    {/* Scrolling/Interactive Ticker Items */}
                    <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto scrollbar-none w-full py-0.5 font-mono text-xs">
                        {instruments.map((item) => {
                            const isTickRecent = item.lastTickTime && (Date.now() - item.lastTickTime < 1400);
                            const isUp = item.change24h >= 0;

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleSelectInstrument(item)}
                                    className={`flex items-center gap-2.5 shrink-0 px-2.5 py-1 rounded-xl transition-all duration-300 cursor-pointer border ${
                                        isTickRecent
                                            ? item.lastTickDir === 'up'
                                                ? (isDark
                                                    ? 'bg-emerald-500/20 border-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                                                    : 'bg-emerald-50 border-emerald-400 shadow-sm')
                                                : (isDark
                                                    ? 'bg-rose-500/20 border-rose-500/50 shadow-[0_0_12px_rgba(244,63,94,0.3)]'
                                                    : 'bg-rose-50 border-rose-400 shadow-sm')
                                            : isDark
                                                ? 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-white/25'
                                                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 hover:border-slate-300'
                                    }`}
                                    title={`${item.name} (${item.exchange}) - Click for deep depth & chart`}
                                >
                                    <Market3DIcon symbol={item.symbol} size="xs" animated={false} />

                                    <div className="flex flex-col text-left">
                                        <span className={`font-bold text-xs tracking-tight ${
                                            isDark ? 'text-slate-200' : 'text-slate-800'
                                        }`}>
                                            {item.symbol}
                                        </span>
                                    </div>

                                    <span className={`font-black tracking-tight text-xs ${
                                        isDark ? 'text-white' : 'text-slate-950'
                                    }`}>
                                        {formatMarketPrice(item.price, item.decimals)}
                                    </span>

                                    <div className="hidden md:block">
                                        <MicroSparkline points={item.sparkline} isUp={isUp} width={38} height={16} />
                                    </div>

                                    <div className={`flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                        isUp 
                                            ? (isDark ? 'text-emerald-300 bg-emerald-500/20' : 'text-emerald-800 bg-emerald-100')
                                            : (isDark ? 'text-rose-300 bg-rose-500/20' : 'text-rose-800 bg-rose-100')
                                    }`}>
                                        {isUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                        <span>{isUp ? '+' : ''}{item.change24h}%</span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Right: Quick Launch into Terminal & Stream Pause Controls */}
                    <div className={`flex items-center gap-2 pl-3 border-l shrink-0 ${
                        isDark ? 'border-white/15' : 'border-slate-200'
                    }`}>
                        <button
                            type="button"
                            onClick={() => setIsStreaming(!isStreaming)}
                            className={`hidden lg:flex p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                isDark
                                    ? 'bg-white/5 hover:bg-white/15 border-white/10 text-slate-200 hover:text-white'
                                    : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                            }`}
                            title={isStreaming ? 'Pause live market ticks' : 'Resume live market ticks'}
                        >
                            {isStreaming ? (
                                <Pause className={`w-3 h-3 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
                            ) : (
                                <Play className={`w-3 h-3 ${isDark ? 'text-[#d4af37]' : 'text-amber-700'}`} />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => onNavigateWealthDesk()}
                            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#d4af37] hover:bg-[#e6c65b] active:scale-95 text-slate-950 text-[11px] font-black uppercase tracking-wider transition-all shadow-md cursor-pointer shrink-0"
                            title="Open Wealth Management Desk"
                        >
                            <BarChart3 className="w-3.5 h-3.5" />
                            <span>Terminal</span>
                        </button>
                    </div>
                </div>
            </footer>

            {/* ============================================================ */}
            {/* FULL INSTITUTIONAL MARKET DESK MODAL                         */}
            {/* ============================================================ */}
            {isModalOpen && (
                <div
                    data-native-theme="true"
                    className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 backdrop-blur-xl animate-fade-in ${
                        isDark ? 'bg-black/85' : 'bg-slate-900/55'
                    }`}
                >
                    <div
                        className={`w-full max-w-5xl rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-left relative border ${
                            isDark
                                ? 'bg-[#0c0e14] border-white/20 text-white'
                                : 'bg-white border-slate-200 text-slate-950'
                        }`}
                    >
                        
                        {/* Modal Header: Title, Global Exchanges & Close Button */}
                        <div className={`p-5 sm:p-6 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                            isDark
                                ? 'border-white/10 bg-gradient-to-r from-white/5 to-transparent'
                                : 'border-slate-200 bg-slate-50/80'
                        }`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shadow-lg ${
                                    isDark
                                        ? 'bg-gradient-to-br from-[#1e232e] to-[#12151c] border-[#d4af37]/40'
                                        : 'bg-slate-900 border-[#d4af37]/50'
                                }`}>
                                    <Activity className="w-5 h-5 text-[#d4af37]" />
                                </div>
                                <div>
                                    <div className={`inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider ${
                                        isDark
                                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                            : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    }`}>
                                        <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                                            isDark ? 'bg-emerald-400' : 'bg-emerald-600'
                                        }`} />
                                        <span>First Pacific Sovereign Market Fixing</span>
                                    </div>
                                    <h2 className={`text-xl sm:text-2xl font-black tracking-tight uppercase mt-0.5 ${
                                        isDark ? 'text-white' : 'text-slate-950'
                                    }`}>
                                        Institutional Multi-Asset Trading Desk
                                    </h2>
                                </div>
                            </div>

                            {/* Global Financial Centers Synchronized Clocks */}
                            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                                {worldClocks.map((c) => (
                                    <div key={c.city} className={`px-2.5 py-1 rounded-xl border flex items-center gap-2 font-mono text-[10px] ${
                                        isDark ? 'bg-white/5 border-white/10' : 'bg-white border-slate-200 shadow-xs'
                                    }`}>
                                        <span className={`font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{c.city}</span>
                                        <span className={isDark ? 'text-white' : 'text-slate-950'}>{c.time}</span>
                                        <span className={`px-1 rounded text-[9px] font-bold ${
                                            c.isOpen
                                                ? (isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800')
                                                : (isDark ? 'bg-slate-700/60 text-slate-300' : 'bg-slate-200 text-slate-700')
                                        }`}>
                                            {c.label}
                                        </span>
                                    </div>
                                ))}

                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    aria-label="Close Market Desk"
                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ml-1 ${
                                        isDark
                                            ? 'bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white'
                                            : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                                    }`}
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Category Selector Tabs */}
                        <div className={`px-6 pt-3 pb-2 flex items-center justify-between border-b text-xs ${
                            isDark ? 'border-white/10 bg-black/40' : 'border-slate-200 bg-slate-100/70'
                        }`}>
                            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
                                {(['ALL', 'FX', 'INDICES', 'COMMODITIES', 'CRYPTO'] as MarketCategory[]).map(cat => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setActiveTab(cat)}
                                        className={`px-4 py-2 rounded-xl font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                                            activeTab === cat
                                                ? (isDark
                                                    ? 'bg-[#d4af37] text-slate-950 shadow-md shadow-[#d4af37]/20 font-black'
                                                    : 'bg-slate-900 text-white shadow-sm font-black')
                                                : (isDark
                                                    ? 'text-slate-200 hover:text-white hover:bg-white/10'
                                                    : 'text-slate-700 hover:text-slate-950 hover:bg-white')
                                        }`}
                                    >
                                        {cat === 'FX' ? 'Forex Majors' : cat}
                                    </button>
                                ))}
                            </div>

                            <div className={`hidden md:flex items-center gap-2 text-xs font-mono ${
                                isDark ? 'text-slate-300' : 'text-slate-700'
                            }`}>
                                <ShieldCheck className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
                                <span>Tier-1 Bank Liquidity Aggregator</span>
                            </div>
                        </div>

                        {/* Modal Body: Active Asset Inspector & Grid List */}
                        <div className="p-6 overflow-y-auto max-h-[calc(92vh-180px)] space-y-6">
                            
                            {/* Detailed Highlight for Selected Instrument */}
                            {selectedInstrument && (
                                <div className={`p-6 rounded-3xl border shadow-xl relative overflow-hidden ${
                                    isDark
                                        ? 'bg-gradient-to-br from-white/10 via-[#141822] to-black/60 border-white/20'
                                        : 'bg-gradient-to-br from-slate-50 via-white to-slate-100 border-slate-200'
                                }`}>
                                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
                                        
                                        {/* Instrument Meta */}
                                        <div className="flex items-center gap-4">
                                            <Market3DIcon symbol={selectedInstrument.symbol} size="lg" />
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h3 className={`text-2xl font-black tracking-tight ${
                                                        isDark ? 'text-white' : 'text-slate-950'
                                                    }`}>
                                                        {selectedInstrument.symbol}
                                                    </h3>
                                                    <span className={`text-xs px-2.5 py-0.5 rounded-full border font-mono ${
                                                        isDark
                                                            ? 'bg-white/10 border-white/15 text-slate-200'
                                                            : 'bg-slate-200/70 border-slate-300 text-slate-800'
                                                    }`}>
                                                        {selectedInstrument.exchange}
                                                    </span>
                                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-mono ${
                                                        isDark
                                                            ? 'bg-emerald-500/20 text-emerald-300'
                                                            : 'bg-emerald-100 text-emerald-800'
                                                    }`}>
                                                        {selectedInstrument.session}
                                                    </span>
                                                </div>
                                                <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                                    {selectedInstrument.name} &bull; Sovereign Vault Clearing
                                                </p>
                                            </div>
                                        </div>

                                        {/* Live Prices: Mid, Bid, Ask */}
                                        <div className="flex items-center gap-4 sm:gap-8 flex-wrap">
                                            <div className="text-left sm:text-right">
                                                <div className={`text-[10px] font-mono uppercase font-bold ${
                                                    isDark ? 'text-slate-300' : 'text-slate-600'
                                                }`}>Spot Fixing</div>
                                                <div className={`text-3xl font-black font-mono ${
                                                    isDark ? 'text-white' : 'text-slate-950'
                                                }`}>
                                                    {formatMarketPrice(selectedInstrument.price, selectedInstrument.decimals)}
                                                </div>
                                                <div className={`text-xs font-bold font-mono flex items-center gap-1 ${
                                                    selectedInstrument.change24h >= 0
                                                        ? (isDark ? 'text-emerald-400' : 'text-emerald-700')
                                                        : (isDark ? 'text-rose-400' : 'text-rose-700')
                                                }`}>
                                                    <span>{selectedInstrument.change24h >= 0 ? '▲ +' : '▼ '}{selectedInstrument.change24h}%</span>
                                                    <span className={`font-normal ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                                        ({selectedInstrument.changeNominal})
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Bid / Ask Institutional Spread */}
                                            <div className={`px-4 py-2 rounded-2xl border font-mono text-xs space-y-1 ${
                                                isDark ? 'bg-black/50 border-white/15' : 'bg-white border-slate-200 shadow-xs'
                                            }`}>
                                                <div className="flex items-center justify-between gap-4">
                                                    <span className={`font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>BID:</span>
                                                    <span className={isDark ? 'text-white' : 'text-slate-950'}>
                                                        {formatMarketPrice(selectedInstrument.price - selectedInstrument.bidSpread, selectedInstrument.decimals)}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-4">
                                                    <span className={`font-bold ${isDark ? 'text-rose-400' : 'text-rose-700'}`}>ASK:</span>
                                                    <span className={isDark ? 'text-white' : 'text-slate-950'}>
                                                        {formatMarketPrice(selectedInstrument.price + selectedInstrument.bidSpread, selectedInstrument.decimals)}
                                                    </span>
                                                </div>
                                                <div className={`pt-1 border-t text-[10px] text-center ${
                                                    isDark ? 'border-white/10 text-slate-300' : 'border-slate-200 text-slate-600'
                                                }`}>
                                                    Spread: {(selectedInstrument.bidSpread * 2).toFixed(selectedInstrument.decimals)}
                                                </div>
                                            </div>

                                            {/* Action: Trade in Wealth Management */}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsModalOpen(false);
                                                    onNavigateWealthDesk();
                                                }}
                                                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#d4af37] to-[#e6c65b] text-slate-950 font-black text-xs uppercase tracking-wider hover:brightness-110 shadow-lg shadow-[#d4af37]/25 flex items-center gap-2 cursor-pointer transition-all"
                                            >
                                                <span>Trade in Wealth Desk</span>
                                                <ChevronRight className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* 24h Metrics Bar */}
                                    <div className={`grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-4 border-t text-xs font-mono ${
                                        isDark ? 'border-white/10' : 'border-slate-200'
                                    }`}>
                                        <div className={`p-2.5 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white border border-slate-200'}`}>
                                            <span className={`block text-[10px] uppercase ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>24h High</span>
                                            <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>{formatMarketPrice(selectedInstrument.high24h, selectedInstrument.decimals)}</span>
                                        </div>
                                        <div className={`p-2.5 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white border border-slate-200'}`}>
                                            <span className={`block text-[10px] uppercase ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>24h Low</span>
                                            <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>{formatMarketPrice(selectedInstrument.low24h, selectedInstrument.decimals)}</span>
                                        </div>
                                        <div className={`p-2.5 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white border border-slate-200'}`}>
                                            <span className={`block text-[10px] uppercase ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>24h Volume</span>
                                            <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>{selectedInstrument.volume24h}</span>
                                        </div>
                                        <div className={`p-2.5 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white border border-slate-200'}`}>
                                            <span className={`block text-[10px] uppercase ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Settlement</span>
                                            <span className={`font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>Instant Net (T+0)</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Instruments Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {filteredInstruments.map(item => {
                                    const isUp = item.change24h >= 0;
                                    const isSelected = selectedInstrument?.id === item.id;

                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setSelectedInstrument(item)}
                                            className={`p-4 rounded-2xl transition-all duration-200 cursor-pointer border flex flex-col justify-between gap-3 text-left ${
                                                isSelected
                                                    ? (isDark
                                                        ? 'bg-white/15 border-[#d4af37] shadow-lg shadow-[#d4af37]/10'
                                                        : 'bg-amber-50/70 border-amber-500 shadow-md')
                                                    : (isDark
                                                        ? 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-white/25'
                                                        : 'bg-slate-50 hover:bg-white border-slate-200 hover:border-slate-300 shadow-xs')
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-3 w-full">
                                                <div className="flex items-center gap-3">
                                                    <Market3DIcon symbol={item.symbol} size="md" />
                                                    <div>
                                                        <div className={`font-bold text-base tracking-tight ${
                                                            isDark ? 'text-white' : 'text-slate-950'
                                                        }`}>{item.symbol}</div>
                                                        <div className={`text-xs font-medium truncate max-w-[140px] ${
                                                            isDark ? 'text-slate-300' : 'text-slate-600'
                                                        }`}>{item.name}</div>
                                                    </div>
                                                </div>

                                                <div className="text-right font-mono">
                                                    <div className={`text-base font-black ${
                                                        isDark ? 'text-white' : 'text-slate-950'
                                                    }`}>
                                                        {formatMarketPrice(item.price, item.decimals)}
                                                    </div>
                                                    <div className={`text-xs font-bold flex items-center justify-end gap-0.5 ${
                                                        isUp
                                                            ? (isDark ? 'text-emerald-400' : 'text-emerald-700')
                                                            : (isDark ? 'text-rose-400' : 'text-rose-700')
                                                    }`}>
                                                        <span>{isUp ? '▲ +' : '▼ '}{item.change24h}%</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className={`flex items-center justify-between pt-2 border-t w-full text-[11px] font-mono ${
                                                isDark ? 'border-white/10 text-slate-300' : 'border-slate-200 text-slate-600'
                                            }`}>
                                                <MicroSparkline points={item.sparkline} isUp={isUp} width={60} height={20} />
                                                <div className="flex items-center gap-2">
                                                    <span>Vol: {item.volume24h}</span>
                                                    <span className={`font-bold text-[10px] uppercase ${
                                                        isDark ? 'text-[#d4af37]' : 'text-amber-700'
                                                    }`}>Inspect &rarr;</span>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Macro Financial News Wire Banner */}
                            <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 text-xs ${
                                isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
                            }`}>
                                <div className={`flex items-center gap-2 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                                    <span className={`font-bold font-mono uppercase tracking-wider ${
                                        isDark ? 'text-white' : 'text-slate-950'
                                    }`}>MARKET WIRE:</span>
                                    <span>
                                        First Pacific Bank liquidity nodes report record cross-border sovereign settlements across Zurich and London desks.
                                    </span>
                                </div>
                                <span className={`font-mono text-[11px] shrink-0 ${
                                    isDark ? 'text-slate-400' : 'text-slate-600'
                                }`}>SOURCE: FPB GLOBAL MACRO DESK</span>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className={`p-4 px-6 border-t flex items-center justify-between text-xs font-mono ${
                            isDark
                                ? 'border-white/10 bg-black/60 text-slate-300'
                                : 'border-slate-200 bg-slate-50 text-slate-700'
                        }`}>
                            <div className="flex items-center gap-2">
                                <Lock className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
                                <span>256-bit Encrypted Real-Time WebSocket Feed &bull; 0.8ms Latency</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsModalOpen(false);
                                    onNavigateWealthDesk();
                                }}
                                className={`font-bold uppercase transition-colors cursor-pointer flex items-center gap-1 ${
                                    isDark ? 'text-white hover:text-[#d4af37]' : 'text-slate-950 hover:text-emerald-700'
                                }`}
                            >
                                <span>Access Full Wealth Terminal</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

