import React, { useState, useMemo, useEffect } from 'react';
import { CryptoAsset, CryptoHolding } from '../types';
import {
    Calculator,
    Sparkles,
    TrendingUp,
    DollarSign,
    Clock,
    Lock,
    Unlock,
    ArrowRight,
    ShieldCheck,
    RefreshCw,
    Zap,
    Sliders,
    ChevronDown,
    CheckCircle2,
    AlertCircle,
    Percent,
    Flame,
    ArrowUpRight,
    Wallet
} from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';

interface InteractiveStakingCalculatorWidgetProps {
    holdings: CryptoHolding[];
    cryptoAssets: CryptoAsset[];
    onStake?: (assetId: string, amount: number, apr: number, lockupDays?: number) => boolean;
    onOpenStakingHub?: () => void;
    initialAssetId?: string;
    className?: string;
}

export interface LockupTier {
    id: string;
    days: number;
    label: string;
    desc: string;
    bonusApr: number;
    badge?: string;
}

const DEFAULT_LOCKUP_TIERS: LockupTier[] = [
    { id: 'flex', days: 0, label: 'Flexible', desc: 'Instant Unstake', bonusApr: 0.0 },
    { id: '30d', days: 30, label: '30 Days', desc: '1 Month', bonusApr: 0.85 },
    { id: '60d', days: 60, label: '60 Days', desc: '2 Months', bonusApr: 1.65 },
    { id: '90d', days: 90, label: '90 Days', desc: '3 Months', bonusApr: 2.75, badge: 'POPULAR' },
    { id: '180d', days: 180, label: '180 Days', desc: '6 Months', bonusApr: 4.80 },
    { id: '365d', days: 365, label: '365 Days', desc: '1 Year', bonusApr: 7.50, badge: 'MAX APY' },
];

const DEFAULT_BASE_APRS: Record<string, number> = {
    eth: 5.2,
    sol: 7.8,
    dot: 11.5,
    avax: 6.8,
    ada: 4.5,
    link: 5.0,
    bnb: 4.8,
    trx: 5.5,
    usdt: 8.5,
    usdc: 8.2,
    btc: 3.5,
    xrp: 4.0,
    doge: 3.0,
};

export const InteractiveStakingCalculatorWidget: React.FC<InteractiveStakingCalculatorWidgetProps> = ({
    holdings,
    cryptoAssets,
    onStake,
    onOpenStakingHub,
    initialAssetId = 'eth',
    className = ''
}) => {
    const { formatCurrency } = useCurrency();

    // Selected Asset State
    const [selectedAssetId, setSelectedAssetId] = useState<string>(initialAssetId);
    const [isAssetDropdownOpen, setIsAssetDropdownOpen] = useState(false);

    // Staking Principal Inputs
    const [tokenAmountInput, setTokenAmountInput] = useState<string>('2.5');
    const [inputMode, setInputMode] = useState<'TOKEN' | 'USD'>('TOKEN');

    // Lockup Duration State
    const [selectedLockupDays, setSelectedLockupDays] = useState<number>(90);
    const [customDaysSlider, setCustomDaysSlider] = useState<number>(90);

    // APR Customizer State
    const [customAprOffset, setCustomAprOffset] = useState<number>(0);
    const [isCustomAprOpen, setIsCustomAprOpen] = useState<boolean>(false);

    // Compounding & Payout Frequency
    const [compoundingFrequency, setCompoundingFrequency] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'MATURITY'>('DAILY');
    const [futurePriceProjectPct, setFuturePriceProjectPct] = useState<number>(0); // 0%, +25%, +50%, +100%

    // Staking Action Feedback State
    const [isExecutingStake, setIsExecutingStake] = useState<boolean>(false);
    const [stakeSuccessMsg, setStakeSuccessMsg] = useState<string | null>(null);
    const [stakeErrorMsg, setStakeErrorMsg] = useState<string | null>(null);

    // Synchronize initialAssetId if changed externally
    useEffect(() => {
        if (initialAssetId) {
            setSelectedAssetId(initialAssetId);
        }
    }, [initialAssetId]);

    // Active Asset & Holding Reference
    const activeAsset = useMemo(() => {
        return cryptoAssets.find(a => a.id === selectedAssetId) || cryptoAssets[0] || {
            id: 'eth',
            name: 'Ethereum',
            symbol: 'ETH',
            price: 2600,
            icon: Sparkles
        };
    }, [cryptoAssets, selectedAssetId]);

    const activeHolding = useMemo(() => {
        return holdings.find(h => h.assetId === selectedAssetId);
    }, [holdings, selectedAssetId]);

    const liquidBalance = useMemo(() => {
        if (!activeHolding) return 0;
        return Math.max(0, activeHolding.amount - (activeHolding.stakedAmount || 0));
    }, [activeHolding]);

    const assetPrice = activeAsset.price > 0 ? activeAsset.price : 1;

    // Base Protocol APR
    const baseApr = useMemo(() => {
        return DEFAULT_BASE_APRS[selectedAssetId] || 5.0;
    }, [selectedAssetId]);

    // Dynamic Bonus APR calculation based on days (scaled up to +7.5% at 365d)
    const bonusApr = useMemo(() => {
        if (selectedLockupDays <= 0) return 0;
        // Exponential scaling for longer commitment
        const ratio = selectedLockupDays / 365;
        return Number((Math.pow(ratio, 0.85) * 7.50).toFixed(2));
    }, [selectedLockupDays]);

    // Effective APR before compounding
    const effectiveApr = useMemo(() => {
        return Math.max(0.5, Number((baseApr + bonusApr + customAprOffset).toFixed(2)));
    }, [baseApr, bonusApr, customAprOffset]);

    // Convert Token Amount <-> Numeric
    const tokenAmount = useMemo(() => {
        const parsed = parseFloat(tokenAmountInput);
        return isNaN(parsed) || parsed < 0 ? 0 : parsed;
    }, [tokenAmountInput]);

    const principalUsd = tokenAmount * assetPrice;

    // APY Compounding Multiplier Calculation
    const effectiveApy = useMemo(() => {
        const r = effectiveApr / 100;
        let n = 365; // Daily
        if (compoundingFrequency === 'WEEKLY') n = 52;
        if (compoundingFrequency === 'MONTHLY') n = 12;
        if (compoundingFrequency === 'MATURITY') {
            return effectiveApr;
        }
        // Formula: APY = (1 + r/n)^n - 1
        const apy = (Math.pow(1 + r / n, n) - 1) * 100;
        return Number(apy.toFixed(2));
    }, [effectiveApr, compoundingFrequency]);

    // Projected Earnings Calculations
    const projections = useMemo(() => {
        const days = selectedLockupDays <= 0 ? 30 : selectedLockupDays; // Default 30d if flexible
        const yearFraction = days / 365;

        let rewardTokens = 0;
        if (compoundingFrequency === 'MATURITY') {
            rewardTokens = tokenAmount * (effectiveApr / 100) * yearFraction;
        } else {
            let n = 365;
            if (compoundingFrequency === 'WEEKLY') n = 52;
            if (compoundingFrequency === 'MONTHLY') n = 12;
            const periodN = n * yearFraction;
            rewardTokens = tokenAmount * (Math.pow(1 + (effectiveApr / 100) / n, periodN) - 1);
        }

        const projectedAssetPrice = assetPrice * (1 + futurePriceProjectPct / 100);
        const rewardUsd = rewardTokens * projectedAssetPrice;
        const totalPayoutTokens = tokenAmount + rewardTokens;
        const totalPayoutUsd = totalPayoutTokens * projectedAssetPrice;

        // Daily & Monthly averages
        const dailyTokens = (tokenAmount * (effectiveApr / 100)) / 365;
        const dailyUsd = dailyTokens * projectedAssetPrice;
        const monthlyTokens = dailyTokens * 30.416;
        const monthlyUsd = dailyUsd * 30.416;

        const unlockTimestamp = selectedLockupDays === 0
            ? 'Flexible • Instant Exit'
            : new Date(Date.now() + selectedLockupDays * 86400000).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });

        return {
            days,
            rewardTokens,
            rewardUsd,
            totalPayoutTokens,
            totalPayoutUsd,
            dailyTokens,
            dailyUsd,
            monthlyTokens,
            monthlyUsd,
            projectedAssetPrice,
            unlockTimestamp
        };
    }, [tokenAmount, effectiveApr, selectedLockupDays, compoundingFrequency, assetPrice, futurePriceProjectPct]);

    // Handle Quick Percentage
    const handleSetPct = (pct: number) => {
        if (liquidBalance <= 0) {
            setTokenAmountInput('0');
            return;
        }
        const val = liquidBalance * pct;
        setTokenAmountInput(val >= 1 ? val.toFixed(4) : val.toFixed(6));
        setStakeErrorMsg(null);
    };

    // Handle Preset USD Principal
    const handleSetUsdPreset = (usd: number) => {
        const tokens = usd / assetPrice;
        setTokenAmountInput(tokens >= 1 ? tokens.toFixed(4) : tokens.toFixed(6));
        setStakeErrorMsg(null);
    };

    // Handle Direct One-Click Stake Execution
    const handleExecuteStake = () => {
        setStakeSuccessMsg(null);
        setStakeErrorMsg(null);

        if (tokenAmount <= 0) {
            setStakeErrorMsg('Please enter a valid staking amount.');
            return;
        }

        if (liquidBalance > 0 && tokenAmount > liquidBalance) {
            setStakeErrorMsg(`Amount exceeds your available liquid balance of ${liquidBalance.toFixed(4)} ${activeAsset.symbol}.`);
            return;
        }

        setIsExecutingStake(true);
        setTimeout(() => {
            let success = false;
            if (onStake) {
                success = onStake(selectedAssetId, tokenAmount, effectiveApy, selectedLockupDays);
            } else {
                success = true;
            }

            if (success) {
                setStakeSuccessMsg(`Successfully committed ${tokenAmount.toFixed(4)} ${activeAsset.symbol} to ${selectedLockupDays === 0 ? 'Flexible' : `${selectedLockupDays}-Day`} Staking at ${effectiveApy}% APY!`);
            } else {
                setStakeErrorMsg('Unable to execute staking transaction. Please check ledger balance.');
            }
            setIsExecutingStake(false);
        }, 600);
    };

    return (
        <div className={`bg-[#0a0f1d] border border-indigo-500/30 rounded-[2.5rem] p-6 sm:p-7 shadow-2xl relative overflow-hidden group text-white ${className}`}>
            {/* Ambient Background Radial Glow */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-600/10 rounded-full blur-[90px] pointer-events-none group-hover:bg-indigo-600/15 transition-all duration-700" />
            <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-amber-500/10 rounded-full blur-[90px] pointer-events-none" />

            {/* Header */}
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4 mb-6 pb-5 border-b border-white/10">
                <div className="flex items-center gap-3.5">
                    <div className="p-3 bg-gradient-to-br from-indigo-500 to-amber-500 rounded-2xl text-slate-950 shadow-lg shadow-indigo-500/25">
                        <Calculator className="w-6 h-6" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-amber-400">
                                Institutional Yield Modeler
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                                Real-Time APR
                            </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight font-sans">
                            Interactive Staking Calculator
                        </h3>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            setTokenAmountInput('2.5');
                            setSelectedLockupDays(90);
                            setCustomDaysSlider(90);
                            setCustomAprOffset(0);
                            setCompoundingFrequency('DAILY');
                            setFuturePriceProjectPct(0);
                            setStakeSuccessMsg(null);
                            setStakeErrorMsg(null);
                        }}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer border border-white/5"
                        title="Reset Calculator to Baseline"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    {onOpenStakingHub && (
                        <button
                            type="button"
                            onClick={onOpenStakingHub}
                            className="px-3.5 py-2 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 hover:text-white text-[11px] font-bold uppercase tracking-wider transition-all border border-indigo-500/40 cursor-pointer flex items-center gap-1.5"
                        >
                            <span>Staking Hub</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {/* Notifications / Feedback */}
            {stakeSuccessMsg && (
                <div className="relative z-10 mb-5 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold flex items-center gap-2 shadow-lg animate-fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{stakeSuccessMsg}</span>
                </div>
            )}
            {stakeErrorMsg && (
                <div className="relative z-10 mb-5 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-mono font-bold flex items-center gap-2 shadow-lg animate-fade-in">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{stakeErrorMsg}</span>
                </div>
            )}

            {/* SECTION 1: ASSET SELECTION & BALANCE MAPPING */}
            <div className="relative z-10 space-y-4 mb-6">
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <span>1. Select Staking Asset</span>
                            <span className="text-[9px] text-amber-400 font-mono">({activeAsset.symbol})</span>
                        </label>
                        <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                            <Wallet className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Liquid:</span>
                            <span className="font-bold text-white">
                                {liquidBalance > 0 ? `${liquidBalance.toFixed(4)} ${activeAsset.symbol}` : `0.00 ${activeAsset.symbol}`}
                            </span>
                        </div>
                    </div>

                    {/* Asset Quick Pills Selector */}
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {cryptoAssets.slice(0, 6).map((asset) => {
                            const isSelected = asset.id === selectedAssetId;
                            const assetBaseApr = DEFAULT_BASE_APRS[asset.id] || 5.0;
                            return (
                                <button
                                    key={asset.id}
                                    type="button"
                                    onClick={() => {
                                        setSelectedAssetId(asset.id);
                                        setStakeSuccessMsg(null);
                                        setStakeErrorMsg(null);
                                    }}
                                    className={`p-2.5 rounded-2xl border transition-all text-left cursor-pointer flex flex-col justify-between ${
                                        isSelected
                                            ? 'bg-gradient-to-br from-indigo-600/40 to-slate-900 border-indigo-400 text-white shadow-lg shadow-indigo-600/20'
                                            : 'bg-slate-900/60 border-white/5 hover:border-white/20 text-slate-400 hover:text-white'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-black text-xs uppercase">{asset.symbol}</span>
                                        <span className="text-[9px] font-mono font-bold text-emerald-400">+{assetBaseApr}%</span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-mono mt-1 truncate">
                                        ${asset.price.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* SECTION 2: PRINCIPAL INPUT & SHORTCUTS */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            2. Staking Amount
                        </label>
                        <div className="flex items-center gap-1">
                            <span className="text-[10px] font-mono text-slate-400 mr-1.5">
                                ≈ {formatCurrency(principalUsd)} USD
                            </span>
                            <div className="flex bg-slate-900 p-0.5 rounded-lg border border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setInputMode('TOKEN')}
                                    className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                                        inputMode === 'TOKEN' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                                    }`}
                                >
                                    {activeAsset.symbol}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setInputMode('USD')}
                                    className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                                        inputMode === 'USD' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                                    }`}
                                >
                                    USD
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="relative">
                        <input
                            type="number"
                            min="0"
                            step="any"
                            value={inputMode === 'TOKEN' ? tokenAmountInput : (tokenAmount * assetPrice).toFixed(2)}
                            onChange={(e) => {
                                const val = e.target.value;
                                if (inputMode === 'TOKEN') {
                                    setTokenAmountInput(val);
                                } else {
                                    const usdNum = parseFloat(val) || 0;
                                    setTokenAmountInput((usdNum / assetPrice).toFixed(6));
                                }
                                setStakeErrorMsg(null);
                            }}
                            placeholder={`0.00 ${activeAsset.symbol}`}
                            className="w-full px-4 py-3 bg-slate-950/90 border border-white/10 focus:border-indigo-400 rounded-2xl font-mono text-base font-black text-white focus:outline-none transition-all placeholder:text-slate-600 shadow-inner"
                        />
                        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                            <span className="text-xs font-mono font-bold text-indigo-400">
                                {inputMode === 'TOKEN' ? activeAsset.symbol : 'USD'}
                            </span>
                        </div>
                    </div>

                    {/* Quick Percentage & Dollar Presets */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                        <div className="flex items-center gap-1.5">
                            {[0.25, 0.50, 0.75, 1.0].map((pct) => (
                                <button
                                    key={pct}
                                    type="button"
                                    onClick={() => handleSetPct(pct)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 hover:border-indigo-400 text-slate-300 hover:text-white text-[10px] font-mono font-bold transition-all cursor-pointer"
                                >
                                    {pct === 1.0 ? 'MAX' : `${pct * 100}%`}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center gap-1.5">
                            {[1000, 5000, 10000].map((presetUsd) => (
                                <button
                                    key={presetUsd}
                                    type="button"
                                    onClick={() => handleSetUsdPreset(presetUsd)}
                                    className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white text-[10px] font-mono transition-all cursor-pointer border border-white/5"
                                >
                                    ${(presetUsd / 1000).toFixed(0)}k
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* SECTION 3: LOCKUP DURATION SELECTION & SLIDER */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            <span>3. Lockup Duration</span>
                        </label>
                        <span className="text-xs font-mono font-black text-amber-400">
                            {selectedLockupDays === 0 ? 'Flexible • No Lockup' : `${selectedLockupDays} Days (+${bonusApr}% Bonus)`}
                        </span>
                    </div>

                    {/* Lockup Tier Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-3">
                        {DEFAULT_LOCKUP_TIERS.map((tier) => {
                            const isSelected = selectedLockupDays === tier.days;
                            return (
                                <button
                                    key={tier.id}
                                    type="button"
                                    onClick={() => {
                                        setSelectedLockupDays(tier.days);
                                        setCustomDaysSlider(tier.days);
                                    }}
                                    className={`p-2.5 rounded-2xl border transition-all text-center cursor-pointer relative ${
                                        isSelected
                                            ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-md shadow-amber-500/10'
                                            : 'bg-slate-900/60 border-white/5 hover:border-white/20 text-slate-400 hover:text-white'
                                    }`}
                                >
                                    {tier.badge && (
                                        <span className="absolute -top-1.5 right-1 px-1.5 py-0.2 rounded-full text-[7px] font-black bg-amber-500 text-slate-950 uppercase tracking-tighter shadow">
                                            {tier.badge}
                                        </span>
                                    )}
                                    <div className="text-xs font-black uppercase font-mono">{tier.label}</div>
                                    <div className="text-[9px] text-emerald-400 font-mono mt-0.5">
                                        {tier.bonusApr > 0 ? `+${tier.bonusApr}% APR` : 'Base APR'}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Fine-Tuning Days Slider */}
                    <div className="p-3 bg-slate-950/70 border border-white/5 rounded-2xl space-y-1.5">
                        <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                            <span>Flexible (0d)</span>
                            <span className="font-bold text-white">Custom: {selectedLockupDays} Days</span>
                            <span>Max Yield (365d)</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="365"
                            step="5"
                            value={selectedLockupDays}
                            onChange={(e) => setSelectedLockupDays(parseInt(e.target.value))}
                            className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                        />
                    </div>
                </div>

                {/* SECTION 4: APR / APY ADVANCED CUSTOMIZER (COLLAPSIBLE) */}
                <div className="border border-white/5 bg-slate-950/40 rounded-2xl p-3.5 space-y-3">
                    <button
                        type="button"
                        onClick={() => setIsCustomAprOpen(!isCustomAprOpen)}
                        className="w-full flex items-center justify-between text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                        <div className="flex items-center gap-2">
                            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Yield & Compounding Parameters</span>
                            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                                {effectiveApy}% APY Active
                            </span>
                        </div>
                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isCustomAprOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isCustomAprOpen && (
                        <div className="space-y-4 pt-3 border-t border-white/5 text-xs animate-fade-in">
                            {/* Compounding Frequency Selector */}
                            <div>
                                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1.5">
                                    Compounding Frequency
                                </label>
                                <div className="grid grid-cols-4 gap-2">
                                    {(['DAILY', 'WEEKLY', 'MONTHLY', 'MATURITY'] as const).map((freq) => (
                                        <button
                                            key={freq}
                                            type="button"
                                            onClick={() => setCompoundingFrequency(freq)}
                                            className={`py-1.5 text-[10px] font-mono rounded-xl border transition-all text-center ${
                                                compoundingFrequency === freq
                                                    ? 'bg-indigo-600 text-white border-indigo-400 font-bold shadow'
                                                    : 'bg-slate-900 border-white/5 text-slate-400 hover:text-white'
                                            }`}
                                        >
                                            {freq}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Custom APR Offset Slider */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-[10px] font-bold uppercase text-slate-400">
                                        Validator APR Offset
                                    </label>
                                    <span className="font-mono text-indigo-300 font-bold">
                                        {customAprOffset >= 0 ? `+${customAprOffset.toFixed(1)}%` : `${customAprOffset.toFixed(1)}%`}
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="-3.0"
                                    max="5.0"
                                    step="0.5"
                                    value={customAprOffset}
                                    onChange={(e) => setCustomAprOffset(parseFloat(e.target.value))}
                                    className="w-full accent-indigo-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                                />
                            </div>

                            {/* Future Bull Market Price Multiplier Simulation */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-[10px] font-bold uppercase text-slate-400">
                                        Bull-Run Price Scenario ({activeAsset.symbol})
                                    </label>
                                    <span className="font-mono text-emerald-400 font-bold">
                                        {futurePriceProjectPct === 0 ? 'Current Price' : `+${futurePriceProjectPct}% ($${projections.projectedAssetPrice.toFixed(2)})`}
                                    </span>
                                </div>
                                <div className="grid grid-cols-4 gap-1.5">
                                    {[0, 25, 50, 100].map((pct) => (
                                        <button
                                            key={pct}
                                            type="button"
                                            onClick={() => setFuturePriceProjectPct(pct)}
                                            className={`py-1 text-[10px] font-mono rounded-lg border transition-all ${
                                                futurePriceProjectPct === pct
                                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold'
                                                    : 'bg-slate-900 border-white/5 text-slate-400 hover:text-white'
                                            }`}
                                        >
                                            {pct === 0 ? 'Spot' : `+${pct}%`}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* SECTION 5: ESTIMATED EARNINGS SHOWCASE CARD */}
            <div className="relative z-10 p-5 rounded-2xl bg-gradient-to-br from-indigo-950/80 via-slate-950 to-slate-900 border border-indigo-500/30 shadow-2xl space-y-4 mb-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
                    <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-indigo-400">
                            Projected Staking Yield
                        </span>
                        <div className="text-xl sm:text-2xl font-black text-white flex items-baseline gap-2 mt-0.5">
                            <span className="text-emerald-400">
                                +{projections.rewardTokens.toFixed(4)} {activeAsset.symbol}
                            </span>
                            <span className="text-xs sm:text-sm font-mono text-slate-400 font-normal">
                                (≈ {formatCurrency(projections.rewardUsd)})
                            </span>
                        </div>
                    </div>

                    <div className="text-left sm:text-right">
                        <span className="text-[9px] font-mono uppercase text-slate-400 block">Net Annualized APY</span>
                        <span className="text-lg font-black text-amber-400 font-mono">
                            {effectiveApy}% APY
                        </span>
                    </div>
                </div>

                {/* Granular Payout Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
                    <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1">
                        <span className="text-[9px] uppercase text-slate-400 block">Daily Payout</span>
                        <div className="font-bold text-white">+{projections.dailyTokens.toFixed(5)} {activeAsset.symbol}</div>
                        <div className="text-[10px] text-slate-400">{formatCurrency(projections.dailyUsd)}/day</div>
                    </div>

                    <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1">
                        <span className="text-[9px] uppercase text-slate-400 block">Monthly Payout</span>
                        <div className="font-bold text-white">+{projections.monthlyTokens.toFixed(4)} {activeAsset.symbol}</div>
                        <div className="text-[10px] text-slate-400">{formatCurrency(projections.monthlyUsd)}/mo</div>
                    </div>

                    <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1">
                        <span className="text-[9px] uppercase text-slate-400 block">Total at Maturity</span>
                        <div className="font-black text-emerald-400">{projections.totalPayoutTokens.toFixed(4)} {activeAsset.symbol}</div>
                        <div className="text-[10px] text-slate-400">{formatCurrency(projections.totalPayoutUsd)}</div>
                    </div>

                    <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-1">
                        <span className="text-[9px] uppercase text-slate-400 block">Unlock Date</span>
                        <div className="font-bold text-amber-300 text-[11px] truncate">{projections.unlockTimestamp}</div>
                        <div className="text-[10px] text-slate-400">
                            {selectedLockupDays === 0 ? 'No Lock' : `${selectedLockupDays}d Term`}
                        </div>
                    </div>
                </div>

                {/* Visual Ratio Progress Bar: Principal vs Staking Rewards */}
                <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                        <span className="text-slate-400">
                            Principal: {tokenAmount.toFixed(4)} {activeAsset.symbol} ({formatCurrency(principalUsd)})
                        </span>
                        <span className="text-emerald-400 font-bold">
                            Yield: +{projections.rewardTokens.toFixed(4)} {activeAsset.symbol} (+{((projections.rewardTokens / (tokenAmount || 1)) * 100).toFixed(2)}%)
                        </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden flex border border-white/10 p-0.5">
                        <div
                            className="bg-indigo-500 rounded-full transition-all duration-500"
                            style={{
                                width: `${Math.max(10, Math.min(95, (tokenAmount / (projections.totalPayoutTokens || 1)) * 100))}%`
                            }}
                            title="Principal Allocation"
                        />
                        <div
                            className="bg-emerald-400 rounded-full transition-all duration-500"
                            style={{
                                width: `${Math.max(5, Math.min(90, (projections.rewardTokens / (projections.totalPayoutTokens || 1)) * 100))}%`
                            }}
                            title="Accrued Staking Yield"
                        />
                    </div>
                </div>
            </div>

            {/* SECTION 6: DIRECT CALL-TO-ACTION BUTTON */}
            <div className="relative z-10 flex flex-col sm:flex-row items-center gap-3">
                <button
                    type="button"
                    onClick={handleExecuteStake}
                    disabled={isExecutingStake || tokenAmount <= 0}
                    className="w-full sm:flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-600 to-indigo-600 hover:from-emerald-400 hover:to-indigo-500 text-slate-950 font-black text-xs uppercase tracking-wider transition-all duration-300 shadow-xl shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                >
                    <ShieldCheck className="w-4 h-4 text-slate-950" />
                    <span>
                        {isExecutingStake
                            ? 'Delegating to Insured Node...'
                            : `Stake ${tokenAmount.toFixed(4)} ${activeAsset.symbol} (${effectiveApy}% APY)`}
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-950" />
                </button>

                {onOpenStakingHub && (
                    <button
                        type="button"
                        onClick={onOpenStakingHub}
                        className="w-full sm:w-auto py-3.5 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                        <span>Advanced Hub</span>
                    </button>
                )}
            </div>

            {/* Footer Institutional Guarantee */}
            <div className="relative z-10 mt-5 pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-400 font-mono">
                <div className="flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>100% Slashing Protection Guaranteed</span>
                </div>
                <span>OCC / FINMA Compliant Tier-1 Custody</span>
            </div>
        </div>
    );
};
