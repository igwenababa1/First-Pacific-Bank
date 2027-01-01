import React, { useState, useMemo } from 'react';
import { 
    XIcon, 
    SparklesIcon, 
    ArrowDownTrayIcon, 
    CheckCircleIcon, 
    ClockIcon, 
    ZapIcon, 
    LockClosedIcon,
    ArrowPathIcon,
    SearchIcon
} from './Icons';

export interface StakingRewardRecord {
    id: string;
    timestamp: string;
    token: string;
    tokenName: string;
    stakedAmount: number;
    apr: number;
    rewardAmount: number;
    rewardUsd: number;
    txHash: string;
    status: 'compounded' | 'credited';
}

const SAMPLE_REWARDS: StakingRewardRecord[] = [
    {
        id: 'rew-001',
        timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        token: 'ETH',
        tokenName: 'Ethereum',
        stakedAmount: 1.5000,
        apr: 5.2,
        rewardAmount: 0.000214,
        rewardUsd: 0.74,
        txHash: '0x8f2a...91bc',
        status: 'compounded'
    },
    {
        id: 'rew-002',
        timestamp: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
        token: 'SOL',
        tokenName: 'Solana',
        stakedAmount: 42.0000,
        apr: 7.8,
        rewardAmount: 0.008975,
        rewardUsd: 1.31,
        txHash: '0x4e1c...72ab',
        status: 'compounded'
    },
    {
        id: 'rew-003',
        timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        token: 'BTC',
        tokenName: 'Bitcoin',
        stakedAmount: 0.1500,
        apr: 3.5,
        rewardAmount: 0.000014,
        rewardUsd: 0.90,
        txHash: '0x991b...55de',
        status: 'compounded'
    },
    {
        id: 'rew-004',
        timestamp: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
        token: 'ETH',
        tokenName: 'Ethereum',
        stakedAmount: 1.5000,
        apr: 5.2,
        rewardAmount: 0.000214,
        rewardUsd: 0.74,
        txHash: '0x33ca...bb41',
        status: 'compounded'
    },
    {
        id: 'rew-005',
        timestamp: new Date(Date.now() - 30 * 3600 * 1000).toISOString(),
        token: 'SOL',
        tokenName: 'Solana',
        stakedAmount: 42.0000,
        apr: 7.8,
        rewardAmount: 0.008975,
        rewardUsd: 1.31,
        txHash: '0x71dd...8801',
        status: 'compounded'
    },
    {
        id: 'rew-006',
        timestamp: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
        token: 'BTC',
        tokenName: 'Bitcoin',
        stakedAmount: 0.1500,
        apr: 3.5,
        rewardAmount: 0.000014,
        rewardUsd: 0.90,
        txHash: '0x12a9...63cf',
        status: 'compounded'
    },
    {
        id: 'rew-007',
        timestamp: new Date(Date.now() - 50 * 3600 * 1000).toISOString(),
        token: 'ETH',
        tokenName: 'Ethereum',
        stakedAmount: 1.5000,
        apr: 5.2,
        rewardAmount: 0.000214,
        rewardUsd: 0.74,
        txHash: '0x66f1...00ae',
        status: 'compounded'
    },
    {
        id: 'rew-008',
        timestamp: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
        token: 'SOL',
        tokenName: 'Solana',
        stakedAmount: 42.0000,
        apr: 7.8,
        rewardAmount: 0.008975,
        rewardUsd: 1.31,
        txHash: '0xbb29...4419',
        status: 'compounded'
    }
];

interface StakingRewardsHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    activeStakedTotalUsd?: number;
}

export const StakingRewardsHistoryModal: React.FC<StakingRewardsHistoryModalProps> = ({
    isOpen,
    onClose,
    activeStakedTotalUsd = 12450.00
}) => {
    const [selectedToken, setSelectedToken] = useState<string>('ALL');
    const [searchQuery, setSearchQuery] = useState<string>('');

    const filteredRecords = useMemo(() => {
        return SAMPLE_REWARDS.filter(rec => {
            const matchesToken = selectedToken === 'ALL' || rec.token === selectedToken;
            const matchesSearch = searchQuery.trim() === '' || 
                rec.token.toLowerCase().includes(searchQuery.toLowerCase()) ||
                rec.tokenName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                rec.txHash.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesToken && matchesSearch;
        });
    }, [selectedToken, searchQuery]);

    const totalEarnedUsd = useMemo(() => {
        return SAMPLE_REWARDS.reduce((sum, r) => sum + r.rewardUsd, 0);
    }, []);

    const handleExportCsv = () => {
        const headers = ['Timestamp', 'Token', 'Staked Principal', 'APR', 'Daily Yield Accrued', 'USD Value', 'Status', 'TX Hash'];
        const rows = filteredRecords.map(r => [
            r.timestamp,
            r.token,
            r.stakedAmount,
            `${r.apr}%`,
            r.rewardAmount,
            `$${r.rewardUsd.toFixed(2)}`,
            r.status,
            r.txHash
        ]);

        const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `staking_rewards_history_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Modal Header */}
                <div className="p-6 sm:p-8 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-b border-slate-700/80 flex justify-between items-start">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-indigo-500/20 border border-indigo-500/30 rounded-2xl text-indigo-400">
                            <SparklesIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-indigo-500/10 border border-indigo-500/30 rounded-full mb-1">
                                <LockClosedIcon className="w-3 h-3 text-indigo-400" />
                                <span className="text-[9px] font-black text-indigo-300 uppercase tracking-widest">Smart Vault Yield Engine</span>
                            </div>
                            <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
                                Staking Rewards History
                            </h3>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">
                                Real-time ledger of daily accrued interest and automated smart compounding.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2.5 text-slate-400 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                        title="Close Modal"
                    >
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                {/* Metrics Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-6 sm:px-8 border-b border-slate-800 bg-slate-900/50">
                    <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/60">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Total Yield Accrued</span>
                        <div className="flex items-baseline gap-2 mt-1">
                            <span className="text-2xl font-black font-mono text-emerald-400">+${totalEarnedUsd.toFixed(2)}</span>
                            <span className="text-[10px] text-emerald-500 font-bold uppercase font-mono">Paid to Ledger</span>
                        </div>
                    </div>

                    <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/60">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Daily Run Rate</span>
                        <div className="flex items-baseline gap-2 mt-1">
                            <span className="text-2xl font-black font-mono text-indigo-300">+$2.95<span className="text-xs text-slate-400 font-normal">/day</span></span>
                            <span className="text-[10px] text-indigo-400 font-bold uppercase font-mono">Auto-Compounds</span>
                        </div>
                    </div>

                    <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/60">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Staked Capital Value</span>
                        <div className="flex items-baseline gap-2 mt-1">
                            <span className="text-2xl font-black font-mono text-white">${activeStakedTotalUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            <span className="text-[10px] text-slate-400 font-mono">30D Lock Period</span>
                        </div>
                    </div>
                </div>

                {/* Search & Filters */}
                <div className="p-6 sm:px-8 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 bg-slate-900">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                        {['ALL', 'ETH', 'SOL', 'BTC'].map((token) => (
                            <button
                                key={token}
                                onClick={() => setSelectedToken(token)}
                                className={`px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                                    selectedToken === token
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                                        : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 border border-slate-700'
                                }`}
                            >
                                {token === 'ALL' ? 'All Tokens' : token}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative flex-1 sm:w-60">
                            <SearchIcon className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Search token or hash..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500 font-mono"
                            />
                        </div>

                        <button
                            onClick={handleExportCsv}
                            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 flex items-center gap-2 transition-all shrink-0 cursor-pointer"
                            title="Export Rewards CSV"
                        >
                            <ArrowDownTrayIcon className="w-4 h-4 text-indigo-400" />
                            <span className="hidden sm:inline">Export CSV</span>
                        </button>
                    </div>
                </div>

                {/* Rewards Table */}
                <div className="flex-1 overflow-y-auto px-6 sm:px-8 pb-6 custom-scrollbar">
                    <div className="border border-slate-700 rounded-2xl overflow-hidden bg-slate-950/60">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-800 bg-slate-900/90 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                                    <th className="py-3 px-4">Date / Timestamp</th>
                                    <th className="py-3 px-4">Token</th>
                                    <th className="py-3 px-4 text-right">Principal Staked</th>
                                    <th className="py-3 px-4 text-right">Yield Rate</th>
                                    <th className="py-3 px-4 text-right">Accrued Interest</th>
                                    <th className="py-3 px-4 text-center">Status</th>
                                    <th className="py-3 px-4 text-right font-mono">Proof Hash</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60 text-xs">
                                {filteredRecords.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                                            No interest distributions match your filter.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredRecords.map((r) => (
                                        <tr key={r.id} className="hover:bg-slate-800/40 transition-colors group">
                                            <td className="py-3.5 px-4 font-mono text-[11px] text-slate-300">
                                                <div>{new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: '2-digit', year: 'numeric' })}</div>
                                                <div className="text-[9px] text-slate-500">{new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} UTC</div>
                                            </td>

                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="w-6 h-6 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-[10px] font-black text-indigo-300 font-mono">
                                                        {r.token.slice(0, 3)}
                                                    </span>
                                                    <div>
                                                        <span className="font-bold text-white uppercase text-xs">{r.token}</span>
                                                        <span className="block text-[9px] text-slate-400">{r.tokenName}</span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-4 text-right font-mono text-slate-300 font-bold">
                                                {r.stakedAmount.toFixed(4)} {r.token}
                                            </td>

                                            <td className="py-3.5 px-4 text-right font-mono">
                                                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                                                    +{r.apr}% APR
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-4 text-right font-mono">
                                                <span className="font-black text-emerald-400">+{r.rewardAmount.toFixed(6)} {r.token}</span>
                                                <span className="block text-[10px] text-slate-400 font-normal">≈ +${r.rewardUsd.toFixed(2)}</span>
                                            </td>

                                            <td className="py-3.5 px-4 text-center">
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[9px] font-black uppercase tracking-wider">
                                                    <CheckCircleIcon className="w-3 h-3 text-emerald-400" />
                                                    Compounded
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-4 text-right font-mono text-[10px] text-slate-400 group-hover:text-indigo-400 transition-colors">
                                                {r.txHash}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Modal Footer */}
                <div className="p-4 sm:p-6 bg-slate-950 border-t border-slate-800 flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2 text-slate-500 font-mono text-[10px]">
                        <ClockIcon className="w-3.5 h-3.5 text-indigo-400" />
                        Next distribution scheduled in 02h 42m
                    </div>
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-indigo-600/20 cursor-pointer"
                    >
                        Close History
                    </button>
                </div>
            </div>
        </div>
    );
};
