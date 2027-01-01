import React, { useState, useMemo } from 'react';
import { CryptoHolding, CryptoAsset } from '../types';
import { 
    XIcon, 
    ZapIcon, 
    LockClosedIcon, 
    CheckCircleIcon, 
    ShieldCheckIcon, 
    ClockIcon, 
    SparklesIcon,
    ArrowRightIcon
} from './Icons';

interface QuickStakeModalProps {
    isOpen: boolean;
    onClose: () => void;
    holdings: CryptoHolding[];
    cryptoAssets: CryptoAsset[];
    onStake?: (assetId: string, amount: number, apr: number) => boolean;
    onSuccess?: (msg: string) => void;
}

const STAKING_APRS: Record<string, number> = {
    btc: 3.5,
    eth: 5.2,
    sol: 7.8,
    ada: 4.2,
    dot: 11.4
};

export const QuickStakeModal: React.FC<QuickStakeModalProps> = ({
    isOpen,
    onClose,
    holdings,
    cryptoAssets,
    onStake,
    onSuccess
}) => {
    const [isExecuting, setIsExecuting] = useState(false);
    const [currentStepIndex, setCurrentStepIndex] = useState(-1);
    const [completed, setCompleted] = useState(false);

    // Detect all liquid assets with positive balance > 0.0001
    const eligibleAssets = useMemo(() => {
        return holdings
            .map(h => {
                const liquid = Math.max(0, h.amount - (h.stakedAmount || 0));
                const asset = cryptoAssets.find(a => a.id === h.assetId);
                const apr = STAKING_APRS[h.assetId] || 4.5;
                const price = asset?.price || 1;
                const usdVal = liquid * price;
                const monthlyYield = liquid * (apr / 100) * (30 / 365);
                const monthlyYieldUsd = monthlyYield * price;

                return {
                    assetId: h.assetId,
                    name: asset?.name || h.assetId.toUpperCase(),
                    symbol: asset?.symbol || h.assetId.toUpperCase(),
                    price,
                    liquidAmount: liquid,
                    usdValue: usdVal,
                    apr,
                    monthlyYield,
                    monthlyYieldUsd,
                    icon: asset?.icon
                };
            })
            .filter(item => item.liquidAmount > 0.0001);
    }, [holdings, cryptoAssets]);

    const totalLiquidUsd = useMemo(() => {
        return eligibleAssets.reduce((sum, a) => sum + a.usdValue, 0);
    }, [eligibleAssets]);

    const total30dYieldUsd = useMemo(() => {
        return eligibleAssets.reduce((sum, a) => sum + a.monthlyYieldUsd, 0);
    }, [eligibleAssets]);

    const averageApr = useMemo(() => {
        if (totalLiquidUsd <= 0) return 0;
        const weighted = eligibleAssets.reduce((sum, a) => sum + (a.apr * a.usdValue), 0);
        return weighted / totalLiquidUsd;
    }, [eligibleAssets, totalLiquidUsd]);

    if (!isOpen) return null;

    const handleConfirmStakeAll = async () => {
        if (!onStake || eligibleAssets.length === 0) return;
        setIsExecuting(true);

        for (let i = 0; i < eligibleAssets.length; i++) {
            setCurrentStepIndex(i);
            const target = eligibleAssets[i];
            await new Promise(res => setTimeout(res, 600)); // Simulate smart contract handshake
            onStake(target.assetId, target.liquidAmount, target.apr);
        }

        setIsExecuting(false);
        setCompleted(true);
        if (onSuccess) {
            onSuccess(`Successfully locked ${eligibleAssets.length} digital asset pools totaling $${totalLiquidUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}!`);
        }
        setTimeout(() => {
            setCompleted(false);
            setCurrentStepIndex(-1);
            onClose();
        }, 1800);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="p-6 sm:p-8 bg-gradient-to-r from-slate-900 via-indigo-950/50 to-slate-900 border-b border-slate-700/80 flex justify-between items-start">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-tr from-amber-500/20 to-indigo-500/20 border border-amber-500/30 rounded-2xl text-amber-400">
                            <ZapIcon className="w-7 h-7" />
                        </div>
                        <div>
                            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-amber-500/10 border border-amber-500/30 rounded-full mb-1">
                                <SparklesIcon className="w-3 h-3 text-amber-400" />
                                <span className="text-[9px] font-black text-amber-300 uppercase tracking-widest">
                                    Instant Liquid Lock
                                </span>
                            </div>
                            <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
                                Quick Stake All Assets
                            </h3>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">
                                Automatically detects all liquid holdings and commits them to yield contracts with a single confirmation.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={isExecuting}
                        className="p-2.5 text-slate-400 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                        title="Close Modal"
                    >
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 sm:p-8 space-y-6 overflow-y-auto custom-scrollbar flex-1">
                    {eligibleAssets.length === 0 ? (
                        <div className="py-12 text-center space-y-3">
                            <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 mx-auto flex items-center justify-center text-slate-400">
                                <LockClosedIcon className="w-6 h-6" />
                            </div>
                            <h4 className="text-sm font-black text-white uppercase">All Holdings Already Staked</h4>
                            <p className="text-xs text-slate-400 font-mono max-w-sm mx-auto">
                                100% of your liquid wallet balance is already actively earning interest across smart contracts.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Summary Metrics Banner */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                                <div>
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Eligible Assets</span>
                                    <span className="text-xl font-black font-mono text-white mt-0.5 block">
                                        {eligibleAssets.length} Tokens
                                    </span>
                                </div>
                                <div>
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Total Liquid Value</span>
                                    <span className="text-xl font-black font-mono text-emerald-400 mt-0.5 block">
                                        ${totalLiquidUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Average APR</span>
                                    <span className="text-xl font-black font-mono text-indigo-400 mt-0.5 block">
                                        {averageApr.toFixed(1)}% APR
                                    </span>
                                </div>
                            </div>

                            {/* Detected Tokens List */}
                            <div className="space-y-3">
                                <div className="flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                                    <span>Detected Liquid Asset</span>
                                    <span>Stake Amount & Estimated 30D Yield</span>
                                </div>

                                <div className="space-y-2">
                                    {eligibleAssets.map((asset, idx) => {
                                        const isCurrent = isExecuting && currentStepIndex === idx;
                                        const isDone = isExecuting && currentStepIndex > idx;

                                        return (
                                            <div
                                                key={asset.assetId}
                                                className={`p-4 rounded-2xl border flex justify-between items-center transition-all ${
                                                    isCurrent
                                                        ? 'bg-indigo-950/60 border-indigo-500 shadow-lg shadow-indigo-500/20 animate-pulse'
                                                        : isDone
                                                        ? 'bg-emerald-950/20 border-emerald-500/40'
                                                        : 'bg-slate-800/60 border-slate-700/60'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center p-1.5 font-black font-mono text-xs text-white">
                                                        {asset.icon ? <asset.icon className="w-6 h-6 object-contain" /> : asset.symbol}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm font-black text-white uppercase">{asset.name}</span>
                                                            <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                                                +{asset.apr}% APR
                                                            </span>
                                                        </div>
                                                        <span className="text-[10px] font-mono text-slate-400">
                                                            Price: ${asset.price.toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="text-right">
                                                    <span className="text-sm font-black font-mono text-white block">
                                                        {asset.liquidAmount.toFixed(4)} {asset.symbol}
                                                    </span>
                                                    <span className="text-[10px] font-mono text-emerald-400 block font-bold">
                                                        +${asset.monthlyYieldUsd.toFixed(2)} est. 30d yield
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Lock Terms Notice */}
                            <div className="bg-indigo-950/30 border border-indigo-500/20 p-4 rounded-2xl flex items-start gap-3">
                                <ClockIcon className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                                <div className="text-xs text-slate-300 leading-relaxed font-mono">
                                    <strong className="text-white uppercase font-black">30-Day Withdrawal Lock Period:</strong> By confirming, all listed liquid holdings will be committed to their respective yield protocols for a minimum lock period of 30 days. Daily interest is compounded automatically.
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="p-6 bg-slate-950 border-t border-slate-800 flex justify-between items-center">
                    <button
                        onClick={onClose}
                        disabled={isExecuting}
                        className="px-5 py-3 text-slate-400 hover:text-white text-xs font-black uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
                    >
                        Cancel
                    </button>

                    {eligibleAssets.length > 0 && (
                        <button
                            onClick={handleConfirmStakeAll}
                            disabled={isExecuting || completed}
                            className="px-8 py-3.5 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-[0.15em] rounded-2xl shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
                        >
                            {isExecuting ? (
                                <>
                                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                                    Locking Assets ({currentStepIndex + 1}/{eligibleAssets.length})...
                                </>
                            ) : completed ? (
                                <>
                                    <CheckCircleIcon className="w-4 h-4 text-emerald-300" />
                                    All Assets Locked!
                                </>
                            ) : (
                                <>
                                    <ZapIcon className="w-4 h-4 text-amber-200" />
                                    Confirm & Stake All (${totalLiquidUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })})
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
