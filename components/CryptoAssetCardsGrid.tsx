import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { CryptoAsset, CryptoHolding } from '../types';
import { 
    LockClosedIcon, 
    SparklesIcon, 
    TrendingUpIcon, 
    ShieldCheckIcon,
    ZapIcon,
    CheckCircleIcon
} from './Icons';
import { Coins, ArrowUpRight, ArrowDownRight, Layers, DollarSign } from 'lucide-react';

interface CryptoAssetCardsGridProps {
    cryptoAssets?: CryptoAsset[];
    cryptoHoldings?: CryptoHolding[];
    onSelectAsset?: (asset: CryptoAsset) => void;
    onStakeClick?: (assetId: string) => void;
}

const DEFAULT_ASSETS: Partial<CryptoAsset>[] = [
    { id: 'btc', name: 'Bitcoin', symbol: 'BTC', price: 92450.00, change24h: 3.42, marketCap: 1820000000000 },
    { id: 'eth', name: 'Ethereum', symbol: 'ETH', price: 3420.00, change24h: 4.85, marketCap: 412000000000 },
    { id: 'sol', name: 'Solana', symbol: 'SOL', price: 188.50, change24h: 7.12, marketCap: 89000000000 },
    { id: 'ada', name: 'Cardano', symbol: 'ADA', price: 0.78, change24h: -1.24, marketCap: 28000000000 },
    { id: 'dot', name: 'Polkadot', symbol: 'DOT', price: 8.95, change24h: 2.15, marketCap: 12500000000 },
    { id: 'link', name: 'Chainlink', symbol: 'LINK', price: 19.40, change24h: 5.60, marketCap: 11400000000 },
    { id: 'usdt', name: 'Tether USD', symbol: 'USDT', price: 1.00, change24h: 0.01, marketCap: 118000000000 },
    { id: 'avax', name: 'Avalanche', symbol: 'AVAX', price: 32.80, change24h: -0.85, marketCap: 13200000000 }
];

const DEFAULT_HOLDINGS: CryptoHolding[] = [
    { assetId: 'btc', amount: 1.45, avgBuyPrice: 65000, stakedAmount: 1.00, stakingApr: 3.5 },
    { assetId: 'eth', amount: 12.8, avgBuyPrice: 2800, stakedAmount: 10.0, stakingApr: 5.2 },
    { assetId: 'sol', amount: 85.0, avgBuyPrice: 120, stakedAmount: 60.0, stakingApr: 7.8 },
    { assetId: 'ada', amount: 4500, avgBuyPrice: 0.55, stakedAmount: 3000, stakingApr: 4.2 },
    { assetId: 'dot', amount: 350, avgBuyPrice: 6.80, stakedAmount: 250, stakingApr: 11.4 },
    { assetId: 'link', amount: 200, avgBuyPrice: 14.50, stakedAmount: 0, stakingApr: 6.0 },
    { assetId: 'usdt', amount: 25000, avgBuyPrice: 1.00, stakedAmount: 15000, stakingApr: 8.5 }
];

const STAKING_RATES: Record<string, number> = {
    btc: 3.5,
    eth: 5.2,
    sol: 7.8,
    ada: 4.2,
    dot: 11.4,
    link: 6.0,
    usdt: 8.5,
    avax: 6.8
};

export const CryptoAssetCardsGrid: React.FC<CryptoAssetCardsGridProps> = ({
    cryptoAssets,
    cryptoHoldings,
    onSelectAsset,
    onStakeClick
}) => {
    const [filter, setFilter] = useState<'ALL' | 'HOLDINGS' | 'STAKED' | 'GAINERS'>('ALL');

    // Consolidate assets
    const displayAssets = useMemo(() => {
        const rawAssets = (cryptoAssets && cryptoAssets.length > 0) ? cryptoAssets : (DEFAULT_ASSETS as CryptoAsset[]);
        const rawHoldings = (cryptoHoldings && cryptoHoldings.length > 0) ? cryptoHoldings : DEFAULT_HOLDINGS;

        return rawAssets.map(asset => {
            const holding = rawHoldings.find(h => h.assetId.toLowerCase() === asset.id.toLowerCase() || h.assetId.toLowerCase() === asset.symbol.toLowerCase());
            const amount = holding ? holding.amount : 0;
            const staked = holding ? (holding.stakedAmount || 0) : 0;
            const liquid = Math.max(0, amount - staked);
            const usdValue = amount * asset.price;
            const stakedUsd = staked * asset.price;
            const liquidUsd = liquid * asset.price;
            const apr = holding?.stakingApr || STAKING_RATES[asset.id.toLowerCase()] || 5.0;

            return {
                ...asset,
                amount,
                stakedAmount: staked,
                liquidAmount: liquid,
                usdValue,
                stakedUsd,
                liquidUsd,
                apr,
                hasHoldings: amount > 0,
                hasStaked: staked > 0
            };
        });
    }, [cryptoAssets, cryptoHoldings]);

    // Portfolio aggregate statistics
    const portfolioStats = useMemo(() => {
        const totalUsd = displayAssets.reduce((sum, a) => sum + a.usdValue, 0);
        const totalStakedUsd = displayAssets.reduce((sum, a) => sum + a.stakedUsd, 0);
        const fundedCount = displayAssets.filter(a => a.hasHoldings).length;
        const weightedApr = totalStakedUsd > 0
            ? displayAssets.reduce((sum, a) => sum + (a.apr * a.stakedUsd), 0) / totalStakedUsd
            : 0;
        const estMonthlyYieldUsd = displayAssets.reduce((sum, a) => sum + (a.stakedUsd * (a.apr / 100) * (30 / 365)), 0);

        return {
            totalUsd,
            totalStakedUsd,
            fundedCount,
            weightedApr,
            estMonthlyYieldUsd
        };
    }, [displayAssets]);

    // Filtered assets list
    const filteredAssets = useMemo(() => {
        switch (filter) {
            case 'HOLDINGS':
                return displayAssets.filter(a => a.hasHoldings);
            case 'STAKED':
                return displayAssets.filter(a => a.hasStaked);
            case 'GAINERS':
                return displayAssets.filter(a => a.change24h > 0);
            case 'ALL':
            default:
                return displayAssets;
        }
    }, [displayAssets, filter]);

    return (
        <div className="space-y-6">
            {/* Section Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/15 border border-indigo-500/30 rounded-full mb-2">
                        <SparklesIcon className="w-3.5 h-3.5 text-indigo-400" />
                        <span className="text-[9px] font-black text-indigo-300 uppercase tracking-widest">
                            Institutional Custody Feed
                        </span>
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tight flex items-center gap-2.5">
                        <Coins className="w-6 h-6 text-amber-400" />
                        Digital Asset Portfolios
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                        Staggered live telemetry of sovereign cryptocurrency balances, yields, and vault-locked positions.
                    </p>
                </div>

                {/* Filter Controls */}
                <div className="flex bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800 shadow-inner">
                    {(['ALL', 'HOLDINGS', 'STAKED', 'GAINERS'] as const).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setFilter(tab)}
                            className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${
                                filter === tab
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                            } cursor-pointer`}
                        >
                            {tab === 'ALL' ? 'All Assets' : tab === 'HOLDINGS' ? 'Funded Only' : tab === 'STAKED' ? 'Staked' : 'Top Gainers'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Quick Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                        Total Crypto Custody
                    </span>
                    <span className="text-xl font-black font-mono text-white mt-1 block">
                        ${portfolioStats.totalUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] font-mono text-emerald-400 mt-1 block">
                        {portfolioStats.fundedCount} Funded Assets
                    </span>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                        Staked Yield Capital
                    </span>
                    <span className="text-xl font-black font-mono text-indigo-400 mt-1 block">
                        ${portfolioStats.totalStakedUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] font-mono text-indigo-300 mt-1 block">
                        {portfolioStats.weightedApr.toFixed(1)}% Weighted APR
                    </span>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                        Monthly Run-Rate Yield
                    </span>
                    <span className="text-xl font-black font-mono text-emerald-400 mt-1 block">
                        +${portfolioStats.estMonthlyYieldUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 mt-1 block">
                        30-Day Estimated Gain
                    </span>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                        Vault Safeguard Status
                    </span>
                    <span className="text-xl font-black font-mono text-amber-400 mt-1 block flex items-center gap-1.5">
                        <ShieldCheckIcon className="w-5 h-5 text-amber-400" />
                        Audited
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 mt-1 block">
                        Full Reserve Proof
                    </span>
                </div>
            </div>

            {/* STAGGER-SLIDE ANIMATED ASSET CARDS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredAssets.map((asset, index) => {
                    const isPositive = asset.change24h >= 0;
                    const IconComponent = asset.icon;
                    const stakedRatio = asset.amount > 0 ? (asset.stakedAmount / asset.amount) * 100 : 0;

                    return (
                        <motion.div
                            key={asset.id}
                            initial={{ opacity: 0, x: -30, y: 15 }}
                            animate={{ opacity: 1, x: 0, y: 0 }}
                            transition={{
                                duration: 0.45,
                                delay: index * 0.08,
                                ease: [0.22, 1, 0.36, 1]
                            }}
                            whileHover={{ y: -5, transition: { duration: 0.2 } }}
                            className="group bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-2xl p-5 shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 relative overflow-hidden flex flex-col justify-between"
                        >
                            {/* Subtle Ambient Background Gradient */}
                            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 group-hover:bg-indigo-500/10 rounded-full blur-2xl transition-all pointer-events-none" />

                            <div>
                                {/* Card Header */}
                                <div className="flex items-start justify-between gap-3 mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-white font-mono font-black text-sm group-hover:scale-105 transition-transform">
                                            {IconComponent ? (
                                                <IconComponent className="w-6 h-6 text-white" />
                                            ) : (
                                                <span>{asset.symbol}</span>
                                            )}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-sm font-black text-white uppercase tracking-tight">
                                                    {asset.name}
                                                </h4>
                                                <span className="text-[9px] font-mono px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded">
                                                    {asset.symbol}
                                                </span>
                                            </div>
                                            <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                                                ${asset.price >= 1 ? asset.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : asset.price.toFixed(4)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* 24h Change Pill */}
                                    <div className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 ${
                                        isPositive
                                            ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-400'
                                            : 'bg-rose-950/40 border border-rose-500/30 text-rose-400'
                                    }`}>
                                        {isPositive ? (
                                            <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                                        ) : (
                                            <ArrowDownRight className="w-3 h-3 text-rose-400" />
                                        )}
                                        <span>{isPositive ? '+' : ''}{asset.change24h.toFixed(2)}%</span>
                                    </div>
                                </div>

                                {/* Holdings Section */}
                                <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/80 mb-4 space-y-2">
                                    <div className="flex justify-between items-baseline">
                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                                            Your Position
                                        </span>
                                        <span className="text-xs font-mono font-black text-white">
                                            {asset.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {asset.symbol}
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-baseline">
                                        <span className="text-[9px] font-mono text-slate-400">USD Valuation</span>
                                        <span className="text-sm font-mono font-black text-emerald-400">
                                            ${asset.usdValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                    </div>

                                    {/* Liquid vs Staked Ratio Bar */}
                                    {asset.amount > 0 && (
                                        <div className="pt-1.5 space-y-1">
                                            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden flex">
                                                <div 
                                                    className="bg-indigo-500 h-full transition-all duration-500" 
                                                    style={{ width: `${stakedRatio}%` }} 
                                                    title={`Staked: ${stakedRatio.toFixed(0)}%`}
                                                />
                                                <div 
                                                    className="bg-emerald-500/60 h-full transition-all duration-500" 
                                                    style={{ width: `${100 - stakedRatio}%` }} 
                                                    title={`Liquid: ${(100 - stakedRatio).toFixed(0)}%`}
                                                />
                                            </div>
                                            <div className="flex justify-between text-[8px] font-mono text-slate-400">
                                                <span className="text-indigo-400">
                                                    🔒 Staked: {asset.stakedAmount.toFixed(2)}
                                                </span>
                                                <span className="text-emerald-400">
                                                    💧 Liquid: {asset.liquidAmount.toFixed(2)}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Card Footer */}
                            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <ZapIcon className="w-3.5 h-3.5 text-amber-400" />
                                    <span className="text-[10px] font-mono font-black text-amber-300">
                                        +{asset.apr}% APR Yield
                                    </span>
                                </div>

                                {asset.liquidAmount > 0.0001 && onStakeClick && (
                                    <button
                                        onClick={() => onStakeClick(asset.id)}
                                        className="text-[9px] font-black uppercase tracking-wider px-2.5 py-1 bg-indigo-600/30 hover:bg-indigo-600 border border-indigo-500/40 hover:border-indigo-500 text-indigo-200 hover:text-white rounded-lg transition-all cursor-pointer flex items-center gap-1"
                                    >
                                        <LockClosedIcon className="w-2.5 h-2.5" />
                                        Stake
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
};
