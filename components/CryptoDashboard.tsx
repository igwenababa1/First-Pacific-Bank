import { CryptoWalletSignUpModal } from "./CryptoWalletSignUpModal";

import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CryptoAsset, CryptoHolding, Account } from '../types';
import { TradingView } from './TradingView';
import { TrendingUpIcon, ShieldCheckIcon, GlobeAmericasIcon, ActivityIcon, ChevronLeftIcon, VerifiedBadgeIcon, SparklesIcon, ChartBarIcon, LockClosedIcon, ClockIcon, ZapIcon, ServerIcon, PackageIcon, WalletIcon } from './Icons';
import { useCurrency } from '../contexts/CurrencyContext';
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, Tooltip } from 'recharts';
import { D3CurrencyHeatmap } from './D3CurrencyHeatmap';
import { useSystemOptions } from '../hooks/useSystemOptions';
import { PortfolioPerformanceModal } from './PortfolioPerformanceModal';
import { AssetAllocationIntelligence } from './AssetAllocationIntelligence';
import { QuickStakeModal } from './QuickStakeModal';
import { YieldCalculatorCard } from './YieldCalculatorCard';
import { OneClickPortfolioRebalanceModal } from './OneClickPortfolioRebalanceModal';
import { CryptoTradingPageModal } from './CryptoTradingPageModal';
import { FintechTradingPlansWidget } from './FintechTradingPlansWidget';
import { TradeStatusHistory } from './TradeStatusHistory';
import { TradingPlansModal } from './TradingPlansModal';
import { ArrowRightLeft, Sliders, Calculator } from 'lucide-react';
import { CryptoStakingHub } from './CryptoStakingHub';
import { CryptoAssetDistributionDonut } from './CryptoAssetDistributionDonut';
import { VirtualBankWalletCommandCenter } from './VirtualBankWalletCommandCenter';
import { InteractiveStakingCalculatorWidget } from './InteractiveStakingCalculatorWidget';

interface CryptoDashboardProps {
    cryptoAssets: CryptoAsset[];
    setCryptoAssets: React.Dispatch<React.SetStateAction<CryptoAsset[]>>;
    holdings: CryptoHolding[];
    setCryptoHoldings: React.Dispatch<React.SetStateAction<CryptoHolding[]>>;
    checkingAccount?: Account;
    accounts?: Account[];
    setAccounts?: React.Dispatch<React.SetStateAction<Account[]>>;
    setTransactions?: React.Dispatch<React.SetStateAction<any[]>>;
    userEmail?: string;
    isAuthenticated?: boolean;
    onLogin?: () => void;
    onDepositFunds?: (amount: number) => void;
    onBuy: (assetId: string, usdAmount: number, assetPrice: number) => boolean;
    onSell: (assetId: string, cryptoAmount: number, assetPrice: number) => boolean;
    onStake?: (assetId: string, amount: number, apr: number, lockupDays?: number) => boolean;
    onUnstake?: (assetId: string, amount: number) => boolean;
    marketData?: any;
    addNotification?: (type: any, title: string, message: string) => void;
}

const Sparkline: React.FC<{ data: number[], color: string }> = ({ data, color }) => {
    const chartData = data.map((val, i) => ({ i, val }));
    return (
        <div className="w-24 h-10">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                    <Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};

const MarketSentimentGauge: React.FC = () => (
    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 flex flex-col items-center shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500"></div>
        <h4 className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-[0.3em] mb-4">Sentiment Algorithm v4.2</h4>
        <div className="relative w-full h-1.5 bg-white dark:bg-slate-900 rounded-full mt-1">
            <div 
                className="absolute top-1/2 transform -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-primary rounded-full shadow-[0_0_15px_rgba(14,197,242,0.6)] transition-all duration-1000 ease-in-out dark:bg-slate-800"
                style={{ left: '72%' }}
            ></div>
        </div>
        <div className="flex justify-between w-full text-[8px] font-black text-zinc-950 dark:text-white mt-3 uppercase tracking-widest">
            <span>Critical Fear</span>
            <span>Excessive Greed</span>
        </div>
        <div className="mt-6 text-center">
            <p className="text-emerald-400 font-black text-2xl tracking-tighter uppercase leading-none">Greed Active (72)</p>
            <p className="text-[9px] text-zinc-950 dark:text-white uppercase font-bold tracking-widest mt-2">Institutional Bias: Strongly Bullish</p>
        </div>
    </div>
);

const MarketStatusCard: React.FC = () => (
    <div className="bg-slate-100 border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        <div className="flex justify-between items-start mb-6">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500 rounded-xl border border-emerald-500/20">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_#10b981]"></div>
                </div>
                <h4 className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest">Exchange Network</h4>
            </div>
            <span className="text-[9px] font-mono text-zinc-950 dark:text-white">Uptime: 99.998%</span>
        </div>
        <p className="text-sm font-bold text-zinc-950 dark:text-white leading-relaxed">
            Market liquidity is currently <span className="text-zinc-950 dark:text-white">Optimal</span>. PRB Layer-2 settlement is active across all global nodes. 
        </p>
        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/10 flex justify-between items-center">
            <div className="flex gap-2">
                <ShieldCheckIcon className="w-4 h-4 text-primary" />
                <LockClosedIcon className="w-4 h-4 text-primary" />
            </div>
            <span className="text-[10px] font-black text-primary uppercase tracking-widest">Verified Feed</span>
        </div>
    </div>
);

const NetworkFeeTicker: React.FC = () => {
    const [gas, setGas] = useState(15);
    useEffect(() => {
        const interval = setInterval(() => setGas(prev => Math.max(10, prev + Math.floor(Math.random() * 5) - 2)), 3000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 flex flex-col justify-between h-full relative overflow-hidden">
            <div className="flex items-center gap-3 mb-4">
                <ZapIcon className="w-5 h-5 text-yellow-400" />
                <h4 className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest">Network Gas (Gwei)</h4>
            </div>
            <div className="flex items-end gap-2">
                <p className="text-3xl font-black text-zinc-950 dark:text-white font-mono tracking-tighter">{gas}</p>
                <span className="text-[10px] font-bold text-emerald-400 mb-1">Low Congestion</span>
            </div>
             <div className="mt-4 w-full h-1 bg-white dark:bg-slate-900 rounded-full overflow-hidden">
                <div className="h-full bg-yellow-400 transition-all duration-1000" style={{ width: `${(gas / 100) * 100}%` }}></div>
            </div>
        </div>
    );
};

const STAKING_APRS: Record<string, number> = {
    btc: 3.5,
    eth: 5.2,
    sol: 7.8,
    ada: 4.2,
    dot: 11.5,
    avax: 6.8,
    link: 5.0,
    bnb: 4.8,
    trx: 5.5,
    usdt: 8.5,
    usdc: 8.2,
    xrp: 4.0,
    doge: 3.0,
};

interface LockupOption {
    id: string;
    days: number;
    label: string;
    desc: string;
    bonusApr: number;
    multiplier: number;
    badge?: string;
}

const STAKING_LOCKUPS: LockupOption[] = [
    { id: 'flex', days: 0, label: 'Flexible', desc: 'No Lock-up • Liquid', bonusApr: 0.0, multiplier: 1.0 },
    { id: '30d', days: 30, label: '30 Days', desc: '1 Month • +0.75%', bonusApr: 0.75, multiplier: 1.15 },
    { id: '60d', days: 60, label: '60 Days', desc: '2 Months • +1.50%', bonusApr: 1.50, multiplier: 1.30 },
    { id: '90d', days: 90, label: '90 Days', desc: 'Quarterly • +2.50%', bonusApr: 2.50, multiplier: 1.50, badge: 'POPULAR' },
    { id: '180d', days: 180, label: '180 Days', desc: '6 Months • +4.50%', bonusApr: 4.50, multiplier: 1.85 },
    { id: '365d', days: 365, label: '365 Days', desc: '1 Year • +7.20%', bonusApr: 7.20, multiplier: 2.30, badge: 'MAX YIELD' },
];

const StakingOverview: React.FC<{
    holdings: CryptoHolding[];
    cryptoAssets: CryptoAsset[];
    onStake?: (assetId: string, amount: number, apr: number, lockupDays?: number) => boolean;
    onUnstake?: (assetId: string, amount: number) => boolean;
    onQuickStakeClick?: () => void;
    onOpenStakingHub?: () => void;
    externalSelectedAssetId?: string;
    onSelectAsset?: (assetId: string) => void;
}> = ({ holdings, cryptoAssets, onStake, onUnstake, onQuickStakeClick, onOpenStakingHub, externalSelectedAssetId, onSelectAsset }) => {
    const [selectedAssetId, setSelectedAssetId] = useState<string>('eth');
    const [selectedLockupId, setSelectedLockupId] = useState<string>('90d');
    const [stakeAmount, setStakeAmount] = useState<string>('');
    const [isStaking, setIsStaking] = useState(false);
    const [actionTab, setActionTab] = useState<'stake' | 'positions'>('stake');
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Sync with external selection if provided
    useEffect(() => {
        if (externalSelectedAssetId) {
            setSelectedAssetId(externalSelectedAssetId);
            setActionTab('stake');
        }
    }, [externalSelectedAssetId]);

    const activeAsset = cryptoAssets.find(a => a.id === selectedAssetId) || cryptoAssets[0] || {
        id: 'eth',
        name: 'Ethereum',
        symbol: 'ETH',
        price: 2600,
        icon: ActivityIcon
    };

    const holding = holdings.find(h => h.assetId === selectedAssetId);
    const liquidBalance = holding ? Math.max(0, holding.amount - (holding.stakedAmount || 0)) : 0;
    
    // Base APR & Lockup Tier
    const baseApr = STAKING_APRS[selectedAssetId] || 4.5;
    const selectedLockup = STAKING_LOCKUPS.find(l => l.id === selectedLockupId) || STAKING_LOCKUPS[3];
    const effectiveApr = Number((baseApr + selectedLockup.bonusApr).toFixed(2));
    
    // Calculations for projected earnings
    const amountNum = parseFloat(stakeAmount) || 0;
    const assetPrice = activeAsset.price || 0;
    const principalUsd = amountNum * assetPrice;

    const dailyTokens = (amountNum * (effectiveApr / 100)) / 365;
    const dailyUsd = (principalUsd * (effectiveApr / 100)) / 365;

    const monthlyTokens = (amountNum * (effectiveApr / 100)) / 12;
    const monthlyUsd = (principalUsd * (effectiveApr / 100)) / 12;

    const periodDays = selectedLockup.days === 0 ? 30 : selectedLockup.days;
    const periodTokens = (amountNum * (effectiveApr / 100)) * (periodDays / 365);
    const periodUsd = (principalUsd * (effectiveApr / 100)) * (periodDays / 365);

    const maturityPayoutTokens = amountNum + periodTokens;
    const maturityPayoutUsd = principalUsd + periodUsd;

    const unlockDate = selectedLockup.days === 0
        ? 'Flexible (Instant Unlock)'
        : new Date(Date.now() + selectedLockup.days * 86400000).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

    // Detect all liquid assets for Quick Stake
    const liquidHoldingsCount = holdings.filter(h => (h.amount - (h.stakedAmount || 0)) > 0.0001).length;

    // Filter holdings that have staked amount > 0
    const stakedPositions = holdings.filter(h => h.stakedAmount && h.stakedAmount > 0);

    const handleSelectAsset = (id: string) => {
        setSelectedAssetId(id);
        setError(null);
        setSuccess(null);
        if (onSelectAsset) {
            onSelectAsset(id);
        }
    };

    const handleSetPercentage = (pct: number) => {
        if (liquidBalance <= 0) {
            setStakeAmount('0');
            return;
        }
        const calculated = (liquidBalance * pct);
        setStakeAmount(calculated > 0.00001 ? calculated.toFixed(4) : '0');
        setError(null);
    };

    const handleStake = () => {
        setError(null);
        setSuccess(null);
        const amount = parseFloat(stakeAmount);
        if (isNaN(amount) || amount <= 0) {
            setError('Enter a valid amount to stake.');
            return;
        }
        if (amount > liquidBalance) {
            setError(`Insufficient liquid balance. Maximum stakeable is ${liquidBalance.toFixed(4)} ${activeAsset.symbol}.`);
            return;
        }

        setIsStaking(true);
        setTimeout(() => {
            if (onStake && onStake(selectedAssetId, amount, effectiveApr, selectedLockup.days)) {
                setSuccess(`Successfully committed ${amount.toFixed(4)} ${activeAsset.symbol} to ${selectedLockup.label} Staking (${effectiveApr}% APY)!`);
                setStakeAmount('');
            } else {
                setError('Staking transaction failed. Please try again.');
            }
            setIsStaking(false);
        }, 1100);
    };

    const handleUnstake = (assetId: string, amount: number) => {
        setError(null);
        setSuccess(null);
        if (onUnstake && onUnstake(assetId, amount)) {
            const assetSymbol = cryptoAssets.find(a => a.id === assetId)?.symbol || assetId.toUpperCase();
            setSuccess(`Successfully unstaked ${amount.toFixed(4)} ${assetSymbol}!`);
        } else {
            setError('Unstaking transaction failed.');
        }
    };

    return (
        <div id="staking-terminal-section" className="bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-950 border border-indigo-500/30 rounded-[2.5rem] p-6 shadow-2xl relative overflow-hidden group">
            {/* Background glow */}
            <div className="absolute -top-12 -right-12 w-44 h-44 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 w-44 h-44 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="relative z-10 flex flex-col h-full">
                {/* Header */}
                <div className="flex justify-between items-start mb-5">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.25em]">Sovereign Yield Enclave</span>
                            <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
                                OCC Validated
                            </span>
                        </div>
                        <h3 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-2">
                            Variable Yield Staking
                        </h3>
                    </div>
                    <span className="bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl">
                        Auto-Compounding
                    </span>
                </div>

                {/* Quick Stake All Banner */}
                {liquidHoldingsCount > 0 && onQuickStakeClick && (
                    <button
                        onClick={onQuickStakeClick}
                        className="w-full py-2.5 px-4 mb-4 bg-gradient-to-r from-amber-500/20 via-indigo-500/20 to-amber-500/20 hover:from-amber-500/30 hover:to-indigo-500/30 border border-amber-500/40 hover:border-amber-400 rounded-2xl flex items-center justify-between text-xs transition-all shadow-lg group cursor-pointer active:scale-[0.99]"
                    >
                        <div className="flex items-center gap-2.5">
                            <div className="p-1.5 bg-amber-500/20 rounded-xl text-amber-400 group-hover:scale-110 transition-transform">
                                <ZapIcon className="w-4 h-4" />
                            </div>
                            <div className="text-left">
                                <span className="font-black text-white text-[11px] uppercase tracking-wider block">
                                    Quick Stake All Liquid Assets
                                </span>
                                <span className="text-[9px] text-amber-300 font-mono">
                                    {liquidHoldingsCount} assets available for 1-click batch staking
                                </span>
                            </div>
                        </div>
                        <span className="text-[9px] font-black uppercase tracking-widest bg-amber-500 hover:bg-amber-400 text-zinc-950 px-2.5 py-1 rounded-xl shadow transition-colors">
                            Stake All
                        </span>
                    </button>
                )}

                {/* Tabs */}
                <div className="flex bg-slate-900/80 p-1 rounded-2xl border border-white/10 mb-5">
                    <button 
                        onClick={() => { setActionTab('stake'); setError(null); setSuccess(null); }}
                        className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${actionTab === 'stake' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:text-white'}`}
                    >
                        Variable Staking
                    </button>
                    <button 
                        onClick={() => { setActionTab('positions'); setError(null); setSuccess(null); }}
                        className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all duration-300 relative ${actionTab === 'positions' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:text-white'}`}
                    >
                        Active Positions ({stakedPositions.length})
                        {stakedPositions.length > 0 && (
                            <span className="absolute top-2 right-3 w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
                        )}
                    </button>
                </div>

                {/* Tab content */}
                {actionTab === 'stake' ? (
                    <div className="space-y-4 flex-1 flex flex-col justify-between">
                        {/* 1. Holding / Asset Selector */}
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <label className="text-[9px] font-black text-slate-300 uppercase tracking-widest">
                                    1. Select Cryptocurrency Holding
                                </label>
                                <span className="text-[9px] font-mono font-bold text-indigo-300">
                                    Liquid: {liquidBalance.toFixed(4)} {activeAsset.symbol}
                                </span>
                            </div>

                            {/* Horizontal scrollable asset chips */}
                            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-36 overflow-y-auto custom-scrollbar p-0.5">
                                {cryptoAssets.map(asset => {
                                    const assetApr = STAKING_APRS[asset.id] || 4.5;
                                    const isSelected = selectedAssetId === asset.id;
                                    const assetHolding = holdings.find(h => h.assetId === asset.id);
                                    const assetLiquid = assetHolding ? Math.max(0, assetHolding.amount - (assetHolding.stakedAmount || 0)) : 0;
                                    const hasHoldings = assetLiquid > 0.0001;

                                    return (
                                        <button
                                            key={asset.id}
                                            onClick={() => handleSelectAsset(asset.id)}
                                            className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all duration-200 relative text-left ${
                                                isSelected 
                                                    ? 'bg-indigo-600/40 border-indigo-400 ring-2 ring-indigo-500/40 shadow-lg shadow-indigo-500/20' 
                                                    : 'bg-slate-900/60 border-white/10 hover:border-indigo-400/50 hover:bg-slate-800/60'
                                            }`}
                                        >
                                            {hasHoldings && (
                                                <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-400 rounded-full" title="Holding available" />
                                            )}
                                            <asset.icon className="w-5 h-5 object-contain" />
                                            <span className="text-[10px] font-black text-white uppercase">{asset.symbol}</span>
                                            <span className="text-[8px] font-bold text-emerald-400">+{assetApr}%</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* 2. Lock-Up Period Selection */}
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <label className="text-[9px] font-black text-slate-300 uppercase tracking-widest">
                                    2. Lock-Up Period & Variable Yield Tier
                                </label>
                                <span className="text-[9px] font-mono text-emerald-400 font-bold">
                                    Current APY: {effectiveApr}%
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                                {STAKING_LOCKUPS.map(lockup => {
                                    const isSelected = selectedLockupId === lockup.id;
                                    const tierApr = (baseApr + lockup.bonusApr).toFixed(2);

                                    return (
                                        <button
                                            key={lockup.id}
                                            onClick={() => { setSelectedLockupId(lockup.id); setError(null); }}
                                            className={`p-2.5 rounded-xl border text-left transition-all relative overflow-hidden ${
                                                isSelected 
                                                    ? 'bg-indigo-600/30 border-cyan-400 ring-1 ring-cyan-400/50 shadow-md' 
                                                    : 'bg-slate-900/60 border-white/10 hover:border-white/20 hover:bg-slate-800/40'
                                            }`}
                                        >
                                            {lockup.badge && (
                                                <span className="absolute top-1 right-1 text-[7px] font-black uppercase px-1 py-0.2 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded">
                                                    {lockup.badge}
                                                </span>
                                            )}
                                            <div className="text-[11px] font-black text-white">{lockup.label}</div>
                                            <div className="text-[10px] font-mono font-bold text-emerald-400 mt-0.5">
                                                {tierApr}% APY
                                            </div>
                                            <div className="text-[8px] text-slate-400 font-medium">
                                                {lockup.bonusApr > 0 ? `+${lockup.bonusApr}% bonus` : 'Flexible unlock'}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* 3. Staking Amount Input & Quick Pct */}
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <label className="text-[9px] font-black text-slate-300 uppercase tracking-widest">
                                    3. Staking Amount
                                </label>
                                <div className="flex gap-1">
                                    {[0.25, 0.50, 0.75, 1.0].map((pct) => (
                                        <button
                                            key={pct}
                                            onClick={() => handleSetPercentage(pct)}
                                            className="text-[8px] font-black text-slate-300 hover:text-white uppercase tracking-wider bg-slate-800 hover:bg-indigo-600/50 px-2 py-0.5 rounded border border-white/10 transition-colors"
                                        >
                                            {pct === 1.0 ? 'MAX' : `${pct * 100}%`}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="relative">
                                <input
                                    type="number"
                                    value={stakeAmount}
                                    onChange={(e) => { setStakeAmount(e.target.value); setError(null); }}
                                    placeholder="0.0000"
                                    step="any"
                                    min="0"
                                    className="w-full bg-slate-900/90 border border-white/15 focus:border-cyan-400 text-white font-mono font-bold px-4 py-3 rounded-2xl outline-none transition-all pr-20 text-sm"
                                    disabled={isStaking}
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 font-mono font-black text-xs text-slate-300 uppercase">
                                    <activeAsset.icon className="w-4 h-4 text-cyan-400" />
                                    <span>{activeAsset.symbol}</span>
                                </div>
                            </div>
                            {principalUsd > 0 && (
                                <p className="text-[10px] font-mono text-slate-400 text-right">
                                    ≈ ${(principalUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                                </p>
                            )}
                        </div>

                        {/* 4. Live Projected Earnings Display */}
                        <div className="bg-slate-950/70 border border-indigo-500/30 rounded-2xl p-4 space-y-3 relative overflow-hidden">
                            <div className="flex items-center justify-between border-b border-white/10 pb-2">
                                <span className="text-[9px] font-black text-indigo-300 uppercase tracking-widest flex items-center gap-1.5">
                                    <SparklesIcon className="w-3.5 h-3.5 text-cyan-400" />
                                    Projected Earnings Display
                                </span>
                                <span className="text-[10px] font-mono font-black text-emerald-400">
                                    {effectiveApr}% Variable APY
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="p-2.5 bg-slate-900/60 rounded-xl border border-white/5">
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Daily Yield</span>
                                    <span className="text-[11px] font-mono font-bold text-white block mt-0.5">
                                        +{dailyTokens.toFixed(6)} {activeAsset.symbol}
                                    </span>
                                    <span className="text-[9px] font-mono text-emerald-400">
                                        ≈ +${dailyUsd.toFixed(2)}/day
                                    </span>
                                </div>

                                <div className="p-2.5 bg-slate-900/60 rounded-xl border border-white/5">
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Monthly (30d) Yield</span>
                                    <span className="text-[11px] font-mono font-bold text-white block mt-0.5">
                                        +{monthlyTokens.toFixed(4)} {activeAsset.symbol}
                                    </span>
                                    <span className="text-[9px] font-mono text-emerald-400">
                                        ≈ +${monthlyUsd.toFixed(2)}/mo
                                    </span>
                                </div>
                            </div>

                            <div className="p-3 bg-gradient-to-r from-indigo-950/60 to-slate-900/80 rounded-xl border border-indigo-500/20 space-y-2">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-[9px] text-slate-300 font-bold uppercase tracking-wider">
                                        {selectedLockup.label} Term Yield:
                                    </span>
                                    <span className="font-mono font-bold text-emerald-400 text-sm">
                                        +{periodTokens.toFixed(4)} {activeAsset.symbol} (${periodUsd.toFixed(2)})
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-[9px] text-slate-300 font-bold uppercase tracking-wider">
                                        Maturity Payout:
                                    </span>
                                    <span className="font-mono font-black text-white text-sm">
                                        {maturityPayoutTokens.toFixed(4)} {activeAsset.symbol} (${maturityPayoutUsd.toFixed(2)})
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-[10px] border-t border-white/10 pt-1.5">
                                    <span className="text-[8.5px] text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                        <ClockIcon className="w-3 h-3 text-cyan-400" />
                                        Unlock / Maturity Date:
                                    </span>
                                    <span className="font-mono font-bold text-cyan-300">
                                        {unlockDate}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Errors & Success */}
                        {error && (
                            <p className="text-[10px] font-bold text-rose-300 bg-rose-950/80 border border-rose-500/40 px-3 py-2.5 rounded-xl">{error}</p>
                        )}
                        {success && (
                            <p className="text-[10px] font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-500/40 px-3 py-2.5 rounded-xl animate-fade-in">{success}</p>
                        )}

                        {/* Stake Button */}
                        <button
                            onClick={handleStake}
                            disabled={isStaking || !stakeAmount || parseFloat(stakeAmount) <= 0}
                            className={`w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 flex items-center justify-center gap-2 ${
                                isStaking 
                                    ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                                    : 'bg-gradient-to-r from-indigo-500 via-indigo-600 to-cyan-600 hover:from-indigo-600 hover:to-cyan-500 text-white shadow-xl shadow-indigo-600/30 active:scale-[0.98] cursor-pointer'
                            }`}
                        >
                            <LockClosedIcon className="w-4 h-4" />
                            {isStaking 
                                ? 'Enclave Staking in Progress...' 
                                : `Stake ${amountNum > 0 ? `${amountNum.toFixed(4)} ${activeAsset.symbol}` : 'Assets'} for ${effectiveApr}% APY (${selectedLockup.label})`}
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4 flex-1 flex flex-col justify-between">
                        {stakedPositions.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                                <div className="w-14 h-14 bg-slate-900 rounded-full flex items-center justify-center border border-white/10 mb-3">
                                    <LockClosedIcon className="w-7 h-7 text-indigo-400" />
                                </div>
                                <h4 className="text-xs font-black text-white uppercase tracking-wider">No Active Staked Holdings</h4>
                                <p className="text-[10px] text-slate-400 font-medium mt-1 max-w-[240px]">
                                    Select any cryptocurrency holding on the left to lock and start earning variable yield.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3 flex-1 overflow-y-auto max-h-[340px] custom-scrollbar">
                                {stakedPositions.map((pos) => {
                                    const asset = cryptoAssets.find(a => a.id === pos.assetId);
                                    if (!asset) return null;
                                    const rewardAccrued = (pos.stakedAmount || 0) * ((pos.stakingApr || 5.2) / 100) * 0.00015;
                                    const isLocked = pos.stakingLockedUntil && new Date(pos.stakingLockedUntil) > new Date();
                                    const lockDateStr = pos.stakingLockedUntil 
                                        ? new Date(pos.stakingLockedUntil).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                                        : 'Flexible';

                                    return (
                                        <div key={pos.assetId} className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 flex justify-between items-center hover:border-indigo-500/40 transition-all duration-300 group/item">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center p-1.5">
                                                    <asset.icon className="w-6 h-6 object-contain" />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-xs font-black text-white uppercase">{asset.name}</p>
                                                        <span className="text-[8px] font-black text-emerald-400 bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30">
                                                            +{pos.stakingApr || 5.2}% APY
                                                        </span>
                                                    </div>
                                                    <p className="text-[10px] font-mono text-slate-300 mt-1">
                                                        Staked: <span className="font-bold text-indigo-300">{(pos.stakedAmount || 0).toFixed(4)} {asset.symbol}</span>
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className="text-[8px] font-mono text-emerald-400 font-bold">
                                                            Accrued: +{rewardAccrued.toFixed(6)} {asset.symbol}
                                                        </span>
                                                        <span className="text-[8px] font-mono text-slate-400">
                                                            • Unlock: {lockDateStr}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleUnstake(pos.assetId, pos.stakedAmount || 0)}
                                                className="px-3 py-1.5 bg-rose-500/20 border border-rose-500/30 hover:bg-rose-500 hover:text-white text-rose-300 text-[8px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95 cursor-pointer"
                                            >
                                                Unstake
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        
                        {success && (
                            <p className="text-[10px] font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-500/30 px-3 py-2 rounded-xl animate-fade-in">{success}</p>
                        )}

                        <div className="pt-4 border-t border-white/10 text-center flex flex-col gap-2.5">
                            {onOpenStakingHub && (
                                <button
                                    onClick={onOpenStakingHub}
                                    className="w-full py-2.5 px-3 bg-gradient-to-r from-primary/20 via-indigo-500/20 to-primary/20 hover:from-primary hover:to-indigo-600 text-primary hover:text-slate-950 border border-primary/40 hover:border-primary rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg group"
                                >
                                    <SparklesIcon className="w-3.5 h-3.5 text-primary group-hover:text-slate-950" />
                                    <span>Open Advanced Staking Hub & Recharts APY</span>
                                </button>
                            )}
                            <span className="text-[8px] text-slate-400 font-bold uppercase tracking-[0.2em]">Stakes secured by First Pacific Clearing trust</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const WalletDistribution: React.FC<{ holdings?: CryptoHolding[]; cryptoAssets?: CryptoAsset[] }> = ({ holdings = [], cryptoAssets = [] }) => {
    const { coldPct, hotPct } = useMemo(() => {
        let stakedOrCold = 0;
        let liquidHot = 0;
        holdings.forEach(h => {
            const asset = cryptoAssets.find(a => a.id === h.assetId);
            const price = asset?.price || h.avgBuyPrice || 100;
            const staked = (h.stakedAmount || 0) * price;
            const liquid = Math.max(0, h.amount - (h.stakedAmount || 0)) * price;
            stakedOrCold += staked;
            liquidHot += liquid;
        });
        const total = stakedOrCold + liquidHot;
        if (total === 0) {
            return { coldPct: 75, hotPct: 25 };
        }
        const cPct = Math.max(10, Math.min(90, Math.round((stakedOrCold / total) * 100)));
        const hPct = 100 - cPct;
        return { coldPct: cPct, hotPct: hPct };
    }, [holdings, cryptoAssets]);

    const data = [
        { name: 'Insured Cold Vault', value: coldPct, color: '#6366f1' },
        { name: 'Hot Liquid Trading', value: hotPct, color: '#10b981' },
    ];

    return (
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 flex flex-col items-center justify-center relative overflow-hidden h-full">
            <h4 className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-6 w-full text-left">Storage Architecture</h4>
            <div className="relative w-40 h-40">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={75}
                            startAngle={90}
                            endAngle={-270}
                            dataKey="value"
                            stroke="none"
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                            itemStyle={{ color: '#fff', fontSize: '12px', fontWeight: 'bold' }}
                            formatter={(value: any) => [`${value}%`, '']}
                        />
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-black text-zinc-950 dark:text-white">{coldPct}%</span>
                    <span className="text-[8px] font-bold text-indigo-400 uppercase tracking-wider">Cold Vault</span>
                </div>
            </div>
            <div className="flex justify-between w-full mt-6 px-4">
                 <div className="flex items-center gap-2">
                     <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                     <span className="text-[9px] font-bold text-zinc-950 dark:text-white uppercase">Vault ({coldPct}%)</span>
                 </div>
                 <div className="flex items-center gap-2">
                     <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                     <span className="text-[9px] font-bold text-zinc-950 dark:text-white uppercase">Liquid ({hotPct}%)</span>
                 </div>
            </div>
        </div>
    );
};

const PriceDisplay: React.FC<{ price: number; change: number }> = ({ price, change }) => {
    const { formatCurrency } = useCurrency();
    const [flash, setFlash] = useState<'green' | 'red' | null>(null);
    const prevPrice = React.useRef(price);

    useEffect(() => {
        if (price > prevPrice.current) setFlash('green');
        else if (price < prevPrice.current) setFlash('red');
        prevPrice.current = price;
        const timer = setTimeout(() => setFlash(null), 800);
        return () => clearTimeout(timer);
    }, [price]);

    return (
        <div className={`transition-all duration-500 px-2 py-1 rounded ${flash === 'green' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : flash === 'red' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300' : ''}`}>
             <p className="font-mono font-black text-lg tracking-tighter">
                {formatCurrency(price)}
            </p>
        </div>
    );
};

export const CryptoDashboard: React.FC<CryptoDashboardProps> = ({ 
    cryptoAssets, 
    setCryptoAssets, 
    holdings,
    setCryptoHoldings,
    checkingAccount, 
    accounts = [],
    setAccounts,
    setTransactions,
    userEmail,
    isAuthenticated = true,
    onLogin,
    onDepositFunds,
    onBuy, 
    onSell, 
    onStake, 
    onUnstake, 
    marketData,
    addNotification
}) => {
    const { formatCurrency } = useCurrency();
    const systemOptions = useSystemOptions();
    const [selectedAsset, setSelectedAsset] = useState<CryptoAsset | null>(null);
    const [filter, setFilter] = useState<'ALL' | 'MAJOR' | 'DEFI' | 'LAYER1'>('ALL');
    const [isPerformanceModalOpen, setIsPerformanceModalOpen] = useState<boolean>(false);
    const [isQuickStakeOpen, setIsQuickStakeOpen] = useState<boolean>(false);
    const [isRebalanceModalOpen, setIsRebalanceModalOpen] = useState<boolean>(false);
    const [isCryptoTradingModalOpen, setIsCryptoTradingModalOpen] = useState<boolean>(false);
    const [isTradingPlansModalOpen, setIsTradingPlansModalOpen] = useState<boolean>(false);
    const [isWalletModalOpen, setIsWalletModalOpen] = useState<boolean>(false);
    const [searchParams, setSearchParams] = useSearchParams();
    const [activeDashboardTab, setActiveDashboardTab] = useState<'markets' | 'staking-hub' | 'staking-calculator'>('markets');
    const [dashboardStakingAssetId, setDashboardStakingAssetId] = useState<string>('eth');

    useEffect(() => {
        const targetSymbol = searchParams.get('symbol')?.trim().toUpperCase();
        if (!targetSymbol || !cryptoAssets.length) return;
        const match = cryptoAssets.find((a) => a.symbol.toUpperCase() === targetSymbol);
        if (match) {
            setSelectedAsset(match);
            const next = new URLSearchParams(searchParams);
            next.delete('symbol');
            setSearchParams(next, { replace: true });
        }
    }, [searchParams, setSearchParams, cryptoAssets]);



    useEffect(() => {
        if (!marketData) return;
        setCryptoAssets(prevAssets =>
            prevAssets.map(asset => {
                const rtPrice = marketData.crypto && marketData.crypto[asset.symbol.toUpperCase()];
                if (rtPrice) {
                    const newHistory = [...asset.priceHistory.slice(1), rtPrice];
                    return { ...asset, price: rtPrice, priceHistory: newHistory };
                } else {
                    const volatility = ['btc', 'eth'].includes(asset.id) ? 0.003 : 0.006;
                    const change = (Math.random() - 0.5) * volatility; 
                    const newPrice = asset.price * (1 + change);
                    const newHistory = [...asset.priceHistory.slice(1), newPrice];
                    return { ...asset, price: newPrice, change24h: asset.change24h + (change * 15), priceHistory: newHistory };
                }
            })
        );
    }, [marketData, setCryptoAssets]);

    const portfolioSummary = useMemo(() => {
        let value = 0;
        let cost = 0;
        holdings.forEach(h => {
            const asset = cryptoAssets.find(a => a.id === h.assetId);
            if (asset) {
                value += h.amount * asset.price;
                cost += h.amount * h.avgBuyPrice;
            }
        });
        return { value, pl: value - cost, plPercent: cost > 0 ? ((value - cost) / cost) * 100 : 0 };
    }, [holdings, cryptoAssets]);

    const filteredAssets = useMemo(() => {
        if (filter === 'ALL') return cryptoAssets;
        if (filter === 'MAJOR') return cryptoAssets.slice(0, 3);
        if (filter === 'LAYER1') return cryptoAssets.filter(a => ['ETH', 'SOL', 'BNB', 'ADA', 'DOT', 'TRX'].includes(a.symbol));
        if (filter === 'DEFI') return cryptoAssets.filter(a => ['LINK', 'UNI', 'AAVE'].includes(a.symbol));
        return cryptoAssets;
    }, [cryptoAssets, filter]);

    if (selectedAsset) {
        return (
            <div className="animate-fade-in-up space-y-4">
                <button onClick={() => setSelectedAsset(null)} className="flex items-center gap-3 px-5 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:bg-slate-700 text-zinc-950 dark:text-white rounded-xl border border-slate-100 dark:border-white/10 transition-all text-xs font-black uppercase tracking-[0.2em]">
                    <ChevronLeftIcon className="w-4 h-4 text-primary" /> Multi-Asset Transmission Hub
                </button>
                <TradingView
                    asset={selectedAsset}
                    holdings={holdings}
                    checkingAccount={checkingAccount}
                    onBuy={onBuy}
                    onSell={onSell}
                />
            </div>
        );
    }
    
    return (
        <div className="space-y-10 animate-fade-in pb-16">
            {/* Primary Dashboard Suite Switcher: Spot Markets vs Staking Hub */}
            <div className="flex items-center justify-between gap-4 p-2 bg-slate-900/90 border border-slate-700/60 rounded-3xl shadow-xl flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                    <button
                        onClick={() => setActiveDashboardTab('markets')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-300 cursor-pointer ${
                            activeDashboardTab === 'markets'
                                ? 'bg-gradient-to-r from-primary to-indigo-600 text-slate-950 shadow-lg shadow-primary/25'
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <ActivityIcon className="w-4 h-4" />
                        <span>Spot Markets & Transmission</span>
                    </button>
                    <button
                        onClick={() => setActiveDashboardTab('staking-hub')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-300 cursor-pointer relative ${
                            activeDashboardTab === 'staking-hub'
                                ? 'bg-gradient-to-r from-amber-500 via-indigo-600 to-primary text-white shadow-lg shadow-amber-500/20'
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <SparklesIcon className="w-4 h-4 text-amber-300" />
                        <span>Institutional Staking Hub</span>
                        <span className="px-1.5 py-0.5 rounded-md text-[8px] font-black bg-emerald-400 text-slate-950 uppercase tracking-tighter shadow">
                            Up to 18.7% APY
                        </span>
                    </button>
                    <button
                        onClick={() => setActiveDashboardTab('staking-calculator')}
                        className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-300 cursor-pointer ${
                            activeDashboardTab === 'staking-calculator'
                                ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 text-slate-950 shadow-lg shadow-emerald-500/25'
                                : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <Calculator className="w-4 h-4 text-emerald-400" />
                        <span>Interactive Staking Calculator</span>
                    </button>
                </div>
                <div className="hidden sm:flex items-center gap-3 pr-3 text-[10px] font-mono text-slate-400">
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        Recharts Yield Engine Live
                    </span>
                    <span>•</span>
                    <span>Hourly Compounding Active</span>
                </div>
            </div>

            {activeDashboardTab === 'staking-calculator' ? (
                <div className="space-y-6">
                    <InteractiveStakingCalculatorWidget
                        holdings={holdings}
                        cryptoAssets={cryptoAssets}
                        onStake={onStake}
                        onOpenStakingHub={() => setActiveDashboardTab('staking-hub')}
                        initialAssetId={dashboardStakingAssetId}
                    />
                </div>
            ) : activeDashboardTab === 'staking-hub' ? (
                <CryptoStakingHub
                    cryptoAssets={cryptoAssets}
                    holdings={holdings}
                    setCryptoHoldings={setCryptoHoldings}
                    onStake={onStake}
                    onUnstake={onUnstake}
                    onBuy={onBuy}
                    addNotification={addNotification}
                    checkingAccount={checkingAccount}
                />
            ) : (
                <>
                    {/* Institutional Staking Hub Spotlight Banner */}
                    <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 border border-indigo-500/30 rounded-[2.5rem] p-6 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                        <div className="flex items-center gap-4 relative z-10">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-indigo-600 flex items-center justify-center text-slate-950 shadow-lg">
                                <SparklesIcon className="w-6 h-6" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-black text-white uppercase tracking-wider">
                                        Institutional Staking Hub & APY Visualizer
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                                        Up to 18.7% APY
                                    </span>
                                </div>
                                <p className="text-xs text-slate-400 font-medium mt-1">
                                    Simulate dynamic lock durations, analyze compound yield trajectories with interactive Recharts, and delegate to Tier-1 insured validator nodes.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2.5 relative z-10 shrink-0 flex-wrap">
                            <button
                                onClick={() => setActiveDashboardTab('staking-calculator')}
                                className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 shadow-lg shadow-emerald-500/20 cursor-pointer flex items-center gap-2"
                            >
                                <Calculator className="w-4 h-4 text-slate-950" />
                                <span>Calculate Yield</span>
                            </button>
                            <button
                                onClick={() => setActiveDashboardTab('staking-hub')}
                                className="px-5 py-3 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 shadow-lg shadow-primary/20 cursor-pointer flex items-center gap-2"
                            >
                                <span>Launch Staking Hub</span>
                                <ArrowRightLeft className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <AssetAllocationIntelligence 
                        accounts={accounts && accounts.length > 0 ? accounts : (checkingAccount ? [checkingAccount] : undefined)}
                        setAccounts={setAccounts}
                        cryptoHoldings={holdings}
                        setCryptoHoldings={setCryptoHoldings}
                        cryptoAssets={cryptoAssets}
                        setTransactions={setTransactions}
                        userEmail={userEmail}
                        onExecuteRebalance={(transfers) => {
                            if (transfers.length > 0 && addNotification) {
                                addNotification('SUCCESS', 'Portfolio Rebalance Executed', `Rebalanced $${transfers[0].amount.toLocaleString('en-US', { maximumFractionDigits: 2 })} from ${transfers[0].from} into ${transfers[0].to}.`);
                            }
                        }}
                    />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[3rem] p-10 shadow-[0_40px_100px_-20px_rgba(0,0,0,0.5)] relative overflow-hidden group flex flex-col justify-between">
                    {/* Background Visual Grid */}
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:32px_32px]"></div>
                    <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none group-hover:bg-primary/15 transition-all duration-1000"></div>
                    
                    <div className="relative z-10">
                        <div className="flex justify-between items-start mb-10">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white rounded-2xl border border-slate-200 dark:border-white/10  dark:bg-slate-800">
                                    <ActivityIcon className="w-8 h-8 text-primary" />
                                </div>
                                <div>
                                    <h2 className="text-[11px] font-black text-zinc-950 dark:text-white uppercase tracking-[0.5em] leading-none mb-2">Authenticated Digital Assets</h2>
                                    <h3 className="text-2xl font-black text-zinc-950 dark:text-white tracking-tighter uppercase">Portfolio Core</h3>
                                </div>
                            </div>
                            <div className="flex flex-col items-end gap-2.5">
                                <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/15 px-3 py-1 rounded-lg border border-emerald-500/20 uppercase tracking-widest shadow-lg">Network: Layer 2 Mainnet</span>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setIsCryptoTradingModalOpen(true)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-slate-950 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all duration-300 shadow-[0_0_15px_rgba(14,197,242,0.3)] cursor-pointer"
                                    >
                                        <ZapIcon className="w-3.5 h-3.5" />
                                        Trading Plans & Terminal
                                    </button>
                                    <button
                                        onClick={() => setIsRebalanceModalOpen(true)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-primary/20 to-indigo-600/20 hover:from-primary hover:to-indigo-500 text-primary hover:text-slate-950 border border-primary/30 hover:border-primary rounded-xl text-[9px] font-black uppercase tracking-wider transition-all duration-300 shadow-[0_0_12px_rgba(14,197,242,0.15)] cursor-pointer"
                                    >
                                        <ArrowRightLeft className="w-3.5 h-3.5" />
                                        One-Click Rebalance
                                    </button>
                                    <button
                                        onClick={() => setIsPerformanceModalOpen(true)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 hover:bg-primary text-primary hover:text-zinc-950 dark:text-white border border-primary/20 hover:border-primary rounded-xl text-[9px] font-black uppercase tracking-wider transition-all duration-300 shadow-[0_0_12px_rgba(14,197,242,0.1)] hover:shadow-[0_0_20px_rgba(14,197,242,0.3)] cursor-pointer"
                                    >
                                        <TrendingUpIcon className="w-3.5 h-3.5" />
                                        Portfolio Performance
                                    </button>
                                    <button
                                        onClick={() => setIsWalletModalOpen(true)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/15 text-indigo-400 hover:text-white border border-indigo-500/20 hover:border-indigo-500 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all duration-300 cursor-pointer"
                                    >
                                        <WalletIcon className="w-3.5 h-3.5" />
                                        Crypto Wallets
                                    </button>
                                    <button
                                        onClick={() => setActiveDashboardTab('staking-hub')}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500/20 to-indigo-600/20 hover:from-amber-500 hover:to-indigo-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 hover:border-amber-400 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all duration-300 shadow-[0_0_12px_rgba(245,158,11,0.2)] cursor-pointer"
                                    >
                                        <SparklesIcon className="w-3.5 h-3.5 text-amber-400" />
                                        <span>Staking Hub</span>
                                    </button>
                                </div>
                                <span className="text-[8px] font-mono text-zinc-950 dark:text-white mt-0.5 font-bold uppercase">TIMESTAMP: {new Date().toISOString()}</span>
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-10">
                            <div>
                                <p className="text-[10px] font-bold text-zinc-950 dark:text-white uppercase tracking-[0.3em] mb-2">Aggregated Net Valuation</p>
                                <h3 className="text-7xl font-black text-zinc-950 dark:text-white tracking-tighter font-mono leading-none">
                                    {formatCurrency(portfolioSummary.value)}
                                </h3>
                                <div className={`flex items-center gap-3 mt-6 px-4 py-2 rounded-2xl w-fit font-black text-xs uppercase tracking-widest ${portfolioSummary.pl >= 0 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/20'}`}>
                                    {portfolioSummary.pl >= 0 ? <TrendingUpIcon className="w-5 h-5" /> : <TrendingUpIcon className="w-5 h-5 transform -scale-y-100" />}
                                    <span>P/L: {portfolioSummary.pl >= 0 ? '+' : ''}{formatCurrency(portfolioSummary.pl)} ({portfolioSummary.plPercent.toFixed(2)}%)</span>
                                </div>
                            </div>
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center gap-3 text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-white/10 px-5 py-3 rounded-2xl shadow-xl  hover:border-primary/40 transition-all cursor-default">
                                     <ShieldCheckIcon className="w-5 h-5 text-emerald-400" />
                                     Authenticated Hardware Node
                                </div>
                                <div className="flex items-center gap-3 text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-white/10 px-5 py-3 rounded-2xl shadow-xl  hover:border-primary/40 transition-all cursor-default">
                                     <VerifiedBadgeIcon className="w-5 h-5 text-primary" />
                                     Tier-1 Liquidity Access
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
                    <MarketStatusCard />
                    <div className="grid grid-cols-2 gap-4 h-full">
                         <NetworkFeeTicker />
                         <MarketSentimentGauge />
                    </div>
                </div>
            </div>
            
            {/* Recharts Donut Chart Asset Distribution Section */}
            <CryptoAssetDistributionDonut
                cryptoAssets={cryptoAssets}
                holdings={holdings}
                onSelectAsset={(asset) => setSelectedAsset(asset)}
            />

            {/* Ultra Premium D3 Heatmap */}
            <div className="bg-[#0c121e] rounded-[3rem] shadow-2xl border border-slate-200 dark:border-white/10 p-8">
                 <D3CurrencyHeatmap assets={cryptoAssets} />
            </div>

            {/* US Real-Time Virtual Settlement Rail & Multi-Bank Crypto Liquidity Gateway */}
            <div className="space-y-4">
                <VirtualBankWalletCommandCenter
                    userEmail={userEmail}
                    mode="wallet"
                    onAccountsUpdated={(updated) => {
                        if (setAccounts) setAccounts(updated);
                    }}
                />
            </div>

            {/* FintechWealth Invest Automated Trading Plans & Profitable Sectors Integration */}
            <FintechTradingPlansWidget
                checkingAccount={checkingAccount}
                cryptoHoldings={holdings}
                cryptoAssets={cryptoAssets}
                onOpenTradingTerminal={() => setIsCryptoTradingModalOpen(true)}
                addNotification={addNotification}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                 <div className="lg:col-span-2 bg-[#0c121e] rounded-[3rem] shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
                    <div className="p-8 border-b border-slate-100 dark:border-white/10 flex flex-col sm:flex-row justify-between items-center gap-8 bg-white  dark:bg-slate-800">
                        <div>
                            <h3 className="text-2xl font-black text-zinc-950 dark:text-white tracking-tight uppercase">Global Transmission Hub</h3>
                            <p className="text-[10px] text-zinc-950 dark:text-white font-bold uppercase tracking-[0.3em] mt-2">Real-time Node Status & Spot Execution</p>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                            <button
                                onClick={() => setIsTradingPlansModalOpen(true)}
                                className="px-3.5 py-2.5 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500 hover:to-teal-500 text-emerald-400 hover:text-slate-950 font-black text-[10px] uppercase tracking-widest rounded-xl border border-emerald-500/30 flex items-center gap-2 cursor-pointer transition-all active:scale-95 shadow-sm"
                            >
                                <Sliders className="w-3.5 h-3.5" />
                                Trading Plans
                            </button>
                            <button
                                onClick={() => setIsRebalanceModalOpen(true)}
                                className="px-3.5 py-2.5 bg-gradient-to-r from-primary/20 to-indigo-600/20 hover:from-primary hover:to-indigo-500 text-primary hover:text-slate-950 font-black text-[10px] uppercase tracking-widest rounded-xl border border-primary/30 flex items-center gap-2 cursor-pointer transition-all active:scale-95 shadow-sm"
                            >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                Rebalance
                            </button>
                            <button
                                onClick={() => setIsQuickStakeOpen(true)}
                                className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg shadow-indigo-600/20 flex items-center gap-2 cursor-pointer transition-all active:scale-95"
                            >
                                <ZapIcon className="w-4 h-4 text-amber-200" />
                                Quick Stake All
                            </button>
                            <div className="flex p-1.5 bg-slate-100 rounded-2xl border border-slate-200 dark:border-white/10 shadow-inner">
                                {(['ALL', 'MAJOR', 'LAYER1', 'DEFI'] as const).map(f => (
                                    <button 
                                        key={f}
                                        onClick={() => setFilter(f)}
                                        className={`px-5 py-2.5 text-[10px] font-black uppercase tracking-[0.15em] rounded-xl transition-all duration-300 ${filter === f ? 'bg-primary text-white dark:text-zinc-950 shadow-[0_0_20px_rgba(14,197,242,0.4)]' : 'text-zinc-950 dark:text-white hover:text-zinc-950 dark:text-white hover:bg-white'}`}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                    
                    <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-sm text-left">
                             <thead className="text-[9px] text-zinc-950 dark:text-white uppercase bg-slate-100 font-black tracking-[0.3em] border-b border-slate-100 dark:border-white/10">
                                 <tr>
                                    <th className="px-8 py-5">Asset Node</th>
                                    <th className="px-8 py-5 text-right">Authenticated Price</th>
                                    <th className="px-8 py-5 text-right">Your Holdings</th>
                                    <th className="px-8 py-5 text-right">Staked Balance</th>
                                    <th className="px-8 py-5 text-right">24H Velocity</th>
                                    <th className="px-8 py-5 text-center">Staked Status</th>
                                    <th className="px-8 py-5 text-center">Protocol Trend</th>
                                    <th className="px-8 py-5 text-right">Node Stability</th>
                                    <th className="px-8 py-5"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                 {filteredAssets.map(asset => {
                                     const holding = holdings.find(h => h.assetId === asset.id);
                                     const totalAmount = holding ? holding.amount : 0;
                                     const stakedAmount = holding ? (holding.stakedAmount || 0) : 0;
                                     const hasStaked = stakedAmount > 0;

                                     return (
                                         <tr key={asset.id} className="hover:bg-primary/5 transition-all group cursor-pointer" onClick={() => setSelectedAsset(asset)}>
                                             <td className="px-8 py-6">
                                                 <div className="flex items-center gap-4">
                                                     <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center border border-slate-200 dark:border-white/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] group-hover:border-primary/50 group-hover:shadow-[0_0_20px_rgba(14,197,242,0.2)] transition-all duration-500">
                                                         <asset.icon className="w-7 h-7 drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]" />
                                                     </div>
                                                     <div>
                                                         <p className="font-black text-zinc-950 dark:text-white text-lg tracking-tighter uppercase leading-none mb-1">{asset.name}</p>
                                                         <div className="flex items-center gap-2">
                                                             <span className="text-[9px] font-mono font-bold text-zinc-950 dark:text-white bg-slate-100 px-2 py-0.5 rounded tracking-[0.2em]">{asset.symbol}</span>
                                                             {holding?.walletAddress && (
                                                                 <span className="text-[8px] font-mono font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded flex items-center gap-1">
                                                                     <WalletIcon className="w-2.5 h-2.5" />
                                                                     {holding.walletAddress.substring(0, 6)}...{holding.walletAddress.substring(holding.walletAddress.length - 4)}
                                                                 </span>
                                                             )}
                                                         </div>
                                                     </div>
                                                 </div>
                                             </td>
                                             <td className="px-8 py-6 text-right">
                                                 <PriceDisplay price={asset.price} change={asset.change24h} />
                                             </td>
                                             <td className="px-8 py-6 text-right font-mono font-bold text-zinc-950 dark:text-white">
                                                 {totalAmount > 0 ? (
                                                     <div>
                                                         <p className="text-sm font-black">{totalAmount.toFixed(4)}</p>
                                                         <p className="text-[8px] text-zinc-950 dark:text-white uppercase font-bold tracking-widest mt-0.5">{(totalAmount * asset.price).toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</p>
                                                     </div>
                                                 ) : (
                                                     <span className="text-zinc-950 dark:text-white">—</span>
                                                 )}
                                             </td>
                                             <td className="px-8 py-6 text-right font-mono font-bold text-zinc-950 dark:text-white">
                                                 {stakedAmount > 0 ? (
                                                     <div>
                                                         <p className="text-sm font-black text-indigo-400">{stakedAmount.toFixed(4)}</p>
                                                         <p className="text-[8px] text-emerald-400 font-bold tracking-widest mt-0.5">+{holding?.stakingApr || 0}% APR</p>
                                                     </div>
                                                 ) : (
                                                     <span className="text-zinc-950 dark:text-white text-xs">—</span>
                                                 )}
                                             </td>
                                             <td className="px-8 py-6 text-right">
                                                 <div className={`inline-flex items-center gap-1.5 font-black text-sm tracking-tighter ${asset.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                     {asset.change24h >= 0 ? <TrendingUpIcon className="w-3.5 h-3.5" /> : <TrendingUpIcon className="w-3.5 h-3.5 transform -scale-y-100" />}
                                                     {Math.abs(asset.change24h).toFixed(2)}%
                                                 </div>
                                             </td>
                                             <td className="px-8 py-6 text-center">
                                                 {hasStaked ? (
                                                     <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[8px] font-black tracking-widest uppercase bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 shadow-[0_0_12px_rgba(99,102,241,0.2)] animate-pulse">
                                                         <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                                                         Staked
                                                     </span>
                                                 ) : totalAmount > 0 ? (
                                                     <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[8px] font-black tracking-widest uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                                                         <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                                                         Liquid
                                                     </span>
                                                 ) : (
                                                     <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[8px] font-black tracking-widest uppercase bg-slate-50 text-zinc-950 dark:text-white border border-black/5 dark:bg-slate-900">
                                                         <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
                                                         Unowned
                                                     </span>
                                                 )}
                                             </td>
                                             <td className="px-8 py-6">
                                                 <div className="flex justify-center group-hover:scale-110 transition-transform duration-700">
                                                     <Sparkline data={asset.priceHistory} color={asset.change24h >= 0 ? '#10b981' : '#ef4444'} />
                                                 </div>
                                             </td>
                                             <td className="px-8 py-6 text-right">
                                                 <p className="font-mono font-bold text-emerald-400 tracking-widest text-xs">99.9%</p>
                                                 <p className="text-[8px] text-zinc-950 dark:text-white font-bold uppercase tracking-widest mt-1">SECURE</p>
                                             </td>
                                             <td className="px-8 py-6 text-right">
                                                 <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transform translate-x-4 group-hover:translate-x-0 transition-all">
                                                     <button 
                                                         onClick={() => {
                                                             setDashboardStakingAssetId(asset.id);
                                                             const el = document.getElementById('staking-terminal-section');
                                                             if (el) el.scrollIntoView({ behavior: 'smooth' });
                                                         }}
                                                         className="px-3 py-2 text-[9px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 rounded-xl transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                                                         title={`Stake ${asset.symbol} for Variable Yield`}
                                                     >
                                                         <ZapIcon className="w-3 h-3 text-emerald-400" />
                                                         Stake
                                                     </button>
                                                     <button 
                                                         onClick={() => {
                                                             setSelectedAsset(asset);
                                                             setIsCryptoTradingModalOpen(true);
                                                         }}
                                                         className="px-5 py-2 text-[9px] font-black uppercase tracking-[0.25em] text-zinc-950 dark:text-white bg-white hover:bg-primary hover:text-zinc-950 rounded-xl shadow-xl transition-all active:scale-95 dark:bg-slate-800 cursor-pointer"
                                                     >
                                                         Trade
                                                     </button>
                                                 </div>
                                             </td>
                                         </tr>
                                     );
                                 })}
                             </tbody>
                        </table>
                    </div>
                </div>

                <div className="lg:col-span-4 space-y-6">
                     {/* Interactive Staking Calculator Widget */}
                     <InteractiveStakingCalculatorWidget
                         holdings={holdings}
                         cryptoAssets={cryptoAssets}
                         onStake={onStake}
                         onOpenStakingHub={() => setActiveDashboardTab('staking-hub')}
                         initialAssetId={dashboardStakingAssetId}
                     />

                     {/* Compact Yield Calculator with Active Trading Plan Yield Mapping */}
                     <YieldCalculatorCard
                         holdings={holdings}
                         cryptoAssets={cryptoAssets}
                         onStakeMore={() => setIsQuickStakeOpen(true)}
                         onOpenTradingPlans={() => setIsTradingPlansModalOpen(true)}
                     />

                     <StakingOverview 
                         holdings={holdings}
                         cryptoAssets={cryptoAssets}
                         onStake={onStake}
                         onUnstake={onUnstake}
                         onQuickStakeClick={() => setIsQuickStakeOpen(true)}
                         onOpenStakingHub={() => setActiveDashboardTab('staking-hub')}
                         externalSelectedAssetId={dashboardStakingAssetId}
                         onSelectAsset={setDashboardStakingAssetId}
                     />
                     <WalletDistribution holdings={holdings} cryptoAssets={cryptoAssets} />
                </div>
            </div>

            {/* Real-Time Crypto Trade Status History Component */}
            <TradeStatusHistory addNotification={addNotification} />
                </>
            )}

            <PortfolioPerformanceModal
                isOpen={isPerformanceModalOpen}
                onClose={() => setIsPerformanceModalOpen(false)}
                holdings={holdings}
                cryptoAssets={cryptoAssets}
            />

            <QuickStakeModal
                isOpen={isQuickStakeOpen}
                onClose={() => setIsQuickStakeOpen(false)}
                holdings={holdings}
                cryptoAssets={cryptoAssets}
                onStake={onStake}
            />

            <OneClickPortfolioRebalanceModal
                isOpen={isRebalanceModalOpen}
                onClose={() => setIsRebalanceModalOpen(false)}
                cryptoAssets={cryptoAssets}
                holdings={holdings}
                onBuy={onBuy}
                onSell={onSell}
                addNotification={addNotification}
            />

            <CryptoTradingPageModal
                isOpen={isCryptoTradingModalOpen}
                onClose={() => setIsCryptoTradingModalOpen(false)}
                checkingAccount={checkingAccount}
                accounts={accounts}
                isAuthenticated={isAuthenticated}
                onLogin={onLogin}
                onDepositFunds={onDepositFunds}
                cryptoAssets={cryptoAssets}
                holdings={holdings}
                setCryptoHoldings={setCryptoHoldings}
                onBuy={onBuy}
                onSell={onSell}
                addNotification={addNotification}
            />

            {/* Automated Trading Plans Strategy Selector Modal */}
            <TradingPlansModal
                isOpen={isTradingPlansModalOpen}
                onClose={() => setIsTradingPlansModalOpen(false)}
                addNotification={addNotification}
            />

            <CryptoWalletSignUpModal
                isOpen={isWalletModalOpen}
                onClose={() => setIsWalletModalOpen(false)}
                cryptoAssets={cryptoAssets}
                holdings={holdings}
                setCryptoHoldings={setCryptoHoldings}
                addNotification={addNotification}
            />
        </div>
    );
};
