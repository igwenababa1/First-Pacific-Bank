import React from 'react';
import { X, ArrowUpRight, Shield, Zap, TrendingUp, CheckCircle2, BarChart2 } from 'lucide-react';
import { RealisticCryptoCoin } from './RealisticCryptoCoin';

interface AssetDetail {
    symbol: string;
    name: string;
    price: string;
    change24h: string;
    isUp: boolean;
    high24h: string;
    low24h: string;
    volume24h: string;
    marketCap: string;
    yieldPotential: string;
    custodyType: string;
    description: string;
}

const ASSET_DETAILS: Record<string, AssetDetail> = {
    BTC: {
        symbol: 'BTC',
        name: 'Bitcoin Core',
        price: '$91,420.00',
        change24h: '+3.84%',
        isUp: true,
        high24h: '$92,110.50',
        low24h: '$88,290.00',
        volume24h: '$48.2B',
        marketCap: '$1.81T',
        yieldPotential: 'Up to 7.0% Daily via Plan C',
        custodyType: '100% Segregated Cold MPC',
        description: 'The premier global digital store of value. Backed by First Pacific clearing infrastructure with zero counterparty re-hypothecation.'
    },
    ETH: {
        symbol: 'ETH',
        name: 'Ethereum Network',
        price: '$3,412.50',
        change24h: '+4.12%',
        isUp: true,
        high24h: '$3,490.00',
        low24h: '$3,260.00',
        volume24h: '$22.8B',
        marketCap: '$410.5B',
        yieldPotential: 'Up to 6.0% Daily via Plan B',
        custodyType: 'Institutional Staking Node',
        description: 'Smart contract liquidity layer. Eligible for daily automated staking yields and high-frequency arbitrage routing.'
    },
    SOL: {
        symbol: 'SOL',
        name: 'Solana High-Throughput',
        price: '$184.60',
        change24h: '+7.95%',
        isUp: true,
        high24h: '$189.20',
        low24h: '$171.00',
        volume24h: '$8.4B',
        marketCap: '$86.2B',
        yieldPotential: 'Up to 7.0% Daily via Plan C',
        custodyType: 'Dedicated Validator Cluster',
        description: 'Ultra-low-latency proof-of-stake blockchain powering real-time institutional decentralized clearing.'
    },
    USDT: {
        symbol: 'USDT',
        name: 'Tether USD Reserve',
        price: '$1.00',
        change24h: '+0.01%',
        isUp: true,
        high24h: '$1.001',
        low24h: '$0.999',
        volume24h: '$85.1B',
        marketCap: '$120.4B',
        yieldPotential: 'Up to 5.0% Daily via Plan A',
        custodyType: '1:1 US Treasury Backed',
        description: 'Primary dollar settlement bridge providing zero price volatility and continuous 24-hour instant liquidity.'
    },
    BNB: {
        symbol: 'BNB',
        name: 'BNB Chain',
        price: '$612.40',
        change24h: '+2.15%',
        isUp: true,
        high24h: '$625.00',
        low24h: '$598.00',
        volume24h: '$3.1B',
        marketCap: '$92.4B',
        yieldPotential: 'Up to 6.0% Daily via Plan B',
        custodyType: 'Insured Institutional Custody',
        description: 'High utility cross-chain gas token supporting global multi-asset liquidity corridors.'
    },
    GOLD: {
        symbol: 'GOLD',
        name: 'Physical Allocated Gold (XAU)',
        price: '$2,685.50',
        change24h: '+0.85%',
        isUp: true,
        high24h: '$2,698.00',
        low24h: '$2,662.00',
        volume24h: '$14.6B',
        marketCap: '$16.2T',
        yieldPotential: 'Conservative Macro Hedge (14.2% p.a.)',
        custodyType: 'Zurich & London Duty-Free Vaults',
        description: 'Allocated LBMA 999.9 fine bullion bars held in high-security Swiss depository vaults with serial number verification.'
    }
};

interface LandingAssetQuickViewModalProps {
    symbol: string | null;
    onClose: () => void;
    onTrade: () => void;
    onOpenAccount: () => void;
}

export const LandingAssetQuickViewModal: React.FC<LandingAssetQuickViewModalProps> = ({
    symbol,
    onClose,
    onTrade,
    onOpenAccount
}) => {
    if (!symbol) return null;

    const detail = ASSET_DETAILS[symbol.toUpperCase()] || {
        symbol: symbol.toUpperCase(),
        name: `${symbol.toUpperCase()} Asset`,
        price: '$1,000.00',
        change24h: '+1.50%',
        isUp: true,
        high24h: '$1,050.00',
        low24h: '$980.00',
        volume24h: '$5.2B',
        marketCap: '$50.0B',
        yieldPotential: 'Up to 5.0% Daily',
        custodyType: 'Insured Institutional Vault',
        description: 'Institutional grade liquid digital asset supported on First Pacific Bank clearing infrastructure.'
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-fade-in">
            <div 
                className="w-full max-w-lg bg-[#0a0f1e] border border-cyan-400/50 rounded-3xl p-6 sm:p-8 shadow-[0_0_80px_rgba(14,197,242,0.25)] relative text-left"
                onClick={e => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Header */}
                <div className="flex items-center gap-4 pb-6 border-b border-white/10">
                    <div className="shrink-0">
                        {['BTC', 'ETH', 'SOL', 'USDT', 'BNB'].includes(detail.symbol) ? (
                            <RealisticCryptoCoin symbol={detail.symbol} size="lg" animated />
                        ) : (
                            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold font-mono text-sm">
                                {detail.symbol}
                            </div>
                        )}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-xl font-bold text-white tracking-tight">
                                {detail.name}
                            </h3>
                            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-slate-800 text-cyan-400 border border-slate-700">
                                {detail.symbol}/USD
                            </span>
                        </div>
                        <div className="flex items-baseline gap-2 mt-1">
                            <span className="text-2xl font-bold font-mono text-white">
                                {detail.price}
                            </span>
                            <span className={`text-xs font-mono font-bold ${detail.isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {detail.change24h} (24h)
                            </span>
                        </div>
                    </div>
                </div>

                {/* Simulated Sparkline Visual */}
                <div className="my-5 p-4 rounded-2xl bg-[#060912] border border-white/5">
                    <div className="flex justify-between items-center text-xs font-mono text-slate-400 mb-2">
                        <span>24H Price Trajectory</span>
                        <span className="text-emerald-400 font-semibold">Live Dark Pool Feed</span>
                    </div>
                    {/* SVG Sparkline */}
                    <svg viewBox="0 0 300 60" className="w-full h-16 stroke-cyan-400 fill-none">
                        <defs>
                            <linearGradient id="sparkGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
                            </linearGradient>
                        </defs>
                        <path
                            d="M 0,45 Q 40,25 80,38 T 160,18 T 230,28 T 300,10"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                        />
                        <path
                            d="M 0,45 Q 40,25 80,38 T 160,18 T 230,28 T 300,10 L 300,60 L 0,60 Z"
                            fill="url(#sparkGradient)"
                            stroke="none"
                        />
                    </svg>
                </div>

                {/* 2x2 Stats Grid */}
                <div className="grid grid-cols-2 gap-3 mb-5 font-mono text-xs">
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5">
                        <span className="text-slate-400 text-[10px] block">24H HIGH / LOW</span>
                        <div className="text-white font-semibold mt-0.5">{detail.high24h} / {detail.low24h}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5">
                        <span className="text-slate-400 text-[10px] block">24H GLOBAL VOLUME</span>
                        <div className="text-white font-semibold mt-0.5">{detail.volume24h}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5">
                        <span className="text-slate-400 text-[10px] block">MARKET CAPITALIZATION</span>
                        <div className="text-white font-semibold mt-0.5">{detail.marketCap}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5">
                        <span className="text-slate-400 text-[10px] block">YIELD ALLOCATION</span>
                        <div className="text-emerald-400 font-semibold mt-0.5">{detail.yieldPotential}</div>
                    </div>
                </div>

                {/* Custody Guarantee */}
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs text-slate-300 mb-6">
                    <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Custody Architecture: <strong className="text-emerald-300">{detail.custodyType}</strong></span>
                </div>

                {/* CTAs */}
                <div className="flex flex-col sm:flex-row gap-3">
                    <button
                        onClick={() => {
                            onClose();
                            onTrade();
                        }}
                        className="flex-1 py-3.5 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                        <span>Trade {detail.symbol} on Terminal</span>
                        <ArrowUpRight className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => {
                            onClose();
                            onOpenAccount();
                        }}
                        className="py-3.5 px-5 bg-slate-800 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider rounded-xl border border-white/10 transition-colors cursor-pointer text-center"
                    >
                        Open Custody Account
                    </button>
                </div>
            </div>
        </div>
    );
};
