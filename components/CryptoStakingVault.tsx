import React, { useState, useEffect, useMemo } from 'react';
import { 
    LockClosedIcon, 
    CheckCircleIcon, 
    ArrowUpCircleIcon, 
    ClockIcon, 
    SparklesIcon, 
    DocumentTextIcon, 
    ArrowPathIcon,
    ShieldCheckIcon,
    BellIcon
} from './Icons';
import { StakingRewardsHistoryModal } from './StakingRewardsHistoryModal';
import { StakingAprAlertModal, StakingAprAlertConfig } from './StakingAprAlertModal';
import { AlertTriangle } from 'lucide-react';

interface CryptoStakingVaultProps {
    onOpenRewardsHistory?: () => void;
    initialStakedAmount?: number;
    addNotification?: (type: any, title: string, message: string) => void;
}

export const CryptoStakingVault: React.FC<CryptoStakingVaultProps> = ({
    onOpenRewardsHistory,
    initialStakedAmount = 8450,
    addNotification
}) => {
    const [amount, setAmount] = useState('');
    const [isStaking, setIsStaking] = useState(false);
    const [stakedAmount, setStakedAmount] = useState(initialStakedAmount);
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [isAprAlertModalOpen, setIsAprAlertModalOpen] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Dynamic Variable APR Rate
    const [vaultApr, setVaultApr] = useState<number>(12.0);

    // Staking APR Threshold Alert Configuration
    const [alertConfig, setAlertConfig] = useState<StakingAprAlertConfig>(() => {
        try {
            const saved = localStorage.getItem('fpb_staking_apr_alert_config');
            if (saved) return JSON.parse(saved);
        } catch {
            // fallback
        }
        return {
            enabled: true,
            thresholdApr: 11.0,
            notifyOnBreach: true,
            soundEnabled: true
        };
    });

    // Check threshold breach
    const isThresholdBreached = alertConfig.enabled && vaultApr < alertConfig.thresholdApr;

    // Reactively trigger notification on rate changes if breached
    useEffect(() => {
        if (alertConfig.enabled && vaultApr < alertConfig.thresholdApr && addNotification) {
            addNotification(
                'ALERT',
                'Staking APR Threshold Breached',
                `Vault variable rate dropped to ${vaultApr.toFixed(1)}% APR, falling below your alert threshold of ${alertConfig.thresholdApr.toFixed(1)}%! Review your staking strategy.`
            );
        }
    }, [vaultApr, alertConfig.enabled, alertConfig.thresholdApr, addNotification]);

    // 30-Day Lock Period State & Timer
    const [lockStartTime, setLockStartTime] = useState<number>(() => Date.now() - (12.4 * 24 * 3600 * 1000)); // Default: 12.4 days into 30-day epoch
    const LOCK_PERIOD_DAYS = 30;
    const LOCK_PERIOD_MS = LOCK_PERIOD_DAYS * 24 * 3600 * 1000;

    const [currentTime, setCurrentTime] = useState<number>(Date.now());

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // Lock calculations
    const { elapsedMs, remainingMs, progressPercent, formattedRemaining, daysElapsed, daysRemaining } = useMemo(() => {
        const elapsed = Math.max(0, Math.min(LOCK_PERIOD_MS, currentTime - lockStartTime));
        const remaining = Math.max(0, LOCK_PERIOD_MS - elapsed);
        const percent = Math.min(100, Math.max(0, (elapsed / LOCK_PERIOD_MS) * 100));

        const totalSeconds = Math.floor(remaining / 1000);
        const days = Math.floor(totalSeconds / (3600 * 24));
        const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        const formatted = `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
        const elapsedDaysFloat = (elapsed / (24 * 3600 * 1000)).toFixed(1);

        return {
            elapsedMs: elapsed,
            remainingMs: remaining,
            progressPercent: percent,
            formattedRemaining: formatted,
            daysElapsed: elapsedDaysFloat,
            daysRemaining: days
        };
    }, [currentTime, lockStartTime, LOCK_PERIOD_MS]);

    // Staking Earnings Estimator State
    const [estimatorAmount, setEstimatorAmount] = useState<number>(5000);
    const ESTIMATOR_APR = 12.0; // 12% APR

    // Projected calculations
    const projections = useMemo(() => {
        const calculateEarnings = (days: number) => {
            return estimatorAmount * (ESTIMATOR_APR / 100) * (days / 365);
        };

        const earn30 = calculateEarnings(30);
        const earn60 = calculateEarnings(60);
        const earn90 = calculateEarnings(90);

        return {
            days30: { earnings: earn30, total: estimatorAmount + earn30 },
            days60: { earnings: earn60, total: estimatorAmount + earn60 },
            days90: { earnings: earn90, total: estimatorAmount + earn90 },
            dailyRate: estimatorAmount * (ESTIMATOR_APR / 100) / 365
        };
    }, [estimatorAmount, ESTIMATOR_APR]);

    const handleStake = () => {
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount) || numAmount <= 0) return;

        setIsStaking(true);
        setSuccessMessage(null);

        setTimeout(() => {
            setStakedAmount(prev => prev + numAmount);
            setLockStartTime(Date.now()); // Restart or extend 30-day smart contract lock
            setAmount('');
            setIsStaking(false);
            setSuccessMessage(`Successfully committed $${numAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} into the 30-day staking vault!`);
            setTimeout(() => setSuccessMessage(null), 5000);
        }, 1200);
    };

    const handleApplyEstimatorToInput = () => {
        setAmount(estimatorAmount.toString());
    };

    return (
        <div className="bg-slate-900 border border-slate-700/80 p-6 sm:p-8 rounded-[2.5rem] shadow-2xl flex flex-col space-y-7 relative overflow-hidden">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <div className="p-3.5 bg-indigo-500/20 rounded-2xl border border-indigo-500/30 text-indigo-400">
                        <LockClosedIcon className="w-7 h-7" />
                    </div>
                    <div>
                        <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-indigo-500/10 border border-indigo-500/30 rounded-full mb-1">
                            <ShieldCheckIcon className="w-3 h-3 text-indigo-400" />
                            <span className="text-[9px] font-black text-indigo-300 uppercase tracking-widest">Sovereign Smart Vault</span>
                        </div>
                        <h3 className="text-xl font-black text-white uppercase tracking-tight">Crypto Staking Vault</h3>
                        <p className="text-xs text-indigo-300 font-mono">Lock digital assets for 30-day cycles at {vaultApr.toFixed(1)}% APR.</p>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-stretch sm:self-auto">
                    {/* Staking APR Threshold Alert Trigger Button */}
                    <button
                        onClick={() => setIsAprAlertModalOpen(true)}
                        className={`flex-1 sm:flex-none px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                            isThresholdBreached
                                ? 'bg-rose-950/60 border-rose-500/50 text-rose-300 animate-pulse'
                                : alertConfig.enabled
                                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border-slate-700'
                        }`}
                        title="Configure Staking APR Threshold Alert"
                    >
                        {isThresholdBreached ? (
                            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                        ) : (
                            <BellIcon className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                        <span>
                            {isThresholdBreached
                                ? `APR Alert: <${alertConfig.thresholdApr.toFixed(1)}%`
                                : alertConfig.enabled
                                ? `APR Alert (${alertConfig.thresholdApr.toFixed(1)}%)`
                                : 'Set APR Alert'}
                        </span>
                    </button>

                    <button
                        onClick={() => {
                            if (onOpenRewardsHistory) onOpenRewardsHistory();
                            else setIsHistoryModalOpen(true);
                        }}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0"
                    >
                        <DocumentTextIcon className="w-4 h-4 text-indigo-400" />
                        Rewards History
                    </button>
                </div>
            </div>

            {/* Active Stake Summary Card */}
            <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Active Staked Principal</span>
                    <span className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono mt-0.5 block">
                        ${stakedAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                </div>
                <div className="text-left sm:text-right">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Contract Interest Rate</span>
                    <div className="flex sm:justify-end items-center gap-2">
                        <span className="text-base sm:text-lg font-black text-indigo-300 font-mono">{vaultApr.toFixed(1)}% Variable APR</span>
                        {isThresholdBreached && (
                            <span className="px-1.5 py-0.5 bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[9px] font-mono font-bold rounded">
                                BELOW TRIGGER
                            </span>
                        )}
                    </div>
                    <button
                        onClick={() => setIsAprAlertModalOpen(true)}
                        className="text-[9px] text-slate-400 hover:text-amber-300 font-mono flex items-center sm:justify-end gap-1 mt-0.5 cursor-pointer"
                    >
                        <BellIcon className="w-3 h-3 text-amber-400" />
                        {alertConfig.enabled ? `Alert trigger: < ${alertConfig.thresholdApr.toFixed(1)}%` : 'Configure Alert Trigger'}
                    </button>
                </div>
            </div>

            {/* 30-DAY WITHDRAWAL LOCK PERIOD TRACKER WITH SUBTLE PROGRESS BAR ANIMATION */}
            <div className="bg-slate-950/70 border border-slate-800 p-5 rounded-2xl space-y-3 relative overflow-hidden">
                <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                        <ClockIcon className="w-4 h-4 text-indigo-400 animate-pulse" />
                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-wider">
                            30-Day Withdrawal Lock Period
                        </span>
                    </div>
                    <span className="text-[10px] font-mono text-indigo-400 font-bold bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                        {progressPercent.toFixed(1)}% Elapsed
                    </span>
                </div>

                {/* Subtle Animated Progress Bar Container */}
                <div className="relative w-full h-3.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    {/* Background track stripes */}
                    <div 
                        className="h-full rounded-full transition-all duration-1000 ease-out relative overflow-hidden bg-gradient-to-r from-indigo-600 via-indigo-400 to-indigo-500"
                        style={{ width: `${progressPercent}%` }}
                    >
                        {/* Continuous Subtle Shimmer / Wave Animation */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full animate-[shimmer_2.5s_infinite]" />
                    </div>

                    {/* Subtle Pulsing Beacon at current progress */}
                    <div 
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)] transition-all duration-1000 pointer-events-none"
                        style={{ left: `${Math.max(2, Math.min(98, progressPercent))}%` }}
                    />
                </div>

                {/* Countdown and Status Breakdown */}
                <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 pt-1">
                    <span>
                        Day <strong className="text-white">{daysElapsed}</strong> of {LOCK_PERIOD_DAYS} ({daysRemaining} days remaining)
                    </span>
                    <span className="text-emerald-400 font-bold">
                        Unlocks in: <strong className="text-white">{formattedRemaining}</strong>
                    </span>
                </div>
            </div>

            {/* STAKING EARNINGS ESTIMATOR SLIDER */}
            <div className="bg-slate-800/60 border border-slate-700/80 p-5 rounded-2xl space-y-4">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <SparklesIcon className="w-4 h-4 text-indigo-400" />
                        <h4 className="text-xs font-black text-white uppercase tracking-wider">
                            Staking Earnings Estimator
                        </h4>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold">
                        @ {ESTIMATOR_APR}% APR
                    </span>
                </div>

                {/* Amount Slider & Presets */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            Estimated Deposit
                        </span>
                        <span className="text-lg font-black font-mono text-white">
                            ${estimatorAmount.toLocaleString()}
                        </span>
                    </div>

                    <input
                        type="range"
                        min="100"
                        max="50000"
                        step="100"
                        value={estimatorAmount}
                        onChange={(e) => setEstimatorAmount(Number(e.target.value))}
                        className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />

                    {/* Quick Preset Buttons */}
                    <div className="flex gap-2">
                        {[1000, 2500, 5000, 10000, 25000].map((preset) => (
                            <button
                                key={preset}
                                onClick={() => setEstimatorAmount(preset)}
                                className={`px-2.5 py-1 text-[9px] font-mono font-bold rounded-lg border transition-all cursor-pointer ${
                                    estimatorAmount === preset
                                        ? 'bg-indigo-600 text-white border-indigo-500'
                                        : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                                }`}
                            >
                                ${preset >= 1000 ? `${preset / 1000}k` : preset}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Projections across 30, 60, and 90 days */}
                <div className="grid grid-cols-3 gap-2.5 pt-2">
                    {/* 30 Days */}
                    <div className="bg-slate-900/90 border border-slate-700/80 p-3 rounded-xl flex flex-col justify-between">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">30 Days</span>
                        <div className="my-1.5">
                            <span className="text-sm font-black font-mono text-emerald-400 block">
                                +${projections.days30.earnings.toFixed(2)}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono">
                                Total: ${projections.days30.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </span>
                        </div>
                        <span className="text-[8px] font-mono text-indigo-300 font-bold uppercase">1 Month Epoch</span>
                    </div>

                    {/* 60 Days */}
                    <div className="bg-slate-900/90 border border-slate-700/80 p-3 rounded-xl flex flex-col justify-between">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">60 Days</span>
                        <div className="my-1.5">
                            <span className="text-sm font-black font-mono text-emerald-400 block">
                                +${projections.days60.earnings.toFixed(2)}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono">
                                Total: ${projections.days60.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </span>
                        </div>
                        <span className="text-[8px] font-mono text-indigo-300 font-bold uppercase">2 Month Compound</span>
                    </div>

                    {/* 90 Days */}
                    <div className="bg-slate-900/90 border border-indigo-500/40 p-3 rounded-xl flex flex-col justify-between relative overflow-hidden">
                        <div className="absolute top-0 right-0 px-1.5 py-0.5 bg-indigo-500 text-white text-[7px] font-black uppercase tracking-wider rounded-bl-lg">
                            Optimal
                        </div>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">90 Days</span>
                        <div className="my-1.5">
                            <span className="text-sm font-black font-mono text-emerald-400 block">
                                +${projections.days90.earnings.toFixed(2)}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono">
                                Total: ${projections.days90.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            </span>
                        </div>
                        <span className="text-[8px] font-mono text-indigo-300 font-bold uppercase">Quarterly Max</span>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button
                        onClick={handleApplyEstimatorToInput}
                        className="text-[10px] font-black text-indigo-400 hover:text-indigo-300 uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                    >
                        Apply ${estimatorAmount.toLocaleString()} to Stake Form ↓
                    </button>
                </div>
            </div>

            {/* Commitment Form */}
            <div className="space-y-4">
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-black">$</span>
                    <input
                        type="number"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3.5 pl-8 pr-4 text-white font-mono focus:border-indigo-500 outline-none text-sm"
                    />
                </div>

                {successMessage && (
                    <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded-xl flex items-center gap-2 text-emerald-300 text-xs font-mono">
                        <CheckCircleIcon className="w-4 h-4 shrink-0 text-emerald-400" />
                        {successMessage}
                    </div>
                )}

                <button
                    onClick={handleStake}
                    disabled={!amount || isStaking || parseFloat(amount) <= 0}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 cursor-pointer active:scale-[0.99]"
                >
                    {isStaking ? (
                        <>
                            <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                            Broadcasting Smart Contract Stake...
                        </>
                    ) : (
                        <>
                            <ArrowUpCircleIcon className="w-5 h-5" />
                            Lock Funds (30-Day Period)
                        </>
                    )}
                </button>
            </div>
            
            <p className="text-[10px] text-slate-500 text-center font-mono leading-relaxed">
                Funds deposited to the staking vault are locked in an audited smart contract for 30 days and cannot be withdrawn early without penalty.
            </p>

            {/* Standalone rewards history modal */}
            <StakingRewardsHistoryModal
                isOpen={isHistoryModalOpen}
                onClose={() => setIsHistoryModalOpen(false)}
                activeStakedTotalUsd={stakedAmount}
            />

            {/* Staking APR Threshold Alert Modal */}
            <StakingAprAlertModal
                isOpen={isAprAlertModalOpen}
                onClose={() => setIsAprAlertModalOpen(false)}
                currentVaultApr={vaultApr}
                onSimulateRateChange={(newRate) => setVaultApr(newRate)}
                onTriggerNotification={(title, message) => {
                    if (addNotification) {
                        addNotification('ALERT', title, message);
                    }
                }}
                onSaveConfig={(cfg) => setAlertConfig(cfg)}
            />
        </div>
    );
};
