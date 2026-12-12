import React, { useState, useMemo } from 'react';
import { CryptoAsset, CryptoHolding } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import { 
    PieChart, 
    Shield, 
    TrendingUp, 
    AlertTriangle, 
    CheckCircle2, 
    ArrowRightLeft, 
    BarChart3, 
    Info, 
    Layers, 
    Compass, 
    Sliders,
    Zap,
    Download,
    Scale
} from 'lucide-react';

export type RiskToleranceLevel = 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE' | 'WEB3_DEFI';

interface ModelPortfolio {
    id: RiskToleranceLevel;
    title: string;
    tagline: string;
    riskBadge: string;
    riskColor: string;
    expectedVol: string;
    targetSharpe: number;
    description: string;
    allocations: {
        symbol: string;
        name: string;
        category: 'STORE_OF_VALUE' | 'LAYER_1' | 'DEFI_ORACLE' | 'STABLECOIN';
        targetPct: number;
        color: string;
    }[];
}

const INDUSTRY_MODELS: Record<RiskToleranceLevel, ModelPortfolio> = {
    CONSERVATIVE: {
        id: 'CONSERVATIVE',
        title: 'Capital Preservation (Conservative)',
        tagline: 'Maximum liquidity stability & institutional store-of-value defense',
        riskBadge: 'Low Beta Risk',
        riskColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
        expectedVol: '28% - 38% Annualized',
        targetSharpe: 1.48,
        description: 'Prioritizes proven institutional macro assets with deep global liquidity, mitigating market-wide drawdown risk with a stable reserve cushion.',
        allocations: [
            { symbol: 'BTC', name: 'Bitcoin', category: 'STORE_OF_VALUE', targetPct: 70, color: '#f59e0b' },
            { symbol: 'ETH', name: 'Ethereum', category: 'LAYER_1', targetPct: 20, color: '#6366f1' },
            { symbol: 'USDT', name: 'Tether / Stablecoins', category: 'STABLECOIN', targetPct: 10, color: '#10b981' }
        ]
    },
    MODERATE: {
        id: 'MODERATE',
        title: 'Institutional Balanced (Moderate)',
        tagline: 'Optimal risk-adjusted Sharpe ratio across core digital infrastructure',
        riskBadge: 'Balanced Benchmark',
        riskColor: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
        expectedVol: '42% - 55% Annualized',
        targetSharpe: 1.85,
        description: 'The industry-standard multi-asset allocation balancing blue-chip digital stores with high-throughput smart contract protocols and infrastructure.',
        allocations: [
            { symbol: 'BTC', name: 'Bitcoin', category: 'STORE_OF_VALUE', targetPct: 45, color: '#f59e0b' },
            { symbol: 'ETH', name: 'Ethereum', category: 'LAYER_1', targetPct: 30, color: '#6366f1' },
            { symbol: 'SOL', name: 'Solana', category: 'LAYER_1', targetPct: 15, color: '#14f195' },
            { symbol: 'LINK', name: 'Chainlink & DeFi', category: 'DEFI_ORACLE', targetPct: 10, color: '#38bdf8' }
        ]
    },
    AGGRESSIVE: {
        id: 'AGGRESSIVE',
        title: 'High Growth Alpha (Aggressive)',
        tagline: 'Maximum market beta outperformance targeting emerging blockchain ecosystems',
        riskBadge: 'High Beta Alpha',
        riskColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
        expectedVol: '62% - 85% Annualized',
        targetSharpe: 2.12,
        description: 'High-conviction allocation targeting aggressive capital expansion, heavily overweighting next-gen Layer 1 throughput chains and decentralized utility tokens.',
        allocations: [
            { symbol: 'BTC', name: 'Bitcoin', category: 'STORE_OF_VALUE', targetPct: 30, color: '#f59e0b' },
            { symbol: 'ETH', name: 'Ethereum', category: 'LAYER_1', targetPct: 25, color: '#6366f1' },
            { symbol: 'SOL', name: 'Solana', category: 'LAYER_1', targetPct: 25, color: '#14f195' },
            { symbol: 'AVAX', name: 'Avalanche / BNB', category: 'LAYER_1', targetPct: 10, color: '#ef4444' },
            { symbol: 'LINK', name: 'DeFi Alpha Baskets', category: 'DEFI_ORACLE', targetPct: 10, color: '#a855f7' }
        ]
    },
    WEB3_DEFI: {
        id: 'WEB3_DEFI',
        title: 'DeFi & Web3 Native Ecosystem',
        tagline: 'Smart-contract network cash flows and decentralized protocol revenue',
        riskBadge: 'Dynamic Yield',
        riskColor: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
        expectedVol: '58% - 78% Annualized',
        targetSharpe: 1.96,
        description: 'Deeply focused on protocol fee generation, on-chain liquidity primitives, and ecosystem network expansion over passive macro holding.',
        allocations: [
            { symbol: 'ETH', name: 'Ethereum', category: 'LAYER_1', targetPct: 35, color: '#6366f1' },
            { symbol: 'SOL', name: 'Solana', category: 'LAYER_1', targetPct: 25, color: '#14f195' },
            { symbol: 'BTC', name: 'Bitcoin', category: 'STORE_OF_VALUE', targetPct: 20, color: '#f59e0b' },
            { symbol: 'UNI', name: 'Uniswap / Aave', category: 'DEFI_ORACLE', targetPct: 10, color: '#ec4899' },
            { symbol: 'LINK', name: 'Chainlink Oracles', category: 'DEFI_ORACLE', targetPct: 10, color: '#0ea5e9' }
        ]
    }
};

interface PortfolioDiversificationAnalysisProps {
    cryptoHoldings?: CryptoHolding[];
    cryptoAssets?: CryptoAsset[];
    onRebalanceToModel?: (targetAllocations: { symbol: string; targetPct: number }[]) => void;
    className?: string;
}

export const PortfolioDiversificationAnalysis: React.FC<PortfolioDiversificationAnalysisProps> = ({
    cryptoHoldings = [],
    cryptoAssets = [],
    onRebalanceToModel,
    className = ''
}) => {
    const { formatCurrency } = useCurrency();
    const [selectedTolerance, setSelectedTolerance] = useState<RiskToleranceLevel>('MODERATE');
    const [viewMode, setViewMode] = useState<'VISUAL' | 'METRICS'>('VISUAL');

    // Calculate current user crypto asset valuation and allocation weights
    const { totalValuation, userAssetAllocations, topConcentratedAsset } = useMemo(() => {
        let total = 0;
        const assetMap = new Map<string, { symbol: string; name: string; value: number; amount: number; price: number }>();

        // Populate with live assets
        cryptoAssets.forEach(a => {
            assetMap.set(a.symbol.toUpperCase(), {
                symbol: a.symbol.toUpperCase(),
                name: a.name,
                value: 0,
                amount: 0,
                price: a.price
            });
        });

        // Sum user holdings
        cryptoHoldings.forEach(h => {
            const asset = cryptoAssets.find(a => a.id.toLowerCase() === h.assetId.toLowerCase() || a.symbol.toLowerCase() === h.assetId.toLowerCase());
            if (asset) {
                const sym = asset.symbol.toUpperCase();
                const currentVal = h.amount * asset.price;
                total += currentVal;

                const existing = assetMap.get(sym);
                if (existing) {
                    existing.value += currentVal;
                    existing.amount += h.amount;
                } else {
                    assetMap.set(sym, {
                        symbol: sym,
                        name: asset.name,
                        value: currentVal,
                        amount: h.amount,
                        price: asset.price
                    });
                }
            }
        });

        // If user has zero balance, provide baseline demo representation for preview
        const effectiveTotal = total > 0 ? total : 250000;

        const allocations = Array.from(assetMap.values()).map(item => {
            const rawVal = total > 0 ? item.value : (
                item.symbol === 'BTC' ? 145000 :
                item.symbol === 'ETH' ? 70000 :
                item.symbol === 'SOL' ? 25000 :
                item.symbol === 'USDT' ? 10000 : 0
            );
            const pct = effectiveTotal > 0 ? (rawVal / effectiveTotal) * 100 : 0;
            return {
                ...item,
                value: rawVal,
                currentPct: pct
            };
        }).sort((a, b) => b.value - a.value);

        const topAsset = allocations[0] || { symbol: 'BTC', currentPct: 58 };

        return {
            totalValuation: effectiveTotal,
            userAssetAllocations: allocations,
            topConcentratedAsset: topAsset
        };
    }, [cryptoHoldings, cryptoAssets]);

    const activeModel = INDUSTRY_MODELS[selectedTolerance];

    // Compute comparative drift analysis
    const comparativeAnalysis = useMemo(() => {
        // Collect all symbols in either current or model
        const symbolSet = new Set<string>();
        activeModel.allocations.forEach(a => symbolSet.add(a.symbol));
        userAssetAllocations.filter(a => a.currentPct > 0.5).forEach(a => symbolSet.add(a.symbol));

        const comparison = Array.from(symbolSet).map(sym => {
            const userAlloc = userAssetAllocations.find(a => a.symbol === sym);
            const modelAlloc = activeModel.allocations.find(a => a.symbol === sym);

            const currentPct = userAlloc ? userAlloc.currentPct : 0;
            const targetPct = modelAlloc ? modelAlloc.targetPct : 0;
            const driftPct = currentPct - targetPct; // positive = overweight, negative = underweight

            const asset = cryptoAssets.find(a => a.symbol.toUpperCase() === sym);
            const name = asset ? asset.name : (modelAlloc ? modelAlloc.name : sym);
            const color = modelAlloc ? modelAlloc.color : '#94a3b8';

            let status: 'OPTIMAL' | 'OVERWEIGHT' | 'UNDERWEIGHT' = 'OPTIMAL';
            if (driftPct > 3) status = 'OVERWEIGHT';
            else if (driftPct < -3) status = 'UNDERWEIGHT';

            return {
                symbol: sym,
                name,
                currentPct,
                targetPct,
                driftPct,
                currentVal: (currentPct / 100) * totalValuation,
                targetVal: (targetPct / 100) * totalValuation,
                driftVal: (driftPct / 100) * totalValuation,
                color,
                status
            };
        }).sort((a, b) => Math.abs(b.driftPct) - Math.abs(a.driftPct));

        // Diversification Health Score (0 - 100)
        // Calculated based on: Total absolute drift from model and Herfindahl index
        let sumAbsDrift = 0;
        comparison.forEach(c => {
            sumAbsDrift += Math.abs(c.driftPct);
        });

        // Concentration penalty
        const maxConcentration = topConcentratedAsset.currentPct;
        const concentrationPenalty = maxConcentration > 60 ? (maxConcentration - 60) * 0.75 : 0;

        const rawScore = Math.max(10, Math.min(100, Math.round(100 - (sumAbsDrift * 0.6) - concentrationPenalty)));

        let scoreRating = 'Optimal Balance';
        let scoreColor = 'text-emerald-400';
        let scoreBg = 'bg-emerald-500/10 border-emerald-500/30';
        if (rawScore < 50) {
            scoreRating = 'High Concentration Risk';
            scoreColor = 'text-rose-400';
            scoreBg = 'bg-rose-500/10 border-rose-500/30';
        } else if (rawScore < 75) {
            scoreRating = 'Moderate Drift Variance';
            scoreColor = 'text-amber-400';
            scoreBg = 'bg-amber-500/10 border-amber-500/30';
        }

        return {
            items: comparison,
            healthScore: rawScore,
            scoreRating,
            scoreColor,
            scoreBg,
            maxDriftItem: comparison[0]
        };
    }, [activeModel, userAssetAllocations, totalValuation, cryptoAssets, topConcentratedAsset]);

    return (
        <div className={`bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-6 sm:p-10 shadow-2xl relative overflow-hidden group ${className}`}>
            {/* Ambient Ambient Cyber Background Glow */}
            <div className="absolute top-0 right-1/3 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[140px] pointer-events-none"></div>

            {/* Header */}
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10 mb-8">
                <div>
                    <div className="flex items-center gap-2.5 mb-2">
                        <span className="p-2 bg-primary/15 border border-primary/30 rounded-xl text-primary">
                            <PieChart className="w-5 h-5" />
                        </span>
                        <span className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">Institutional Risk Intelligence</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold border ${comparativeAnalysis.scoreBg} ${comparativeAnalysis.scoreColor}`}>
                            Diversification Score: {comparativeAnalysis.healthScore}/100
                        </span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase">
                        Portfolio Diversification Analysis
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-2xl font-light">
                        Cross-evaluating your current digital asset distribution against institutional risk-tolerance benchmarks and quantitative modern portfolio theory.
                    </p>
                </div>

                {/* Score Dial & Quick Stats */}
                <div className="flex items-center gap-3 shrink-0">
                    <div className="px-4 py-3 bg-slate-900/80 border border-white/10 rounded-2xl flex items-center gap-3">
                        <div className="text-right">
                            <span className="text-[9px] font-mono text-slate-400 uppercase block">Portfolio Health</span>
                            <span className={`text-sm font-black uppercase ${comparativeAnalysis.scoreColor}`}>
                                {comparativeAnalysis.scoreRating}
                            </span>
                        </div>
                        <div className="w-12 h-12 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-center font-mono text-base font-black text-white">
                            {comparativeAnalysis.healthScore}
                        </div>
                    </div>

                    <div className="flex p-1 bg-slate-900 rounded-xl border border-white/5">
                        <button
                            onClick={() => setViewMode('VISUAL')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                                viewMode === 'VISUAL'
                                    ? 'bg-primary text-slate-950 font-bold shadow'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            Visual Drift
                        </button>
                        <button
                            onClick={() => setViewMode('METRICS')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                                viewMode === 'METRICS'
                                    ? 'bg-primary text-slate-950 font-bold shadow'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            Risk Metrics
                        </button>
                    </div>
                </div>
            </div>

            {/* Risk Tolerance Model Selector */}
            <div className="relative z-10 mb-8">
                <div className="flex items-center justify-between mb-3">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                        <Compass className="w-3.5 h-3.5 text-primary" />
                        Select Industry-Standard Benchmark Model Portfolio:
                    </label>
                    <span className="text-[10px] font-mono text-slate-500">
                        Active Profile: <strong className="text-primary uppercase">{activeModel.title}</strong>
                    </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    {(Object.keys(INDUSTRY_MODELS) as RiskToleranceLevel[]).map(key => {
                        const model = INDUSTRY_MODELS[key];
                        const isSelected = selectedTolerance === key;

                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setSelectedTolerance(key)}
                                className={`p-4 rounded-2xl border text-left transition-all duration-300 cursor-pointer relative overflow-hidden ${
                                    isSelected
                                        ? 'bg-primary/15 border-primary shadow-[0_0_20px_rgba(14,197,242,0.15)] ring-1 ring-primary'
                                        : 'bg-slate-900/60 border-white/5 hover:border-white/15 text-slate-400 hover:text-white hover:bg-slate-900'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider border ${model.riskColor}`}>
                                        {model.riskBadge}
                                    </span>
                                    <span className="text-[9px] font-mono text-slate-400">
                                        Sharpe: {model.targetSharpe}
                                    </span>
                                </div>
                                <h4 className="text-xs font-black text-white uppercase tracking-tight mb-1">
                                    {model.title.split('(')[0]}
                                </h4>
                                <p className="text-[10px] text-slate-400 leading-snug line-clamp-2">
                                    {model.tagline}
                                </p>

                                {/* Target Composition Mini Bar */}
                                <div className="flex h-1.5 w-full rounded-full overflow-hidden mt-3 bg-slate-800">
                                    {model.allocations.map(a => (
                                        <div
                                            key={a.symbol}
                                            style={{ width: `${a.targetPct}%`, backgroundColor: a.color }}
                                            title={`${a.symbol}: ${a.targetPct}%`}
                                        />
                                    ))}
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Main Analytical View */}
            {viewMode === 'VISUAL' ? (
                <div className="relative z-10 space-y-6">
                    {/* Comparative Dual Distribution Bars */}
                    <div className="bg-slate-900/70 border border-white/5 rounded-3xl p-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                            <div>
                                <h4 className="text-sm font-black text-white uppercase tracking-tight flex items-center gap-2">
                                    <BarChart3 className="w-4 h-4 text-primary" />
                                    Current Allocation vs. {activeModel.title.split('(')[0]} Model
                                </h4>
                                <p className="text-[11px] text-slate-400">
                                    Visualizing proportional capital distribution and tracking drift against targeted risk parameters.
                                </p>
                            </div>
                            <div className="flex items-center gap-4 text-[10px] font-mono">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-3 rounded bg-primary"></div>
                                    <span className="text-slate-300">Your Current Portfolio</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-3 h-3 rounded bg-slate-600 border border-white/30"></div>
                                    <span className="text-slate-400">Benchmark Model Target</span>
                                </div>
                            </div>
                        </div>

                        {/* Comparative Stacked Bar Visualization */}
                        <div className="space-y-4 mb-6">
                            {/* User Current Bar */}
                            <div>
                                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1.5">
                                    <span>YOUR CURRENT PORTFOLIO ({formatCurrency(totalValuation)})</span>
                                    <span>100.0% Allocation</span>
                                </div>
                                <div className="h-6 w-full rounded-xl overflow-hidden flex bg-slate-950 border border-white/10 p-0.5">
                                    {comparativeAnalysis.items.filter(i => i.currentPct > 0).map(item => (
                                        <div
                                            key={item.symbol}
                                            style={{ width: `${Math.max(item.currentPct, 2)}%`, backgroundColor: item.color }}
                                            className="h-full relative group cursor-pointer transition-all hover:brightness-125 flex items-center justify-center"
                                        >
                                            {item.currentPct >= 8 && (
                                                <span className="text-[9px] font-black text-slate-950 font-mono drop-shadow-sm px-1 truncate">
                                                    {item.symbol} {item.currentPct.toFixed(0)}%
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Target Benchmark Model Bar */}
                            <div>
                                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1.5">
                                    <span>BENCHMARK TARGET: {activeModel.title.toUpperCase()}</span>
                                    <span>100.0% Target</span>
                                </div>
                                <div className="h-6 w-full rounded-xl overflow-hidden flex bg-slate-950 border border-white/10 p-0.5">
                                    {activeModel.allocations.map(item => (
                                        <div
                                            key={item.symbol}
                                            style={{ width: `${item.targetPct}%`, backgroundColor: item.color }}
                                            className="h-full relative group cursor-pointer transition-all hover:brightness-125 flex items-center justify-center opacity-75"
                                        >
                                            <span className="text-[9px] font-black text-slate-950 font-mono drop-shadow-sm px-1 truncate">
                                                {item.symbol} {item.targetPct}%
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Detailed Asset-Level Drift Matrix */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-white/10 text-[9px] font-black uppercase text-slate-400 font-mono tracking-wider">
                                        <th className="py-3 px-3">Digital Asset</th>
                                        <th className="py-3 px-3 text-right">Current Weight</th>
                                        <th className="py-3 px-3 text-right">Target Weight</th>
                                        <th className="py-3 px-3 text-right">Net Drift</th>
                                        <th className="py-3 px-3 text-right">Value Delta</th>
                                        <th className="py-3 px-3 text-center">Portfolio Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 text-xs font-mono">
                                    {comparativeAnalysis.items.map(item => {
                                        const isOver = item.driftPct > 0;
                                        const isBalanced = Math.abs(item.driftPct) <= 3;

                                        return (
                                            <tr key={item.symbol} className="hover:bg-slate-800/40 transition-colors">
                                                <td className="py-3 px-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <div
                                                            className="w-3 h-3 rounded-full shrink-0"
                                                            style={{ backgroundColor: item.color }}
                                                        ></div>
                                                        <div>
                                                            <span className="font-black text-white">{item.symbol}</span>
                                                            <span className="text-[10px] text-slate-400 ml-2 hidden sm:inline">{item.name}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 text-right font-bold text-white">
                                                    {item.currentPct.toFixed(1)}%
                                                    <span className="text-[10px] text-slate-400 block font-normal">
                                                        {formatCurrency(item.currentVal)}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 text-right font-bold text-slate-300">
                                                    {item.targetPct.toFixed(1)}%
                                                    <span className="text-[10px] text-slate-500 block font-normal">
                                                        {formatCurrency(item.targetVal)}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 text-right font-black">
                                                    <span className={`${
                                                        isBalanced 
                                                            ? 'text-emerald-400' 
                                                            : isOver ? 'text-amber-400' : 'text-sky-400'
                                                    }`}>
                                                        {isOver ? '+' : ''}{item.driftPct.toFixed(1)}%
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 text-right font-bold text-slate-300">
                                                    <span className={isOver ? 'text-amber-300' : 'text-sky-300'}>
                                                        {item.driftVal >= 0 ? '+' : '-'}{formatCurrency(Math.abs(item.driftVal))}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 text-center">
                                                    {isBalanced ? (
                                                        <span className="px-2.5 py-1 rounded-md text-[8px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1">
                                                            <CheckCircle2 className="w-2.5 h-2.5" />
                                                            Aligned
                                                        </span>
                                                    ) : isOver ? (
                                                        <span className="px-2.5 py-1 rounded-md text-[8px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-flex items-center gap-1">
                                                            <AlertTriangle className="w-2.5 h-2.5" />
                                                            Overweight (Trim)
                                                        </span>
                                                    ) : (
                                                        <span className="px-2.5 py-1 rounded-md text-[8px] font-black uppercase tracking-wider bg-sky-500/20 text-sky-300 border border-sky-500/30 inline-flex items-center gap-1">
                                                            <TrendingUp className="w-2.5 h-2.5" />
                                                            Underweight (Accumulate)
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : (
                /* Institutional Quantitative Risk Metrics */
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-6 bg-slate-900/80 border border-white/5 rounded-2xl">
                        <div className="flex items-center gap-2 text-primary mb-3">
                            <Scale className="w-5 h-5" />
                            <h4 className="text-xs font-black uppercase tracking-wider text-white">Concentration Exposure</h4>
                        </div>
                        <div className="text-2xl font-black font-mono text-white mb-1">
                            {topConcentratedAsset.symbol}: {topConcentratedAsset.currentPct.toFixed(1)}%
                        </div>
                        <p className="text-[11px] text-slate-400">
                            {topConcentratedAsset.currentPct > 60
                                ? 'Single-asset concentration exceeds recommended 50% threshold. Higher downside vulnerability during asset drawdowns.'
                                : 'Well-distributed single-asset cap. No single token represents a systemic liquidation hazard.'}
                        </p>
                    </div>

                    <div className="p-6 bg-slate-900/80 border border-white/5 rounded-2xl">
                        <div className="flex items-center gap-2 text-emerald-400 mb-3">
                            <Shield className="w-5 h-5" />
                            <h4 className="text-xs font-black uppercase tracking-wider text-white">Projected Volatility</h4>
                        </div>
                        <div className="text-2xl font-black font-mono text-emerald-400 mb-1">
                            {activeModel.expectedVol.split(' ')[0]}
                        </div>
                        <p className="text-[11px] text-slate-400">
                            Annualized historical volatility expected under the {activeModel.title.split('(')[0]} parameters with standard deviation bands.
                        </p>
                    </div>

                    <div className="p-6 bg-slate-900/80 border border-white/5 rounded-2xl">
                        <div className="flex items-center gap-2 text-amber-400 mb-3">
                            <Zap className="w-5 h-5" />
                            <h4 className="text-xs font-black uppercase tracking-wider text-white">Target Sharpe Ratio</h4>
                        </div>
                        <div className="text-2xl font-black font-mono text-amber-400 mb-1">
                            {activeModel.targetSharpe}
                        </div>
                        <p className="text-[11px] text-slate-400">
                            Expected excess return generated per unit of systemic volatility over the risk-free cash baseline.
                        </p>
                    </div>
                </div>
            )}

            {/* Smart Rebalancing Action Footprint */}
            <div className="relative z-10 mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/20 rounded-xl text-primary">
                        <Info className="w-4 h-4" />
                    </div>
                    <p className="text-xs text-slate-300 font-medium">
                        Rebalancing to the <strong className="text-white">{activeModel.title}</strong> will optimize portfolio variance and align allocations with your selected risk appetite.
                    </p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    {onRebalanceToModel && (
                        <button
                            onClick={() => {
                                onRebalanceToModel(activeModel.allocations.map(a => ({
                                    symbol: a.symbol,
                                    targetPct: a.targetPct
                                })));
                            }}
                            className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
                        >
                            <ArrowRightLeft className="w-4 h-4 stroke-[2.5]" />
                            <span>Rebalance to {activeModel.title.split('(')[0]}</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
