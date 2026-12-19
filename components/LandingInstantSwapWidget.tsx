import React, { useState, useEffect, useMemo } from 'react';
import { 
    ArrowDownUp, 
    Sparkles, 
    ShieldCheck, 
    Zap, 
    CheckCircle2, 
    RotateCw, 
    ArrowUpRight, 
    Check, 
    Copy, 
    ExternalLink, 
    X,
    Lock,
    TrendingUp
} from 'lucide-react';
import { RealisticCryptoCoin } from './RealisticCryptoCoin';
import { Modern3DCard } from './Modern3DCard';

interface SwapAsset {
    symbol: string;
    name: string;
    type: 'fiat' | 'crypto' | 'commodity';
    usdPrice: number;
    iconSymbol?: string;
    precision: number;
}

const SWAP_ASSETS: SwapAsset[] = [
    { symbol: 'USD', name: 'US Dollar', type: 'fiat', usdPrice: 1.0, precision: 2 },
    { symbol: 'EUR', name: 'Euro', type: 'fiat', usdPrice: 1.086, precision: 2 },
    { symbol: 'GBP', name: 'British Pound', type: 'fiat', usdPrice: 1.285, precision: 2 },
    { symbol: 'BTC', name: 'Bitcoin Core', type: 'crypto', usdPrice: 91420.0, iconSymbol: 'BTC', precision: 6 },
    { symbol: 'ETH', name: 'Ethereum', type: 'crypto', usdPrice: 3412.5, iconSymbol: 'ETH', precision: 5 },
    { symbol: 'SOL', name: 'Solana High-Speed', type: 'crypto', usdPrice: 184.6, iconSymbol: 'SOL', precision: 4 },
    { symbol: 'USDT', name: 'Tether USD', type: 'crypto', usdPrice: 1.0002, iconSymbol: 'USDT', precision: 2 },
    { symbol: 'GOLD', name: 'Gold Bullion (oz)', type: 'commodity', usdPrice: 2685.5, precision: 4 },
];

interface LandingInstantSwapWidgetProps {
    onComplete: (dest?: string) => void;
    onOpenAccount: () => void;
}

export const LandingInstantSwapWidget: React.FC<LandingInstantSwapWidgetProps> = ({
    onComplete,
    onOpenAccount
}) => {
    const [fromSymbol, setFromSymbol] = useState<string>('USD');
    const [toSymbol, setToSymbol] = useState<string>('BTC');
    const [fromAmount, setFromAmount] = useState<string>('10000');
    const [isExecuting, setIsExecuting] = useState(false);
    const [execStep, setExecStep] = useState<number>(0);
    const [receipt, setReceipt] = useState<{
        txHash: string;
        fromVal: string;
        fromSym: string;
        toVal: string;
        toSym: string;
        rate: string;
        timestamp: string;
    } | null>(null);
    const [quoteSeconds, setQuoteSeconds] = useState(15);
    const [copiedHash, setCopiedHash] = useState(false);

    // Live quote timer countdown
    useEffect(() => {
        const timer = setInterval(() => {
            setQuoteSeconds(prev => (prev <= 1 ? 15 : prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const fromAsset = useMemo(() => SWAP_ASSETS.find(a => a.symbol === fromSymbol) || SWAP_ASSETS[0], [fromSymbol]);
    const toAsset = useMemo(() => SWAP_ASSETS.find(a => a.symbol === toSymbol) || SWAP_ASSETS[3], [toSymbol]);

    // Calculate converted toAmount based on USD values
    const toAmountCalculated = useMemo(() => {
        const parsed = parseFloat(fromAmount) || 0;
        if (parsed <= 0) return '0.00';
        const fromValueUsd = parsed * fromAsset.usdPrice;
        const result = fromValueUsd / toAsset.usdPrice;
        return result.toFixed(toAsset.precision);
    }, [fromAmount, fromAsset, toAsset]);

    const unitRate = useMemo(() => {
        const rate = fromAsset.usdPrice / toAsset.usdPrice;
        return rate < 0.0001 ? rate.toFixed(8) : rate < 1 ? rate.toFixed(6) : rate.toFixed(4);
    }, [fromAsset, toAsset]);

    const handleFlip = () => {
        const temp = fromSymbol;
        setFromSymbol(toSymbol);
        setToSymbol(temp);
        if (toAmountCalculated && parseFloat(toAmountCalculated) > 0) {
            setFromAmount(toAmountCalculated);
        }
    };

    const handleExecuteSwap = () => {
        const val = parseFloat(fromAmount);
        if (isNaN(val) || val <= 0) return;

        setIsExecuting(true);
        setExecStep(1);

        setTimeout(() => {
            setExecStep(2);
        }, 800);

        setTimeout(() => {
            setExecStep(3);
        }, 1600);

        setTimeout(() => {
            const randomHex = Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
            setReceipt({
                txHash: '0x' + randomHex,
                fromVal: Number(fromAmount).toLocaleString(undefined, { maximumFractionDigits: fromAsset.precision }),
                fromSym: fromSymbol,
                toVal: Number(toAmountCalculated).toLocaleString(undefined, { maximumFractionDigits: toAsset.precision }),
                toSym: toSymbol,
                rate: `1 ${fromSymbol} = ${unitRate} ${toSymbol}`,
                timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC'
            });
            setIsExecuting(false);
            setExecStep(0);
        }, 2400);
    };

    const copyTxHash = () => {
        if (!receipt) return;
        navigator.clipboard?.writeText(receipt.txHash);
        setCopiedHash(true);
        setTimeout(() => setCopiedHash(false), 2000);
    };

    return (
        <div className="w-full relative">
            {/* Frameless 3D Glass Chassis */}
            <Modern3DCard
                maxTilt={6}
                depth={15}
                className="w-full bg-gradient-to-b from-[#131620]/95 via-[#0f1118]/95 to-[#090a0f]/95 border border-white/15 rounded-[2.5rem] p-6 sm:p-8 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] relative overflow-hidden backdrop-blur-3xl"
            >
                {/* Background 3D Glow Orbs */}
                <div className="absolute -top-24 -left-24 w-72 h-72 bg-white/[0.03] rounded-full blur-[90px] pointer-events-none" />
                <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-[90px] pointer-events-none" />

                {/* Header Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-white/10 relative z-10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-white text-zinc-950 flex items-center justify-center shadow-[0_4px_16px_rgba(255,255,255,0.2)]">
                            <Zap className="w-5 h-5 fill-zinc-950 text-zinc-950" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                                    Instant Spot & Asset Exchange
                                </h3>
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase">
                                    Live Dark Pool
                                </span>
                            </div>
                            <p className="text-xs text-slate-300 font-normal mt-0.5">
                                Real-time institutional liquidity with 0.00% slippage and zero clearing gas fees
                            </p>
                        </div>
                    </div>

                    {/* Live Quote Countdown */}
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#14161f] border border-white/15 text-[11px] font-mono text-slate-200">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>Quote Guaranteed: <strong className="text-white font-bold">{quoteSeconds}s</strong></span>
                    </div>
                </div>

                {/* Main Interactive Swap Body */}
                <div className="mt-6 space-y-4 relative z-10">
                    {/* Pay / From Input Block */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-[#0b0d13]/95 border border-white/10 focus-within:border-white/40 transition-all shadow-inner group">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                You Transfer / Deposit
                            </span>
                            <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400">
                                <span>Balance:</span>
                                <span className="text-white font-bold">$250,000.00</span>
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                            <input
                                type="number"
                                value={fromAmount}
                                onChange={e => setFromAmount(e.target.value)}
                                placeholder="0.00"
                                className="w-full bg-transparent text-2xl sm:text-3xl font-extrabold font-mono text-white placeholder-slate-600 focus:outline-none tracking-tight"
                            />

                            {/* From Asset Picker */}
                            <div className="relative">
                                <select
                                    value={fromSymbol}
                                    onChange={e => setFromSymbol(e.target.value)}
                                    className="appearance-none bg-[#161822] hover:bg-[#1d202e] text-white border border-white/20 hover:border-white/40 rounded-xl px-4 py-2.5 pr-8 text-sm font-bold font-mono tracking-wide cursor-pointer focus:outline-none transition-all shadow-md"
                                >
                                    {SWAP_ASSETS.map(a => (
                                        <option key={a.symbol} value={a.symbol} className="bg-[#12141c] text-white font-mono">
                                            {a.symbol} • {a.name}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-xs">
                                    ▼
                                </div>
                            </div>
                        </div>

                        {/* Quick Presets Strip */}
                        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-white/10">
                            <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">Presets:</span>
                            {['1000', '5000', '10000', '25000', '50000'].map(val => (
                                <button
                                    key={val}
                                    onClick={() => setFromAmount(val)}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                                        fromAmount === val
                                            ? 'bg-white text-zinc-950 shadow-sm font-black'
                                            : 'bg-white/5 hover:bg-white/10 text-slate-200 border border-white/5'
                                    }`}
                                >
                                    ${Number(val).toLocaleString()}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Central 3D Flip Invert Button */}
                    <div className="flex justify-center -my-2 relative z-20">
                        <button
                            onClick={handleFlip}
                            className="w-11 h-11 rounded-2xl bg-[#1b1e2a] hover:bg-white text-slate-200 hover:text-zinc-950 border border-white/20 hover:border-white shadow-[0_8px_20px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all transform hover:rotate-180 duration-500 active:scale-90 flex items-center justify-center cursor-pointer group"
                            title="Invert Currencies"
                        >
                            <ArrowDownUp className="w-4 h-4 transition-transform group-hover:scale-110" />
                        </button>
                    </div>

                    {/* Receive / To Output Block */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-[#0b0d13]/95 border border-white/10 transition-all shadow-inner">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                You Receive (Guaranteed)
                            </span>
                            <span className="text-xs font-mono text-emerald-400 font-semibold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> 100% MPC Segregated Vault
                            </span>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white tracking-tight">
                                {toAmountCalculated}
                            </div>

                            {/* To Asset Picker */}
                            <div className="relative">
                                <select
                                    value={toSymbol}
                                    onChange={e => setToSymbol(e.target.value)}
                                    className="appearance-none bg-[#161822] hover:bg-[#1d202e] text-white border border-white/20 hover:border-white/40 rounded-xl px-4 py-2.5 pr-8 text-sm font-bold font-mono tracking-wide cursor-pointer focus:outline-none transition-all shadow-md"
                                >
                                    {SWAP_ASSETS.map(a => (
                                        <option key={a.symbol} value={a.symbol} className="bg-[#12141c] text-white font-mono">
                                            {a.symbol} • {a.name}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-xs">
                                    ▼
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-white/10 text-[11px] font-mono text-slate-400">
                            <span>Indicative Market Rate:</span>
                            <span className="text-white font-semibold">1 {fromSymbol} = {unitRate} {toSymbol}</span>
                        </div>
                    </div>

                    {/* Execution Parameters Breakdown */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl bg-[#14161f] border border-white/10 text-xs font-mono">
                        <div>
                            <span className="text-[10px] text-slate-400 block font-bold">SLIPPAGE</span>
                            <strong className="text-emerald-400">0.00% (Guaranteed)</strong>
                        </div>
                        <div>
                            <span className="text-[10px] text-slate-400 block font-bold">CLEARING GAS</span>
                            <strong className="text-emerald-400">$0.00 (Subsidized)</strong>
                        </div>
                        <div>
                            <span className="text-[10px] text-slate-400 block font-bold">EXECUTION VENUE</span>
                            <strong className="text-white font-semibold">Zurich MPC Node</strong>
                        </div>
                        <div>
                            <span className="text-[10px] text-slate-400 block font-bold">ROUTING LATENCY</span>
                            <strong className="text-amber-400">0.8ms Direct</strong>
                        </div>
                    </div>

                    {/* 3D Tactile Action Button */}
                    <div className="pt-2">
                        <button
                            onClick={handleExecuteSwap}
                            disabled={isExecuting}
                            className="w-full py-4 px-6 bg-white hover:bg-zinc-200 active:translate-y-0.5 text-zinc-950 font-extrabold text-xs sm:text-sm tracking-wider uppercase rounded-2xl shadow-[0_10px_25px_-5px_rgba(255,255,255,0.25),0_2px_0_#9ca3af] transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 group"
                        >
                            <Zap className="w-4 h-4 fill-zinc-950 group-hover:scale-110 transition-transform" />
                            <span>Execute Institutional Instant Swap</span>
                            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </button>
                    </div>
                </div>
            </Modern3DCard>

            {/* Execution Animation Modal */}
            {isExecuting && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-fade-in">
                    <div className="w-full max-w-md p-8 bg-[#12141c] border border-white/20 rounded-3xl shadow-[0_0_60px_rgba(0,0,0,0.8)] text-center space-y-6">
                        <div className="w-16 h-16 mx-auto rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center text-white animate-spin">
                            <RotateCw className="w-8 h-8" />
                        </div>
                        <h4 className="text-xl font-bold text-white tracking-tight">
                            Routing Institutional Execution
                        </h4>
                        <div className="space-y-3 text-left font-mono text-xs">
                            <div className={`flex items-center gap-2.5 p-2.5 rounded-xl ${execStep >= 1 ? 'bg-zinc-800 text-white border border-white/20' : 'text-slate-500'}`}>
                                <Check className="w-4 h-4 text-emerald-400" />
                                <span>1. Cryptographic Nonce Signed & Certified</span>
                            </div>
                            <div className={`flex items-center gap-2.5 p-2.5 rounded-xl ${execStep >= 2 ? 'bg-zinc-800 text-white border border-white/20' : 'text-slate-500'}`}>
                                <Check className="w-4 h-4 text-emerald-400" />
                                <span>2. Dark Pool Liquidity Matched (0.00% Slippage)</span>
                            </div>
                            <div className={`flex items-center gap-2.5 p-2.5 rounded-xl ${execStep >= 3 ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40' : 'text-slate-500'}`}>
                                <Check className="w-4 h-4 text-emerald-400" />
                                <span>3. Atomic MPC Segregated Vault Settled</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Cryptographic Transaction Receipt Modal */}
            {receipt && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-fade-in">
                    <div className="w-full max-w-lg bg-[#12141c] border border-emerald-500/60 rounded-3xl p-6 sm:p-8 shadow-[0_0_80px_rgba(16,185,129,0.25)] relative text-left space-y-6">
                        <button
                            onClick={() => setReceipt(null)}
                            className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                                <CheckCircle2 className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-white tracking-tight">
                                    Swap Cleared & Settled
                                </h3>
                                <span className="text-xs font-mono text-emerald-400">
                                    Status: 100% Confirmed on First Pacific Ledger
                                </span>
                            </div>
                        </div>

                        {/* Trade Summary Box */}
                        <div className="p-4 rounded-2xl bg-[#090b10] border border-white/10 space-y-3 font-mono text-xs">
                            <div className="flex justify-between py-1 border-b border-white/5">
                                <span className="text-slate-400">Amount Transferred:</span>
                                <strong className="text-white">{receipt.fromVal} {receipt.fromSym}</strong>
                            </div>
                            <div className="flex justify-between py-1 border-b border-white/5">
                                <span className="text-slate-400">Amount Credited:</span>
                                <strong className="text-emerald-400 text-sm">+{receipt.toVal} {receipt.toSym}</strong>
                            </div>
                            <div className="flex justify-between py-1 border-b border-white/5">
                                <span className="text-slate-400">Effective Clearing Rate:</span>
                                <strong className="text-white font-bold">{receipt.rate}</strong>
                            </div>
                            <div className="flex justify-between py-1">
                                <span className="text-slate-400">Timestamp:</span>
                                <strong className="text-slate-300">{receipt.timestamp}</strong>
                            </div>
                        </div>

                        {/* Transaction Hash */}
                        <div>
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1 font-bold">
                                Cryptographic Settlement Hash
                            </span>
                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#090b10] border border-white/15 font-mono text-xs text-slate-300">
                                <span className="truncate mr-2 text-zinc-200">{receipt.txHash}</span>
                                <button
                                    onClick={copyTxHash}
                                    className="flex items-center gap-1 text-[11px] px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer shrink-0"
                                >
                                    {copiedHash ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                    <span>{copiedHash ? 'Copied' : 'Copy'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Modal Action Buttons */}
                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                            <button
                                onClick={() => {
                                    setReceipt(null);
                                    onOpenAccount();
                                }}
                                className="flex-1 py-3.5 bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all cursor-pointer text-center"
                            >
                                Open Account With This Position
                            </button>
                            <button
                                onClick={() => {
                                    setReceipt(null);
                                    onComplete('/crypto');
                                }}
                                className="flex-1 py-3.5 bg-[#181a24] hover:bg-[#202332] text-white border border-white/20 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                            >
                                <span>Go to Crypto Terminal</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
