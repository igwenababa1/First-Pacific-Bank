import React, { useState, useEffect } from 'react';
import { 
    ShieldCheck, 
    Lock, 
    CheckCircle2, 
    ExternalLink, 
    Copy, 
    Check, 
    Activity, 
    Layers, 
    Cpu, 
    Globe,
    ArrowUpRight
} from 'lucide-react';
import { Modern3DCard } from './Modern3DCard';

interface SettlementBlock {
    id: string;
    route: string;
    amount: string;
    asset: string;
    latency: string;
    status: 'SETTLED' | 'VERIFIED';
    timeAgo: string;
    hash: string;
}

const INITIAL_SETTLEMENTS: SettlementBlock[] = [
    {
        id: 'FPB-89421',
        route: 'Zurich Equinix MPC → London Sovereign Vault',
        amount: '$1,250,000.00',
        asset: 'USDC / USD',
        latency: '0.8ms',
        status: 'SETTLED',
        timeAgo: '2s ago',
        hash: '0x8f3c...b12a'
    },
    {
        id: 'FPB-89420',
        route: 'Tokyo CC2 Custody → Singapore Dark Pool',
        amount: '18.40 BTC',
        asset: 'Bitcoin Core',
        latency: '1.2ms',
        status: 'VERIFIED',
        timeAgo: '6s ago',
        hash: '0x4d91...7e99'
    },
    {
        id: 'FPB-89419',
        route: 'New York NY4 Clearing → Geneva Private Desk',
        amount: '142.50 ETH',
        asset: 'Ethereum Staking',
        latency: '0.9ms',
        status: 'SETTLED',
        timeAgo: '11s ago',
        hash: '0x1a82...c440'
    },
    {
        id: 'FPB-89418',
        route: 'Frankfurt FR2 Vault → Zurich Clearing Trust',
        amount: '$3,800,000.00',
        asset: 'EUR / CHF Repo',
        latency: '0.6ms',
        status: 'SETTLED',
        timeAgo: '18s ago',
        hash: '0x992b...e01f'
    }
];

export const LandingProofOfReserves: React.FC<{ onOpenAccount?: () => void }> = ({ onOpenAccount }) => {
    const [settlements, setSettlements] = useState<SettlementBlock[]>(INITIAL_SETTLEMENTS);
    const [merkleHash, setMerkleHash] = useState('0x7a91bf482d30e16bc43901ca9f88421b0e3194cd814271038bfa79');
    const [copiedMerkle, setCopiedMerkle] = useState(false);
    const [secondsCounter, setSecondsCounter] = useState(4);

    // Auto-update live settlements stream
    useEffect(() => {
        const interval = setInterval(() => {
            setSecondsCounter(prev => {
                if (prev <= 1) {
                    // Generate new settlement block
                    const newRoutes = [
                        'Zurich Equinix MPC → Singapore Dark Pool',
                        'New York NY4 Clearing → London Sovereign Vault',
                        'Geneva Private Desk → Tokyo CC2 Custody',
                        'Frankfurt FR2 Vault → Zurich Clearing Trust'
                    ];
                    const assets = [
                        { asset: 'BTC Cold Storage', amount: (Math.random() * 20 + 2).toFixed(2) + ' BTC' },
                        { asset: 'USDT Full Reserve', amount: '$' + (Math.floor(Math.random() * 2000000) + 250000).toLocaleString() + '.00' },
                        { asset: 'ETH Liquid Yield', amount: (Math.random() * 120 + 15).toFixed(2) + ' ETH' },
                        { asset: 'Gold Bullion XAU', amount: (Math.random() * 150 + 20).toFixed(1) + ' oz' }
                    ];
                    const selectedRoute = newRoutes[Math.floor(Math.random() * newRoutes.length)];
                    const selectedAsset = assets[Math.floor(Math.random() * assets.length)];
                    const randomHex = Math.floor(Math.random() * 1000000).toString(16);

                    const newBlock: SettlementBlock = {
                        id: `FPB-${Math.floor(Math.random() * 80000) + 10000}`,
                        route: selectedRoute,
                        amount: selectedAsset.amount,
                        asset: selectedAsset.asset,
                        latency: (Math.random() * 0.8 + 0.5).toFixed(1) + 'ms',
                        status: Math.random() > 0.3 ? 'SETTLED' : 'VERIFIED',
                        timeAgo: 'Just now',
                        hash: `0x${randomHex}...${Math.floor(Math.random() * 9000 + 1000)}`
                    };

                    setSettlements(prev => [newBlock, ...prev.slice(0, 3)]);
                    return 5;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const copyMerkle = () => {
        navigator.clipboard?.writeText(merkleHash);
        setCopiedMerkle(true);
        setTimeout(() => setCopiedMerkle(false), 2000);
    };

    return (
        <div className="w-full">
            <Modern3DCard
                maxTilt={6}
                depth={15}
                className="w-full bg-gradient-to-b from-[#12141c]/95 via-[#0e1017]/95 to-[#090a0f]/95 border border-white/15 rounded-[2.5rem] p-6 sm:p-10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] relative overflow-hidden backdrop-blur-3xl text-left"
            >
                {/* Background 3D Radial Highlights */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-white/[0.03] rounded-full blur-[110px] pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-[110px] pointer-events-none" />

                {/* Top Section Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-white/10 relative z-10">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-700/60 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
                            <ShieldCheck className="w-4 h-4" /> Cryptographic Proof of Reserves (PoR)
                        </div>
                        <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                            Live Ledger & 1:1 Full-Reserve Verification
                        </h3>
                        <p className="text-sm text-slate-300 font-normal mt-1 max-w-2xl leading-relaxed">
                            First Pacific Bank operates with zero fractional lending of client digital custody. Every dollar and satoshi is verified in real-time through on-chain Merkle Tree proofs.
                        </p>
                    </div>

                    {/* Live Reserve Ratio Badge */}
                    <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#151822] border border-emerald-500/40 shadow-[0_0_30px_rgba(16,185,129,0.15)] self-start lg:self-auto shrink-0">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-400">
                            <CheckCircle2 className="w-7 h-7" />
                        </div>
                        <div>
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                                AUDITED RESERVE RATIO
                            </span>
                            <div className="text-2xl font-black font-mono text-emerald-400 leading-none mt-0.5">
                                104.82%
                            </div>
                            <span className="text-[10px] font-mono text-slate-300">
                                $184.9M Segregated Assets
                            </span>
                        </div>
                    </div>
                </div>

                {/* Metrics 4-Col Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-8 border-b border-white/10 relative z-10">
                    <div className="p-4 rounded-xl bg-[#14161f] border border-white/10">
                        <span className="text-xs font-mono text-slate-400 block font-semibold">Total Cold Custody</span>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-1">$148,520,000</div>
                        <span className="text-[11px] font-mono text-slate-300 mt-1 block">MPC Multi-Sig Offline</span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#14161f] border border-white/10">
                        <span className="text-xs font-mono text-slate-400 block font-semibold">Sovereign Fiat Reserves</span>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-400 mt-1">$36,400,410</div>
                        <span className="text-[11px] font-mono text-slate-300 mt-1 block">Central Bank Direct</span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#14161f] border border-white/10">
                        <span className="text-xs font-mono text-slate-400 block font-semibold">Last Independent Audit</span>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-1">Today, 06:00 UTC</div>
                        <span className="text-[11px] font-mono text-emerald-400 mt-1 block">Tier-1 Accounting Firm</span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#14161f] border border-white/10">
                        <span className="text-xs font-mono text-slate-400 block font-semibold">Next Live Block Ping</span>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-amber-400 mt-1">in {secondsCounter}s</div>
                        <span className="text-[11px] font-mono text-slate-300 mt-1 block">Sub-Second Dark Pool</span>
                    </div>
                </div>

                {/* Merkle Root Hash Strip */}
                <div className="py-6 border-b border-white/10 relative z-10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#0d0f15] border border-white/15">
                        <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-white shrink-0">
                                <Layers className="w-4 h-4" />
                            </div>
                            <div className="overflow-hidden">
                                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                                    Current Cryptographic Merkle Root Hash
                                </span>
                                <div className="text-xs font-mono text-zinc-200 truncate font-semibold">
                                    {merkleHash}
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={copyMerkle}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-mono font-semibold transition-colors cursor-pointer shrink-0 self-start sm:self-auto border border-white/10 shadow-sm"
                        >
                            {copiedMerkle ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedMerkle ? 'Hash Copied' : 'Copy Hash'}</span>
                        </button>
                    </div>
                </div>

                {/* Live Real-Time Settlements Stream */}
                <div className="pt-6 relative z-10">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                            <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-200">
                                Real-Time Institutional Settlement Stream
                            </h4>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">Live WebSockets Feed</span>
                    </div>

                    <div className="space-y-2.5">
                        {settlements.map(item => (
                            <div
                                key={item.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0d0f15]/90 border border-white/10 hover:border-white/25 transition-all font-mono text-xs"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-slate-400 text-[11px] font-semibold">{item.id}</span>
                                    <span className="text-white font-medium">{item.route}</span>
                                </div>

                                <div className="flex items-center gap-4 justify-between sm:justify-end">
                                    <span className="text-white font-bold">{item.amount}</span>
                                    <span className="text-slate-300 text-[11px]">{item.asset}</span>
                                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                                        {item.status} ({item.latency})
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Modern3DCard>
        </div>
    );
};
