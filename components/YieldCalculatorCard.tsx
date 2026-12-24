import React, { useState, useMemo, useEffect } from 'react';
import { CryptoAsset, CryptoHolding } from '../types';
import { Calculator, Sparkles, TrendingUp, DollarSign, ArrowRight, ShieldCheck, RefreshCw, Zap, Sliders } from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';
import { getActiveTradingPlan, TradingPlanStrategy, TRADING_PLAN_STRATEGIES, StrategyPlanId } from './TradingPlansModal';

interface YieldCalculatorCardProps {
    holdings: CryptoHolding[];
    cryptoAssets: CryptoAsset[];
    onStakeMore?: () => void;
    onOpenTradingPlans?: () => void;
    className?: string;
}

export const YieldCalculatorCard: React.FC<YieldCalculatorCardProps> = ({
    holdings,
    cryptoAssets,
    onStakeMore,
    onOpenTradingPlans,
    className = ''
}) => {
    const { formatCurrency } = useCurrency();
    const [activeTradingPlan, setActiveTradingPlan] = useState<TradingPlanStrategy>(() => getActiveTradingPlan());

    // Listen for trading plan updates across the app
    useEffect(() => {
        const handlePlanChange = (e: any) => {
            if (e?.detail?.plan) {
                setActiveTradingPlan(e.detail.plan);
            } else {
                setActiveTradingPlan(getActiveTradingPlan());
            }
        };

        window.addEventListener('fpb_crypto_trading_plan_changed', handlePlanChange);
        return () => window.removeEventListener('fpb_crypto_trading_plan_changed', handlePlanChange);
    }, []);

    // Calculate baseline staked assets and weighted APR
    const stakedSummary = useMemo(() => {
        let totalStakedUsd = 0;
        let weightedAprSum = 0;
        const stakedItems: { assetId: string; symbol: string; name: string; amount: number; usdValue: number; apr: number }[] = [];

        holdings.forEach(h => {
            const staked = h.stakedAmount || 0;
            if (staked > 0) {
                const asset = cryptoAssets.find(a => a.id === h.assetId);
                const price = asset ? asset.price : 1;
                const usdVal = staked * price;
                const apr = h.stakingApr || 12.0;
                totalStakedUsd += usdVal;
                weightedAprSum += usdVal * apr;
                stakedItems.push({
                    assetId: h.assetId,
                    symbol: asset?.symbol || h.assetId.toUpperCase(),
                    name: asset?.name || h.assetId.toUpperCase(),
                    amount: staked,
                    usdValue: usdVal,
                    apr
                });
            }
        });

        // Default baseline if no assets currently staked
        const baselinePrincipal = totalStakedUsd > 0 ? totalStakedUsd : 10000;
        const avgApr = totalStakedUsd > 0 ? weightedAprSum / totalStakedUsd : 12.0;
        const avgDailyRate = avgApr / 365;

        return {
            totalStakedUsd,
            baselinePrincipal,
            avgApr,
            avgDailyRate,
            stakedItems
        };
    }, [holdings, cryptoAssets]);

    // User State
    const [useCustomPrincipal, setUseCustomPrincipal] = useState<boolean>(false);
    const [customPrincipal, setCustomPrincipal] = useState<number>(stakedSummary.baselinePrincipal);
    const [dailyRatePercent, setDailyRatePercent] = useState<number>(stakedSummary.avgDailyRate);
    const [selectedAssetId, setSelectedAssetId] = useState<string>('ALL');
    const [compoundingMode, setCompoundingMode] = useState<'DAILY' | 'SIMPLE'>('DAILY');
    const [activeDuration, setActiveDuration] = useState<'1D' | '7D' | '30D' | '365D'>('30D');

    // Sync baseline when staked assets change if not in custom mode
    React.useEffect(() => {
        if (!useCustomPrincipal && stakedSummary.totalStakedUsd > 0) {
            setCustomPrincipal(stakedSummary.totalStakedUsd);
            setDailyRatePercent(stakedSummary.avgDailyRate);
        }
    }, [stakedSummary.totalStakedUsd, stakedSummary.avgDailyRate, useCustomPrincipal]);

    // Active Principal
    const activePrincipal = useCustomPrincipal ? customPrincipal : (stakedSummary.totalStakedUsd > 0 ? stakedSummary.totalStakedUsd : customPrincipal);

    // Rate calculations
    const effectiveDailyRate = dailyRatePercent / 100;
    const annualizedApr = dailyRatePercent * 365;

    // Projected Earnings Calculations
    const projections = useMemo(() => {
        const calculateGain = (days: number) => {
            if (compoundingMode === 'DAILY') {
                return activePrincipal * (Math.pow(1 + effectiveDailyRate, days) - 1);
            } else {
                return activePrincipal * effectiveDailyRate * days;
            }
        };

        const daily = calculateGain(1);
        const weekly = calculateGain(7);
        const monthly = calculateGain(30);
        const yearly = calculateGain(365);

        return {
            daily,
            weekly,
            monthly,
            yearly
        };
    }, [activePrincipal, effectiveDailyRate, compoundingMode]);

    // Selected asset token calculation
    const selectedAsset = useMemo(() => {
        if (selectedAssetId === 'ALL') return null;
        return cryptoAssets.find(a => a.id === selectedAssetId);
    }, [selectedAssetId, cryptoAssets]);

    const tokenYieldEstimates = useMemo(() => {
        if (!selectedAsset || selectedAsset.price <= 0) return null;
        return {
            daily: projections.daily / selectedAsset.price,
            monthly: projections.monthly / selectedAsset.price,
            yearly: projections.yearly / selectedAsset.price
        };
    }, [selectedAsset, projections]);

    return (
        <div className={`bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-6 shadow-2xl relative overflow-hidden group ${className}`}>
            {/* Ambient Background Glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-[80px] pointer-events-none group-hover:bg-amber-500/15 transition-all duration-700"></div>
            
            {/* Header */}
            <div className="relative z-10 flex items-start justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-500/15 border border-amber-500/30 rounded-2xl text-amber-400">
                        <Calculator className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-[9px] font-black uppercase tracking-[0.25em] text-amber-400">Yield Engine</span>
                            <span className="px-2 py-0.5 rounded-full text-[8px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                {annualizedApr.toFixed(2)}% APR
                            </span>
                        </div>
                        <h3 className="text-lg font-black text-white uppercase tracking-tight">Yield Calculator</h3>
                    </div>
                </div>

                <button
                    onClick={() => {
                        setUseCustomPrincipal(false);
                        setCustomPrincipal(stakedSummary.totalStakedUsd > 0 ? stakedSummary.totalStakedUsd : 10000);
                        setDailyRatePercent(stakedSummary.avgDailyRate);
                    }}
                    title="Reset to live staked assets baseline"
                    className="p-1.5 text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-700 rounded-xl transition-all cursor-pointer"
                >
                    <RefreshCw className="w-3.5 h-3.5" />
                </button>
            </div>

            {/* Principal Source Toggle & Input */}
            <div className="relative z-10 space-y-4 mb-6">
                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Staked Assets Base</label>
                        <div className="flex items-center gap-1.5 bg-slate-900 p-0.5 rounded-lg border border-white/5">
                            <button
                                type="button"
                                onClick={() => setUseCustomPrincipal(false)}
                                className={`px-2.5 py-1 text-[9px] font-black uppercase rounded-md transition-all ${
                                    !useCustomPrincipal
                                        ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                Current Staked
                            </button>
                            <button
                                type="button"
                                onClick={() => setUseCustomPrincipal(true)}
                                className={`px-2.5 py-1 text-[9px] font-black uppercase rounded-md transition-all ${
                                    useCustomPrincipal
                                        ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                Custom
                            </button>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 font-mono text-sm">
                            $
                        </div>
                        <input
                            type="number"
                            min="100"
                            max="10000000"
                            step="500"
                            disabled={!useCustomPrincipal}
                            value={Math.round(activePrincipal)}
                            onChange={(e) => setCustomPrincipal(Math.max(0, parseFloat(e.target.value) || 0))}
                            className={`w-full pl-8 pr-4 py-2.5 bg-slate-900/90 border rounded-xl font-mono text-sm font-black text-white focus:outline-none focus:ring-1 focus:ring-amber-400 transition-all ${
                                !useCustomPrincipal ? 'border-white/10 opacity-90 cursor-not-allowed' : 'border-amber-500/40'
                            }`}
                        />
                        {!useCustomPrincipal && stakedSummary.totalStakedUsd > 0 && (
                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                    Live Active Vault
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Average Daily Interest Rate Control */}
                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Avg Daily Interest Rate
                        </label>
                        <span className="font-mono text-xs font-black text-amber-400">
                            {dailyRatePercent.toFixed(3)}% / day
                        </span>
                    </div>

                    <div className="flex items-center gap-3">
                        <input
                            type="range"
                            min="0.005"
                            max="0.080"
                            step="0.001"
                            value={dailyRatePercent}
                            onChange={(e) => setDailyRatePercent(parseFloat(e.target.value))}
                            className="flex-1 accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                        />
                    </div>

                    {/* Quick rate presets */}
                    <div className="grid grid-cols-4 gap-1.5 mt-2">
                        {[
                            { label: '4.4% APR', rate: 0.012 },
                            { label: '7.3% APR', rate: 0.020 },
                            { label: '12.0% APR', rate: 0.0329 },
                            { label: '18.0% APR', rate: 0.0493 }
                        ].map((preset) => (
                            <button
                                key={preset.label}
                                onClick={() => setDailyRatePercent(preset.rate)}
                                className={`py-1 text-[9px] font-mono rounded-lg border transition-all text-center ${
                                    Math.abs(dailyRatePercent - preset.rate) < 0.002
                                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold'
                                        : 'bg-slate-900 border-white/5 text-slate-400 hover:text-white'
                                }`}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>

                    {/* Mapped Trading Plan Strategy Yield Adjustment Preset */}
                    <div className="mt-3 p-2.5 rounded-xl bg-slate-900/90 border border-primary/20 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="text-base">{activeTradingPlan.icon}</span>
                            <div>
                                <span className="text-[8px] font-mono uppercase text-slate-400 block">
                                    Active Trading Strategy Mapping
                                </span>
                                <span className="text-[10px] font-black text-primary uppercase">
                                    {activeTradingPlan.name} (+{activeTradingPlan.dailyYieldAdjustment}% / day)
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setDailyRatePercent(activeTradingPlan.dailyYieldAdjustment)}
                                className={`px-2 py-1 rounded text-[9px] font-mono font-bold uppercase transition-all ${
                                    Math.abs(dailyRatePercent - activeTradingPlan.dailyYieldAdjustment) < 0.01
                                        ? 'bg-emerald-500 text-slate-950 font-black'
                                        : 'bg-primary/20 text-primary hover:bg-primary hover:text-slate-950 border border-primary/30'
                                }`}
                                title="Apply active strategy's simulated daily yield rate to calculator"
                            >
                                {Math.abs(dailyRatePercent - activeTradingPlan.dailyYieldAdjustment) < 0.01 ? 'Applied' : 'Apply Rate'}
                            </button>
                            {onOpenTradingPlans && (
                                <button
                                    type="button"
                                    onClick={onOpenTradingPlans}
                                    className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white border border-white/5"
                                    title="Open Trading Plans Modal"
                                >
                                    <Sliders className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Compounding & Horizon Selection */}
                <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1">
                        <span className="text-[9px] uppercase font-bold text-slate-500">Method:</span>
                        <button
                            onClick={() => setCompoundingMode(compoundingMode === 'DAILY' ? 'SIMPLE' : 'DAILY')}
                            className="text-[9px] font-mono font-bold text-slate-300 hover:text-amber-400 underline underline-offset-2 transition-colors cursor-pointer"
                        >
                            {compoundingMode === 'DAILY' ? 'Daily Compounding' : 'Simple Rate'}
                        </button>
                    </div>

                    <div className="flex p-0.5 bg-slate-900 rounded-lg border border-white/5">
                        {(['1D', '7D', '30D', '365D'] as const).map(d => (
                            <button
                                key={d}
                                onClick={() => setActiveDuration(d)}
                                className={`px-2 py-0.5 text-[9px] font-mono font-black rounded ${
                                    activeDuration === d
                                        ? 'bg-slate-700 text-amber-400 shadow'
                                        : 'text-slate-500 hover:text-slate-300'
                                }`}
                            >
                                {d}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Projected Earnings Display Grid */}
            <div className="relative z-10 bg-gradient-to-br from-slate-900/90 to-slate-900/50 border border-white/10 rounded-2xl p-4 mb-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-3">
                    <div>
                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">
                            Estimated {activeDuration === '1D' ? 'Daily' : activeDuration === '7D' ? 'Weekly (7D)' : activeDuration === '30D' ? 'Monthly (30D)' : 'Annualized (365D)'} Yield
                        </span>
                        <span className="text-2xl font-black font-mono text-emerald-400">
                            +{formatCurrency(
                                activeDuration === '1D' ? projections.daily :
                                activeDuration === '7D' ? projections.weekly :
                                activeDuration === '30D' ? projections.monthly :
                                projections.yearly
                            )}
                        </span>
                    </div>
                    <div className="text-right">
                        <span className="text-[9px] font-mono text-slate-400 uppercase block">Yield Velocity</span>
                        <span className="text-xs font-mono font-black text-amber-300">
                            +{(( (activeDuration === '1D' ? projections.daily : activeDuration === '7D' ? projections.weekly : activeDuration === '30D' ? projections.monthly : projections.yearly) / (activePrincipal || 1) ) * 100).toFixed(2)}%
                        </span>
                    </div>
                </div>

                {/* 4-Period Matrix */}
                <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-slate-950/50 border border-white/5">
                        <span className="text-[8px] font-mono text-slate-400 uppercase block">1 Day</span>
                        <span className="text-xs font-mono font-bold text-white">+{formatCurrency(projections.daily)}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950/50 border border-white/5">
                        <span className="text-[8px] font-mono text-slate-400 uppercase block">7 Days</span>
                        <span className="text-xs font-mono font-bold text-white">+{formatCurrency(projections.weekly)}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950/50 border border-white/5">
                        <span className="text-[8px] font-mono text-slate-400 uppercase block">30 Days</span>
                        <span className="text-xs font-mono font-bold text-emerald-400">+{formatCurrency(projections.monthly)}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950/50 border border-white/5">
                        <span className="text-[8px] font-mono text-slate-400 uppercase block">1 Year</span>
                        <span className="text-xs font-mono font-bold text-amber-300">+{formatCurrency(projections.yearly)}</span>
                    </div>
                </div>
            </div>

            {/* Token Specific Breakdown Selector (if crypto assets available) */}
            <div className="relative z-10 flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-bold text-slate-400 uppercase">Token Projection:</span>
                    <select
                        value={selectedAssetId}
                        onChange={(e) => setSelectedAssetId(e.target.value)}
                        className="bg-slate-900 text-slate-300 text-[10px] font-mono font-bold px-2 py-1 rounded-lg border border-white/10 focus:outline-none focus:border-amber-400"
                    >
                        <option value="ALL">USD Valuation</option>
                        {cryptoAssets.map(a => (
                            <option key={a.id} value={a.id}>
                                {a.symbol} (${a.price.toLocaleString()})
                            </option>
                        ))}
                    </select>
                </div>

                {tokenYieldEstimates && selectedAsset && (
                    <span className="text-[10px] font-mono font-black text-amber-400">
                        ~{tokenYieldEstimates.monthly.toFixed(4)} {selectedAsset.symbol} / mo
                    </span>
                )}
            </div>

            {/* Quick Staking CTA button if provided */}
            {onStakeMore && (
                <div className="relative z-10 mt-5 pt-4 border-t border-white/5">
                    <button
                        onClick={onStakeMore}
                        className="w-full py-2.5 bg-gradient-to-r from-amber-500/20 to-indigo-600/20 hover:from-amber-500/30 hover:to-indigo-600/30 border border-amber-500/30 hover:border-amber-500/60 rounded-xl text-amber-300 hover:text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        <span>Allocate Staking Capital</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}
        </div>
    );
};
