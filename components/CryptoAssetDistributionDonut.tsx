import React, { useState, useMemo } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { CryptoAsset, CryptoHolding } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import { 
    PieChart as PieIcon, 
    ShieldCheck, 
    Sparkles, 
    ArrowUpRight, 
    Lock, 
    Coins, 
    Layers,
    Info,
    TrendingUp
} from 'lucide-react';

interface CryptoAssetDistributionDonutProps {
    cryptoAssets: CryptoAsset[];
    holdings: CryptoHolding[];
    onSelectAsset?: (asset: CryptoAsset) => void;
}

interface AssetSliceData {
    id: string;
    name: string;
    symbol: string;
    amount: number;
    stakedAmount: number;
    liquidAmount: number;
    price: number;
    value: number;
    percentage: number;
    color: string;
    change24h: number;
    stakingApr?: number;
}

const ASSET_COLORS: Record<string, string> = {
    btc: '#F59E0B', // Amber
    eth: '#6366F1', // Indigo
    sol: '#10B981', // Emerald
    ada: '#0EA5E9', // Sky
    dot: '#EC4899', // Pink
    usdt: '#14B8A6', // Teal
    usdc: '#3B82F6', // Blue
    avax: '#EF4444', // Red
    link: '#2563EB', // Royal Blue
    bnb: '#FBBF24', // Gold
};

const DEFAULT_PALETTE = [
    '#F59E0B',
    '#6366F1',
    '#10B981',
    '#0EA5E9',
    '#EC4899',
    '#8B5CF6',
    '#14B8A6',
    '#F97316',
    '#EF4444',
    '#3B82F6'
];

export const CryptoAssetDistributionDonut: React.FC<CryptoAssetDistributionDonutProps> = ({
    cryptoAssets,
    holdings,
    onSelectAsset
}) => {
    const { formatCurrency } = useCurrency();
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const [distributionMode, setDistributionMode] = useState<'asset' | 'storage'>('asset');

    // Calculate real-time asset values and portfolio breakdown
    const { assetSlices, totalValue, totalLiquidValue, totalStakedValue } = useMemo(() => {
        let totalVal = 0;
        let totalLiquid = 0;
        let totalStaked = 0;

        // Map over holdings
        const activeHoldings = holdings.filter(h => h.amount > 0);

        // Fallback demo allocation if user has no holdings yet so chart is always informative
        const effectiveHoldings = activeHoldings.length > 0 ? activeHoldings : [
            { assetId: 'btc', amount: 0.45, stakedAmount: 0.15, avgBuyPrice: 62000, stakingApr: 3.5 },
            { assetId: 'eth', amount: 4.8, stakedAmount: 1.5, avgBuyPrice: 3200, stakingApr: 5.2 },
            { assetId: 'sol', amount: 42.0, stakedAmount: 0.0, avgBuyPrice: 135, stakingApr: 7.8 }
        ];

        const rawList = effectiveHoldings.map((h, idx) => {
            const asset = cryptoAssets.find(a => a.id.toLowerCase() === h.assetId.toLowerCase()) || {
                id: h.assetId,
                name: h.assetId.toUpperCase(),
                symbol: h.assetId.toUpperCase(),
                price: h.avgBuyPrice || 100,
                change24h: 1.5,
                color: DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]
            };

            const price = (asset as any).price || h.avgBuyPrice || 100;
            const value = h.amount * price;
            const stakedAmount = h.stakedAmount || 0;
            const liquidAmount = Math.max(0, h.amount - stakedAmount);
            const stakedVal = stakedAmount * price;
            const liquidVal = liquidAmount * price;

            totalVal += value;
            totalLiquid += liquidVal;
            totalStaked += stakedVal;

            const color = ASSET_COLORS[h.assetId.toLowerCase()] || (asset as any).color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];

            return {
                id: h.assetId,
                name: (asset as any).name || h.assetId.toUpperCase(),
                symbol: ((asset as any).symbol || h.assetId).toUpperCase(),
                amount: h.amount,
                stakedAmount,
                liquidAmount,
                price,
                value,
                percentage: 0,
                color,
                change24h: (asset as any).change24h || 0,
                stakingApr: (h as any).stakingApr || ((asset as any).id === 'sol' ? 7.8 : (asset as any).id === 'eth' ? 5.2 : 3.5)
            };
        });

        // Compute percentages and sort descending by value
        const slices: AssetSliceData[] = rawList.map(item => ({
            ...item,
            percentage: totalVal > 0 ? (item.value / totalVal) * 100 : 0
        })).sort((a, b) => b.value - a.value);

        return {
            assetSlices: slices,
            totalValue: totalVal,
            totalLiquidValue: totalLiquid,
            totalStakedValue: totalStaked
        };
    }, [holdings, cryptoAssets]);

    // Data for Storage / Vault distribution mode
    const storageSlices = useMemo(() => {
        if (totalValue === 0) return [];
        const liquidPct = (totalLiquidValue / totalValue) * 100;
        const stakedPct = (totalStakedValue / totalValue) * 100;

        return [
            {
                name: 'Liquid & Trading Ready',
                symbol: 'LIQUID',
                value: totalLiquidValue,
                percentage: liquidPct,
                color: '#10B981',
                desc: 'Available for instant transmission, spot swaps, and card spending'
            },
            {
                name: 'Insured Staked Vaults',
                symbol: 'STAKED',
                value: totalStakedValue,
                percentage: stakedPct,
                color: '#6366F1',
                desc: 'Locked in Tier-1 consensus validator nodes earning compound APY'
            }
        ];
    }, [totalValue, totalLiquidValue, totalStakedValue]);

    const activeChartData = distributionMode === 'asset' ? assetSlices : storageSlices;
    const activeItem = activeIndex !== null && activeChartData[activeIndex] ? activeChartData[activeIndex] : null;

    // Largest holding for KPI
    const dominantAsset = assetSlices[0];

    const CustomTooltip = ({ active, payload }: any) => {
        if (!active || !payload || !payload.length) return null;
        const data = payload[0].payload;
        return (
            <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl p-3.5 shadow-2xl backdrop-blur-md text-white min-w-[180px] z-50">
                <div className="flex items-center justify-between gap-3 mb-1.5">
                    <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.color }} />
                        <span className="text-xs font-black uppercase tracking-wider">{data.name}</span>
                    </span>
                    <span className="text-[10px] font-mono font-bold text-slate-400">{data.symbol}</span>
                </div>
                <div className="space-y-1 pt-1 border-t border-slate-800 text-xs">
                    <div className="flex justify-between font-mono">
                        <span className="text-slate-400">Valuation:</span>
                        <span className="font-bold text-emerald-400">{formatCurrency(data.value)}</span>
                    </div>
                    <div className="flex justify-between font-mono">
                        <span className="text-slate-400">Share:</span>
                        <span className="font-bold text-white">{data.percentage.toFixed(2)}%</span>
                    </div>
                    {data.amount !== undefined && (
                        <div className="flex justify-between font-mono text-[11px]">
                            <span className="text-slate-400">Holdings:</span>
                            <span className="text-slate-200">{data.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <section 
            id="crypto-asset-distribution-section"
            data-testid="crypto-asset-distribution-section"
            className="bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[3rem] p-6 sm:p-8 lg:p-10 shadow-[0_40px_100px_-20px_rgba(0,0,0,0.5)] relative overflow-hidden"
        >
            {/* Subtle background ambient mesh */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[130px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />

            {/* Section Header */}
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-slate-200/60 dark:border-white/10">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-gradient-to-br from-amber-500/20 via-indigo-500/20 to-emerald-500/20 rounded-2xl border border-white/10 shadow-inner">
                        <PieIcon className="w-7 h-7 text-primary" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h2 className="text-xs font-black text-primary uppercase tracking-[0.3em]">
                                Recharts Portfolio Analytics
                            </h2>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                LIVE DONUT
                            </span>
                        </div>
                        <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight uppercase mt-0.5">
                            Asset Distribution &amp; Allocation
                        </h3>
                    </div>
                </div>

                {/* Mode Selector Tabs */}
                <div className="flex items-center gap-2 p-1.5 bg-slate-900/90 border border-slate-800 rounded-2xl">
                    <button
                        type="button"
                        onClick={() => {
                            setDistributionMode('asset');
                            setActiveIndex(null);
                        }}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                            distributionMode === 'asset'
                                ? 'bg-primary text-slate-950 shadow-md shadow-primary/20'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <Coins className="w-3.5 h-3.5" />
                        <span>Token Weights</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setDistributionMode('storage');
                            setActiveIndex(null);
                        }}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                            distributionMode === 'storage'
                                ? 'bg-gradient-to-r from-indigo-500 to-primary text-slate-950 shadow-md shadow-indigo-500/20'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Liquid vs Staked</span>
                    </button>
                </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-6 relative z-10">
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                        Total Valuation
                    </span>
                    <p className="text-xl sm:text-2xl font-black text-white font-mono tracking-tight mt-1">
                        {formatCurrency(totalValue)}
                    </p>
                    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 mt-1">
                        <TrendingUp className="w-3 h-3" />
                        <span>100.0% Collateralized</span>
                    </span>
                </div>

                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                        Dominant Holding
                    </span>
                    <p className="text-xl sm:text-2xl font-black text-amber-400 font-mono tracking-tight mt-1">
                        {dominantAsset ? dominantAsset.symbol : '—'}
                    </p>
                    <span className="text-[10px] font-mono text-slate-400 mt-1">
                        {dominantAsset ? `${dominantAsset.percentage.toFixed(1)}% of Portfolio` : 'No holdings'}
                    </span>
                </div>

                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                        Liquid Trading
                    </span>
                    <p className="text-xl sm:text-2xl font-black text-emerald-400 font-mono tracking-tight mt-1">
                        {formatCurrency(totalLiquidValue)}
                    </p>
                    <span className="text-[10px] font-mono text-slate-400 mt-1">
                        {totalValue > 0 ? `${((totalLiquidValue / totalValue) * 100).toFixed(1)}% Available` : '0%'}
                    </span>
                </div>

                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                        Yield Staked
                    </span>
                    <p className="text-xl sm:text-2xl font-black text-indigo-400 font-mono tracking-tight mt-1">
                        {formatCurrency(totalStakedValue)}
                    </p>
                    <span className="text-[10px] font-mono text-indigo-300 mt-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        <span>Compounding Active</span>
                    </span>
                </div>
            </div>

            {/* Donut Chart + Asset Distribution Legend Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-2 relative z-10">
                {/* Donut Chart Container (5 Cols on Desktop) */}
                <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
                    <div className="w-full max-w-[340px] h-[320px] relative flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Tooltip content={<CustomTooltip />} />
                                <Pie
                                    data={activeChartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={80}
                                    outerRadius={114}
                                    paddingAngle={3.5}
                                    dataKey="value"
                                    nameKey="name"
                                    stroke="rgba(12, 18, 30, 0.85)"
                                    strokeWidth={3}
                                    onMouseEnter={(_, idx) => setActiveIndex(idx)}
                                    onMouseLeave={() => setActiveIndex(null)}
                                    isAnimationActive={true}
                                >
                                    {activeChartData.map((entry, index) => (
                                        <Cell
                                            key={`cell-${entry.name}-${index}`}
                                            fill={entry.color}
                                            opacity={activeIndex === null || activeIndex === index ? 1 : 0.35}
                                            style={{
                                                transition: 'all 0.25s ease-out',
                                                cursor: 'pointer',
                                                filter: activeIndex === index ? 'drop-shadow(0 0 10px rgba(255,255,255,0.25))' : 'none'
                                            }}
                                        />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>

                        {/* Center Callout inside the Donut hole */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
                            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-black">
                                {activeItem ? (activeItem as any).symbol || (activeItem as any).name : 'Total Allocation'}
                            </span>
                            <span className="text-xl sm:text-2xl font-black text-white font-mono tracking-tight leading-tight mt-0.5">
                                {activeItem ? formatCurrency(activeItem.value) : formatCurrency(totalValue)}
                            </span>
                            <span className="text-[11px] font-mono font-bold mt-1 px-2.5 py-0.5 rounded-full bg-slate-800/80 border border-slate-700/60" style={{ color: activeItem ? activeItem.color : '#10B981' }}>
                                {activeItem ? `${activeItem.percentage.toFixed(1)}% Share` : `${activeChartData.length} Portfolios`}
                            </span>
                        </div>
                    </div>

                    <p className="text-[11px] text-slate-400 font-mono text-center mt-2 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 text-primary" />
                        <span>Hover over segments to inspect individual token weights</span>
                    </p>
                </div>

                {/* Asset Breakdown Legend Cards (7 Cols on Desktop) */}
                <div className="lg:col-span-7 space-y-3">
                    <div className="flex items-center justify-between pb-2 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800">
                        <span>Asset / Protocol</span>
                        <div className="flex items-center gap-8">
                            <span>Holdings &amp; Valuation</span>
                            <span>Share</span>
                        </div>
                    </div>

                    <div className="space-y-2.5 max-h-[380px] overflow-y-auto custom-scrollbar pr-1">
                        {distributionMode === 'asset' ? (
                            assetSlices.map((item, idx) => {
                                const isHovered = activeIndex === idx;
                                return (
                                    <div
                                        key={item.id}
                                        onMouseEnter={() => setActiveIndex(idx)}
                                        onMouseLeave={() => setActiveIndex(null)}
                                        onClick={() => {
                                            const matched = cryptoAssets.find(a => a.id === item.id);
                                            if (matched && onSelectAsset) onSelectAsset(matched);
                                        }}
                                        className={`p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col gap-2 ${
                                            isHovered
                                                ? 'bg-slate-800/90 border-primary/50 shadow-lg shadow-primary/10'
                                                : 'bg-slate-900/50 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-4">
                                            {/* Asset Info */}
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div 
                                                    className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                                                    style={{ backgroundColor: item.color }} 
                                                />
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-black text-white leading-tight">
                                                            {item.name}
                                                        </span>
                                                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                                                            {item.symbol}
                                                        </span>
                                                    </div>
                                                    <span className="text-[11px] font-mono text-slate-400">
                                                        {formatCurrency(item.price)}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Amounts & Percentage */}
                                            <div className="flex items-center gap-6 text-right shrink-0">
                                                <div>
                                                    <p className="text-sm font-black text-white font-mono leading-tight">
                                                        {formatCurrency(item.value)}
                                                    </p>
                                                    <p className="text-[10px] font-mono text-slate-400">
                                                        {item.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {item.symbol}
                                                    </p>
                                                </div>

                                                <div className="min-w-[60px] text-right">
                                                    <span className="text-sm font-black font-mono text-emerald-400">
                                                        {item.percentage.toFixed(1)}%
                                                    </span>
                                                    {item.stakedAmount > 0 && (
                                                        <span className="text-[9px] font-mono text-indigo-400 block">
                                                            +{item.stakingApr || 4.5}% APR
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Percentage allocation progress bar */}
                                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                            <div
                                                className="h-full rounded-full transition-all duration-500"
                                                style={{
                                                    width: `${Math.max(2, item.percentage)}%`,
                                                    backgroundColor: item.color
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            storageSlices.map((item, idx) => {
                                const isHovered = activeIndex === idx;
                                return (
                                    <div
                                        key={item.name}
                                        onMouseEnter={() => setActiveIndex(idx)}
                                        onMouseLeave={() => setActiveIndex(null)}
                                        className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col gap-2.5 ${
                                            isHovered
                                                ? 'bg-slate-800/90 border-primary/50 shadow-lg shadow-primary/10'
                                                : 'bg-slate-900/50 border-slate-800/80 hover:bg-slate-800/50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-4">
                                            <div className="flex items-center gap-3">
                                                <div 
                                                    className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                                                    style={{ backgroundColor: item.color }} 
                                                />
                                                <div>
                                                    <h4 className="text-sm font-black text-white">{item.name}</h4>
                                                    <p className="text-[11px] text-slate-400">{item.desc}</p>
                                                </div>
                                            </div>

                                            <div className="text-right shrink-0">
                                                <p className="text-base font-black text-white font-mono">
                                                    {formatCurrency(item.value)}
                                                </p>
                                                <p className="text-xs font-bold font-mono text-emerald-400">
                                                    {item.percentage.toFixed(1)}% Share
                                                </p>
                                            </div>
                                        </div>

                                        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                                            <div
                                                className="h-full rounded-full transition-all duration-500"
                                                style={{
                                                    width: `${Math.max(2, item.percentage)}%`,
                                                    backgroundColor: item.color
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};
