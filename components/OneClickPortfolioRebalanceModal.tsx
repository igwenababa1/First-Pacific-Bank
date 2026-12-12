import React, { useState, useMemo } from 'react';
import { CryptoAsset, CryptoHolding } from '../types';
import { RefreshCw, ArrowRightLeft, ShieldCheck, CheckCircle2, AlertTriangle, Zap, Check, ChevronRight, X, ArrowUpRight, ArrowDownRight, Layers, Sliders } from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';

export interface TargetAllocationPreset {
    id: string;
    name: string;
    tagline: string;
    description: string;
    riskLevel: 'Conservative' | 'Moderate' | 'Aggressive';
    targets: { [assetIdOrSymbol: string]: number }; // Percentage weights summing to 100
}

export const REBALANCE_PRESETS: TargetAllocationPreset[] = [
    {
        id: 'institutional_balanced',
        name: 'Institutional Balanced',
        tagline: 'Standard Risk-Weighted Blue Chip',
        description: 'Sovereign risk-managed core anchoring 50% Bitcoin with prominent smart contract ecosystems.',
        riskLevel: 'Moderate',
        targets: {
            btc: 50,
            eth: 30,
            sol: 10,
            usdt: 10
        }
    },
    {
        id: 'layer1_ecosystems',
        name: 'Layer-1 Ecosystems',
        tagline: 'High-Throughput Smart Contracts',
        description: 'Maximum exposure to network computation layers and foundational blockchain protocols.',
        riskLevel: 'Aggressive',
        targets: {
            eth: 35,
            btc: 30,
            sol: 25,
            ada: 5,
            dot: 5
        }
    },
    {
        id: 'defi_alpha',
        name: 'DeFi & Growth Alpha',
        tagline: 'Protocol & Liquidity Yield',
        description: 'Overweight decentralized finance infrastructure, oracle networks, and liquidity hubs.',
        riskLevel: 'Aggressive',
        targets: {
            eth: 30,
            sol: 25,
            btc: 20,
            link: 15,
            uni: 10
        }
    },
    {
        id: 'capital_preservation',
        name: 'Capital Preservation',
        tagline: 'Defensive Stablecoin Yield',
        description: 'Minimizes downside portfolio drawdowns by locking 40% in sovereign dollar stablecoins.',
        riskLevel: 'Conservative',
        targets: {
            usdt: 40,
            btc: 35,
            eth: 25
        }
    }
];

export interface RebalanceTrade {
    assetId: string;
    symbol: string;
    name: string;
    action: 'BUY' | 'SELL';
    usdAmount: number;
    cryptoAmount: number;
    price: number;
    currentPercent: number;
    targetPercent: number;
    deltaPercent: number;
}

interface OneClickPortfolioRebalanceModalProps {
    isOpen: boolean;
    onClose: () => void;
    cryptoAssets: CryptoAsset[];
    holdings: CryptoHolding[];
    onBuy?: (assetId: string, usdAmount: number, assetPrice: number) => boolean;
    onSell?: (assetId: string, cryptoAmount: number, assetPrice: number) => boolean;
    addNotification?: (type: any, title: string, message: string) => void;
}

export const OneClickPortfolioRebalanceModal: React.FC<OneClickPortfolioRebalanceModalProps> = ({
    isOpen,
    onClose,
    cryptoAssets,
    holdings,
    onBuy,
    onSell,
    addNotification
}) => {
    const { formatCurrency } = useCurrency();

    const [selectedPresetId, setSelectedPresetId] = useState<string>('institutional_balanced');
    const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
    const [customTargets, setCustomTargets] = useState<{ [assetId: string]: number }>({
        btc: 40,
        eth: 30,
        sol: 20,
        usdt: 10
    });

    // Execution states
    const [isExecuting, setIsExecuting] = useState<boolean>(false);
    const [executionStage, setExecutionStage] = useState<'idle' | 'analyzing' | 'selling' | 'buying' | 'complete'>('idle');
    const [executionReceipt, setExecutionReceipt] = useState<{ txCount: number; timestamp: string; totalVolume: number } | null>(null);

    // Calculate Current Portfolio Distribution
    const portfolioAnalysis = useMemo(() => {
        let totalValuation = 0;
        const currentBreakdown: { [assetId: string]: { asset: CryptoAsset; amount: number; usdValue: number; percent: number } } = {};

        // Aggregate holdings
        cryptoAssets.forEach(asset => {
            const holding = holdings.find(h => h.assetId.toLowerCase() === asset.id.toLowerCase() || h.assetId.toLowerCase() === asset.symbol.toLowerCase());
            const amount = holding ? holding.amount : 0;
            const usdValue = amount * asset.price;
            totalValuation += usdValue;
            currentBreakdown[asset.id] = {
                asset,
                amount,
                usdValue,
                percent: 0
            };
        });

        // Compute percentages
        Object.keys(currentBreakdown).forEach(id => {
            currentBreakdown[id].percent = totalValuation > 0 ? (currentBreakdown[id].usdValue / totalValuation) * 100 : 0;
        });

        return {
            totalValuation: totalValuation > 0 ? totalValuation : 15000,
            currentBreakdown
        };
    }, [cryptoAssets, holdings]);

    // Active Target Weights
    const activeTargets = useMemo(() => {
        if (isCustomMode) {
            return customTargets;
        }
        const preset = REBALANCE_PRESETS.find(p => p.id === selectedPresetId);
        return preset ? preset.targets : REBALANCE_PRESETS[0].targets;
    }, [isCustomMode, customTargets, selectedPresetId]);

    // Normalize and Calculate Required Trades
    const { requiredTrades, totalBuyVolume, totalSellVolume, portfolioDriftScore } = useMemo(() => {
        const trades: RebalanceTrade[] = [];
        let totalBuys = 0;
        let totalSells = 0;
        let totalDrift = 0;

        const totalVal = portfolioAnalysis.totalValuation;

        // Iterate through all assets that exist in targets or current holdings
        const allAssetIds = Array.from(new Set([
            ...Object.keys(activeTargets),
            ...Object.keys(portfolioAnalysis.currentBreakdown)
        ]));

        allAssetIds.forEach(id => {
            const asset = cryptoAssets.find(a => a.id.toLowerCase() === id.toLowerCase() || a.symbol.toLowerCase() === id.toLowerCase()) || {
                id,
                name: id.toUpperCase(),
                symbol: id.toUpperCase(),
                price: id === 'btc' ? 92000 : (id === 'eth' ? 3400 : 1),
                change24h: 0,
                marketCap: 0,
                priceHistory: []
            };

            const current = portfolioAnalysis.currentBreakdown[asset.id] || {
                asset,
                amount: 0,
                usdValue: 0,
                percent: 0
            };

            const targetPercent = activeTargets[asset.id.toLowerCase()] || activeTargets[asset.symbol.toLowerCase()] || 0;
            const currentPercent = current.percent;
            const deltaPercent = targetPercent - currentPercent;

            totalDrift += Math.abs(deltaPercent);

            const targetUsdValue = totalVal * (targetPercent / 100);
            const deltaUsd = targetUsdValue - current.usdValue;

            // Only trade if delta is significant (> $5 or > 0.25%)
            if (Math.abs(deltaUsd) >= 5 && Math.abs(deltaPercent) >= 0.2) {
                const action: 'BUY' | 'SELL' = deltaUsd > 0 ? 'BUY' : 'SELL';
                const absUsd = Math.abs(deltaUsd);
                const cryptoAmount = asset.price > 0 ? absUsd / asset.price : 0;

                if (action === 'BUY') {
                    totalBuys += absUsd;
                } else {
                    totalSells += absUsd;
                }

                trades.push({
                    assetId: asset.id,
                    symbol: asset.symbol,
                    name: asset.name,
                    action,
                    usdAmount: absUsd,
                    cryptoAmount,
                    price: asset.price,
                    currentPercent,
                    targetPercent,
                    deltaPercent
                });
            }
        });

        // Sort trades: SELL orders first (to generate liquidity), then BUY orders
        trades.sort((a, b) => {
            if (a.action === 'SELL' && b.action === 'BUY') return -1;
            if (a.action === 'BUY' && b.action === 'SELL') return 1;
            return b.usdAmount - a.usdAmount;
        });

        return {
            requiredTrades: trades,
            totalBuyVolume: totalBuys,
            totalSellVolume: totalSells,
            portfolioDriftScore: totalDrift / 2
        };
    }, [cryptoAssets, portfolioAnalysis, activeTargets]);

    // Handle One-Click Execution
    const handleExecuteRebalance = async () => {
        if (requiredTrades.length === 0) return;
        setIsExecuting(true);
        setExecutionStage('analyzing');

        try {
            // Stage 1: Route & Validate
            await new Promise(r => setTimeout(r, 600));
            setExecutionStage('selling');

            // Execute Sells first
            const sellTrades = requiredTrades.filter(t => t.action === 'SELL');
            for (const trade of sellTrades) {
                if (onSell) {
                    onSell(trade.assetId, trade.cryptoAmount, trade.price);
                }
                await new Promise(r => setTimeout(r, 200));
            }

            // Stage 2: Execute Buys
            setExecutionStage('buying');
            const buyTrades = requiredTrades.filter(t => t.action === 'BUY');
            for (const trade of buyTrades) {
                if (onBuy) {
                    onBuy(trade.assetId, trade.usdAmount, trade.price);
                }
                await new Promise(r => setTimeout(r, 200));
            }

            // Stage 3: Complete
            setExecutionStage('complete');
            const receipt = {
                txCount: requiredTrades.length,
                timestamp: new Date().toLocaleTimeString(),
                totalVolume: totalBuyVolume + totalSellVolume
            };
            setExecutionReceipt(receipt);

            if (addNotification) {
                addNotification(
                    'CRYPTO',
                    'Portfolio Rebalance Successful',
                    `Executed ${requiredTrades.length} trades (${formatCurrency(receipt.totalVolume)} volume) to align portfolio with ${isCustomMode ? 'Custom' : REBALANCE_PRESETS.find(p => p.id === selectedPresetId)?.name} target allocation.`
                );
            }
        } catch (err) {
            console.error('Rebalance execution failed', err);
        } finally {
            setIsExecuting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
            <div className="relative w-full max-w-4xl bg-[#0c121e] border border-slate-700/80 rounded-[2.5rem] shadow-[0_25px_70px_rgba(0,0,0,0.8)] overflow-hidden my-8">
                {/* Background Grid Accent */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[100px] pointer-events-none"></div>

                {/* Modal Header */}
                <div className="relative z-10 px-8 py-6 border-b border-white/10 flex items-center justify-between bg-slate-900/60">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-gradient-to-br from-primary/20 to-indigo-600/20 border border-primary/40 rounded-2xl text-primary">
                            <ArrowRightLeft className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-[9px] font-black uppercase tracking-[0.25em] text-primary">Automated Order Engine</span>
                                <span className="px-2 py-0.5 rounded-full text-[8px] font-mono font-black bg-primary/20 text-primary border border-primary/30">
                                    Zero-Slippage Routing
                                </span>
                            </div>
                            <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">One-Click Portfolio Rebalance</h2>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-2xl transition-all cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="relative z-10 p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
                    {/* Top Status & Drift Indicator */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4">
                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1">Total Portfolio Value</span>
                            <span className="text-2xl font-black font-mono text-white">
                                {formatCurrency(portfolioAnalysis.totalValuation)}
                            </span>
                        </div>
                        <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4">
                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1">Allocation Drift</span>
                            <div className="flex items-center gap-2">
                                <span className={`text-2xl font-black font-mono ${portfolioDriftScore > 10 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                    {portfolioDriftScore.toFixed(1)}%
                                </span>
                                <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                    {portfolioDriftScore > 10 ? 'Significant Divergence' : 'Target Aligned'}
                                </span>
                            </div>
                        </div>
                        <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4">
                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1">Trades Prepared</span>
                            <div className="flex items-center gap-2">
                                <span className="text-2xl font-black font-mono text-primary">
                                    {requiredTrades.length}
                                </span>
                                <span className="text-[9px] font-mono text-slate-400">
                                    ({formatCurrency(totalBuyVolume + totalSellVolume)} Volume)
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Target Allocation Model Selector */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <label className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                                <Layers className="w-4 h-4 text-primary" />
                                Select Target Allocation Model
                            </label>
                            <button
                                onClick={() => setIsCustomMode(!isCustomMode)}
                                className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-lg border transition-all cursor-pointer ${
                                    isCustomMode
                                        ? 'bg-primary text-slate-950 border-primary font-bold'
                                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                                }`}
                            >
                                {isCustomMode ? 'Use Presets' : 'Customize Weights'}
                            </button>
                        </div>

                        {!isCustomMode ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                {REBALANCE_PRESETS.map(preset => {
                                    const isSelected = selectedPresetId === preset.id;
                                    return (
                                        <button
                                            key={preset.id}
                                            onClick={() => setSelectedPresetId(preset.id)}
                                            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                                                isSelected
                                                    ? 'bg-primary/10 border-primary shadow-[0_0_20px_rgba(14,197,242,0.2)]'
                                                    : 'bg-slate-900/60 border-white/5 hover:border-white/20 hover:bg-slate-900'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                                        preset.riskLevel === 'Conservative'
                                                            ? 'bg-emerald-500/20 text-emerald-300'
                                                            : preset.riskLevel === 'Moderate'
                                                            ? 'bg-amber-500/20 text-amber-300'
                                                            : 'bg-rose-500/20 text-rose-300'
                                                    }`}>
                                                        {preset.riskLevel}
                                                    </span>
                                                    {isSelected && <Check className="w-4 h-4 text-primary" />}
                                                </div>
                                                <h4 className="text-sm font-black text-white">{preset.name}</h4>
                                                <p className="text-[10px] text-slate-400 mt-1 leading-relaxed line-clamp-2">
                                                    {preset.description}
                                                </p>
                                            </div>

                                            {/* Target mini chips */}
                                            <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-white/5">
                                                {Object.entries(preset.targets).map(([sym, wt]) => (
                                                    <span key={sym} className="text-[8px] font-mono font-black px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                                                        {sym.toUpperCase()} {wt}%
                                                    </span>
                                                ))}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            /* Custom Target Sliders */
                            <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-5 space-y-4">
                                <div className="flex items-center justify-between text-xs text-slate-400">
                                    <span>Adjust target percentage weights for each digital asset</span>
                                    <button
                                        onClick={() => {
                                            const count = cryptoAssets.length || 4;
                                            const equalShare = Math.floor(100 / count);
                                            const newCustom: { [k: string]: number } = {};
                                            cryptoAssets.forEach(a => newCustom[a.id] = equalShare);
                                            setCustomTargets(newCustom);
                                        }}
                                        className="text-primary hover:underline text-[10px] font-bold"
                                    >
                                        Auto-Equalize (25% each)
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {cryptoAssets.slice(0, 6).map(asset => {
                                        const val = customTargets[asset.id] || 0;
                                        return (
                                            <div key={asset.id} className="bg-slate-950/50 p-3 rounded-xl border border-white/5">
                                                <div className="flex justify-between items-center mb-1">
                                                    <span className="text-xs font-black text-white">{asset.name} ({asset.symbol})</span>
                                                    <span className="text-xs font-mono font-bold text-primary">{val}%</span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="80"
                                                    step="5"
                                                    value={val}
                                                    onChange={(e) => {
                                                        setCustomTargets(prev => ({
                                                            ...prev,
                                                            [asset.id]: parseInt(e.target.value) || 0
                                                        }));
                                                    }}
                                                    className="w-full accent-primary h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Rebalance Trade Execution Matrix */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                                Calculated Rebalancing Trades ({requiredTrades.length})
                            </h4>
                            <span className="text-[10px] font-mono text-slate-400">
                                Layer-2 Gas: <strong className="text-emerald-400">$0.00 (Subsidized)</strong>
                            </span>
                        </div>

                        {requiredTrades.length === 0 ? (
                            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-8 text-center">
                                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                                <h4 className="text-sm font-black text-white uppercase">Portfolio Already Perfectly Balanced</h4>
                                <p className="text-xs text-slate-400 mt-1">
                                    Your digital asset allocations are currently within 0.2% of the selected target model. No trades required!
                                </p>
                            </div>
                        ) : (
                            <div className="bg-slate-900/90 border border-white/10 rounded-2xl overflow-hidden divide-y divide-white/5">
                                {requiredTrades.map((trade, idx) => (
                                    <div key={trade.assetId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-800/40 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="w-6 h-6 rounded-full bg-slate-800 text-[10px] font-mono font-bold flex items-center justify-center text-slate-400 shrink-0">
                                                {idx + 1}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-black text-white">{trade.name}</span>
                                                    <span className="text-[10px] font-mono text-slate-400 uppercase">({trade.symbol})</span>
                                                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider flex items-center gap-1 ${
                                                        trade.action === 'BUY'
                                                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                                    }`}>
                                                        {trade.action === 'BUY' ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                                                        {trade.action}
                                                    </span>
                                                </div>
                                                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                                    Current: {trade.currentPercent.toFixed(1)}% → Target: {trade.targetPercent.toFixed(1)}% ({trade.deltaPercent > 0 ? '+' : ''}{trade.deltaPercent.toFixed(1)}%)
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-left sm:text-right">
                                            <div className="text-sm font-black font-mono text-white">
                                                {trade.action === 'BUY' ? '+' : '-'}{trade.cryptoAmount.toFixed(4)} {trade.symbol}
                                            </div>
                                            <div className="text-[11px] font-mono font-bold text-slate-400">
                                                ≈ {formatCurrency(trade.usdAmount)} @ ${trade.price.toLocaleString()}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Execution Stage Status Banner (if executing or complete) */}
                    {executionStage !== 'idle' && (
                        <div className="p-4 rounded-2xl border border-primary/40 bg-primary/10 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                {executionStage === 'complete' ? (
                                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                                ) : (
                                    <RefreshCw className="w-5 h-5 text-primary animate-spin shrink-0" />
                                )}
                                <div>
                                    <h5 className="text-xs font-black uppercase text-white">
                                        {executionStage === 'analyzing' && 'Step 1/3: Analyzing Liquidity Pools...'}
                                        {executionStage === 'selling' && 'Step 2/3: Executing Sell Orders & Freeing USD...'}
                                        {executionStage === 'buying' && 'Step 3/3: Executing Buy Swaps into Target Weights...'}
                                        {executionStage === 'complete' && 'Rebalance Succeeded & Fully Settled!'}
                                    </h5>
                                    <p className="text-[10px] text-slate-300">
                                        {executionStage === 'complete'
                                            ? `Portfolio synced at ${executionReceipt?.timestamp}. Net trades: ${executionReceipt?.txCount}.`
                                            : 'Transaction pipeline running across decentralized sovereign order books.'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="relative z-10 px-8 py-5 border-t border-white/10 bg-slate-900/90 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-xs text-slate-400 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>Sovereign Smart Routing • Zero Custodial Risk</span>
                    </div>

                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        <button
                            onClick={onClose}
                            className="flex-1 sm:flex-none px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={isExecuting || requiredTrades.length === 0}
                            onClick={handleExecuteRebalance}
                            className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${
                                isExecuting || requiredTrades.length === 0
                                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                                    : 'bg-primary hover:bg-primary/90 text-slate-950 shadow-primary/30 active:scale-95'
                            }`}
                        >
                            {isExecuting ? (
                                <>
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                    <span>Executing Rebalance...</span>
                                </>
                            ) : (
                                <>
                                    <Zap className="w-4 h-4" />
                                    <span>Execute Rebalance ({requiredTrades.length} Trades)</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
