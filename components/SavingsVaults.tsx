import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
    PlusCircleIcon,
    LockClosedIcon,
    TrendingUpIcon,
    ArrowRightIcon,
    XIcon,
    SpinnerIcon,
    CheckCircleIcon,
    CurrencyDollarIcon,
    ShieldCheckIcon,
    ChartBarIcon,
    CreditCardIcon,
    ArrowsRightLeftIcon,
    ArrowDownTrayIcon,
    Cog8ToothIcon,
    BankIcon,
    WifiIcon,
    BuildingOfficeIcon,
    GlobeAmericasIcon
} from './Icons';
import { ContextTooltip } from './ContextTooltip';

interface VaultRule {
    type: 'auto_sweep' | 'salary_split' | 'round_up';
    amount?: number;
    percentage?: number;
    active: boolean;
}

interface VirtualCard {
    lastFour: string;
    status: 'active' | 'frozen';
    dailyLimit: number;
}

interface Vault { 
    id: string; 
    name: string; 
    target: number; 
    saved: number; 
    currency: string; 
    icon: string; 
    apy: number; 
    autoLock: boolean;
    accountNumber: string;
    routingNumber: string;
    virtualCard?: VirtualCard;
    rules: VaultRule[];
}

const INITIAL_VAULTS: Vault[] = [
    { 
        id: 'v1', name: 'Zurich Real Estate Escrow', target: 5000000, saved: 2150000, currency: 'CHF', icon: 'ZRH', apy: 4.50, autoLock: true,
        accountNumber: '9920394021', routingNumber: '122000218',
        virtualCard: { lastFour: '4922', status: 'active', dailyLimit: 10000 },
        rules: [{ type: 'auto_sweep', active: true, amount: 5000 }]
    },
    { 
        id: 'v2', name: 'Federal Tax Reserve (Q4)', target: 350000, saved: 125000, currency: 'USD', icon: 'TAX', apy: 4.85, autoLock: false,
        accountNumber: '9920394022', routingNumber: '122000218',
        rules: [{ type: 'salary_split', active: true, percentage: 30 }]
    },
    { 
        id: 'v3', name: 'Sovereign Treasury Bill Desk', target: 1000000, saved: 850000, currency: 'EUR', icon: 'TRSY', apy: 5.20, autoLock: true,
        accountNumber: '9920394023', routingNumber: '122000218',
        rules: []
    },
];

const PARTITION_CODES = ['ZRH', 'TAX', 'TRSY', 'ESC', 'FX', 'TRUST', 'CORP', 'LQD'];

const getVaultBadgeCode = (iconStr: string, currency: string) => {
    if (/^[A-Z]{2,5}$/.test(iconStr)) return iconStr;
    return currency || 'VLT';
};

const SubAccountDetailModal: React.FC<{ vault: Vault; onClose: () => void; onUpdate: (v: Vault) => void }> = ({ vault, onClose, onUpdate }) => {
    const [activeTab, setActiveTab] = useState<'overview' | 'card' | 'rules'>('overview');
    const [amt, setAmt] = useState('');
    const [actionMsg, setActionMsg] = useState<string | null>(null);

    const handleTransaction = (type: 'deposit' | 'withdraw') => {
        if (!amt) return;
        const val = parseFloat(amt);
        if (isNaN(val) || val <= 0) return;
        const newSaved = type === 'deposit' ? vault.saved + val : Math.max(0, vault.saved - val);
        onUpdate({ ...vault, saved: newSaved });
        setActionMsg(`${type === 'deposit' ? 'Credited' : 'Debited'} ${vault.currency} ${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
        setAmt('');
        setTimeout(() => setActionMsg(null), 3000);
    };

    const issueCard = () => {
        onUpdate({
            ...vault,
            virtualCard: { lastFour: Math.floor(1000 + Math.random() * 9000).toString(), status: 'active', dailyLimit: 5000 }
        });
        setActionMsg("Dedicated SPV Virtual Card Issued");
        setTimeout(() => setActionMsg(null), 3000);
    };

    const toggleCardLock = () => {
        if (!vault.virtualCard) return;
        onUpdate({
            ...vault,
            virtualCard: { ...vault.virtualCard, status: vault.virtualCard.status === 'active' ? 'frozen' : 'active' }
        });
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
            <div className="bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 w-full max-w-4xl rounded-3xl shadow-2xl relative overflow-hidden flex flex-col md:flex-row h-[85vh] animate-fade-in-up text-slate-900 dark:text-white">
                {/* Left Sidebar */}
                <div className="relative z-10 w-full md:w-1/3 bg-slate-50 dark:bg-[#121622] border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800/90 p-7 flex flex-col">
                    <button onClick={onClose} className="md:hidden absolute top-6 right-6 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"><XIcon className="w-5 h-5"/></button>
                    
                    <div className="flex items-center gap-3.5 mb-7">
                        <div className="w-12 h-12 bg-white dark:bg-slate-900 rounded-2xl flex items-center justify-center text-xs font-mono font-bold text-amber-600 dark:text-amber-300 border border-amber-500/30 shadow-inner shrink-0">
                            {getVaultBadgeCode(vault.icon, vault.currency)}
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-semibold text-base text-slate-900 dark:text-white truncate font-serif">{vault.name}</h3>
                            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{vault.currency} Custody Sub-Ledger</p>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 mb-6">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Settled Partition Liquidity</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums tracking-tight">
                            {vault.currency} {vault.saved.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-slate-800">
                            <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 mb-2 overflow-hidden">
                                <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${Math.min((vault.saved / vault.target) * 100, 100)}%` }}></div>
                            </div>
                            <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                <span>{vault.apy.toFixed(2)}% APY</span>
                                <span>{Math.round((vault.saved / vault.target) * 100)}% of Target</span>
                            </div>
                        </div>
                    </div>

                    <nav className="space-y-2 flex-grow">
                        {[
                            { id: 'overview', icon: ChartBarIcon, label: 'Liquidity & Routing' },
                            { id: 'card', icon: CreditCardIcon, label: 'SPV Virtual Instrument' },
                            { id: 'rules', icon: Cog8ToothIcon, label: 'Automated Sweep Rules' }
                        ].map(t => (
                            <button 
                                key={t.id} 
                                onClick={() => setActiveTab(t.id as any)}
                                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-colors text-left cursor-pointer ${
                                    activeTab === t.id
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white border border-transparent'
                                }`}
                            >
                                <t.icon className="w-4 h-4 shrink-0" />
                                <span className="text-xs font-semibold whitespace-nowrap">{t.label}</span>
                            </button>
                        ))}
                    </nav>
                </div>

                {/* Right Content Area */}
                <div className="relative z-10 flex-1 p-7 md:p-9 overflow-y-auto">
                    <button onClick={onClose} className="hidden md:flex absolute top-7 right-7 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer">
                        <XIcon className="w-5 h-5"/>
                    </button>
                    
                    {actionMsg && (
                        <div className="mb-6 bg-emerald-50 dark:bg-emerald-950/90 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 px-4 py-3 rounded-xl font-medium text-xs flex items-center gap-2 shadow-lg animate-fade-in">
                            <CheckCircleIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" /> {actionMsg}
                        </div>
                    )}

                    {activeTab === 'overview' && (
                        <div className="space-y-7 animate-fade-in max-w-2xl mt-2">
                            <div>
                                <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2 font-serif">
                                    <ArrowsRightLeftIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Internal Book Allocation
                                </h4>
                                <div className="p-5 bg-slate-50 dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                                    <div className="relative">
                                        <input
                                            type="number"
                                            value={amt}
                                            onChange={e => setAmt(e.target.value)}
                                            placeholder="0.00"
                                            className="w-full bg-white dark:bg-[#121215] border border-slate-300 dark:border-slate-800 rounded-xl p-3.5 pl-11 text-slate-900 dark:text-white font-mono tabular-nums outline-none focus:border-emerald-500/60 text-lg"
                                        />
                                        <CurrencyDollarIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    </div>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => handleTransaction('deposit')}
                                            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white dark:text-slate-950 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                                        >
                                            Allocate Funds In
                                        </button>
                                        <button
                                            onClick={() => handleTransaction('withdraw')}
                                            className="flex-1 py-3 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                                        >
                                            Release to Primary Checking
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2 font-serif">
                                    <BankIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Segregated Routing Coordinates
                                </h4>
                                <div className="bg-slate-50 dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3.5">
                                    <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
                                        <span className="text-xs text-slate-500 dark:text-slate-400">ABA Routing Number</span>
                                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white">{vault.routingNumber}</span>
                                    </div>
                                    <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
                                        <span className="text-xs text-slate-500 dark:text-slate-400">Dedicated Sub-Ledger Account</span>
                                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white">{vault.accountNumber}</span>
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                        Incoming Fedwire, ACH, or SWIFT settlements addressed to this partition number clear directly into this ring-fenced sub-ledger without co-mingling with general operating funds.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'card' && (
                        <div className="space-y-7 animate-fade-in max-w-2xl mt-2">
                            <div>
                                <h4 className="text-base font-semibold text-slate-900 dark:text-white font-serif">Dedicated SPV Commercial Debit Card</h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Authorize disbursements directly against {vault.name} liquidity</p>
                            </div>

                            {vault.virtualCard ? (
                                <div className="space-y-6">
                                    <div className="w-full max-w-sm mx-auto h-52 rounded-2xl bg-gradient-to-br from-[#18181b] via-[#121215] to-[#09090b] p-6 shadow-2xl relative overflow-hidden border border-slate-700/80">
                                        <div className="relative z-10 h-full flex flex-col justify-between">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <div className="text-[10px] font-mono text-amber-300/90 uppercase tracking-widest">First Pacific Private</div>
                                                    <div className="text-white font-semibold text-sm mt-0.5">{vault.name}</div>
                                                </div>
                                                <WifiIcon className="w-5 h-5 text-slate-400 rotate-90" />
                                            </div>
                                            <div className="text-xl font-mono tabular-nums tracking-[0.22em] text-white my-2">
                                                •••• •••• •••• {vault.virtualCard.lastFour}
                                            </div>
                                            <div className="flex justify-between items-end">
                                                <div className="text-xs text-slate-400 font-mono tabular-nums">
                                                    EXP 09/29 · {vault.virtualCard.status === 'active' ? 'ACTIVE' : 'FROZEN'}
                                                </div>
                                                <div className="font-bold italic text-slate-200 font-serif text-base">VISA INFINITE</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <button
                                            onClick={toggleCardLock}
                                            className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                                                vault.virtualCard.status === 'active'
                                                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-500/30 hover:border-rose-400 dark:hover:border-rose-500/50 text-rose-700 dark:text-rose-300'
                                                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/30 hover:border-emerald-400 dark:hover:border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                                            }`}
                                        >
                                            <LockClosedIcon className="w-5 h-5 mb-2" />
                                            <h5 className="font-semibold text-xs">
                                                {vault.virtualCard.status === 'active' ? 'Freeze Instrument' : 'Unfreeze Instrument'}
                                            </h5>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                                                Status: {vault.virtualCard.status === 'active' ? 'Authorized for clearing' : 'Temporarily suspended'}
                                            </p>
                                        </button>
                                        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-left">
                                            <Cog8ToothIcon className="w-5 h-5 mb-2 text-amber-600 dark:text-amber-400" />
                                            <h5 className="font-semibold text-xs text-slate-900 dark:text-white">Daily Settlement Limit</h5>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                                                {vault.currency} {vault.virtualCard.dailyLimit.toLocaleString()} / day
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center p-10 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl">
                                    <CreditCardIcon className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                                    <p className="text-sm font-semibold text-slate-900 dark:text-white mb-2">No Virtual Instrument Assigned</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-6">
                                        Provision a dedicated 16-digit virtual Visa commercial card tied exclusively to this sub-account partition.
                                    </p>
                                    <button
                                        onClick={issueCard}
                                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white dark:text-slate-950 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                                    >
                                        Issue SPV Virtual Card
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'rules' && (
                        <div className="space-y-4 animate-fade-in max-w-2xl mt-2">
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2 font-serif">
                                <Cog8ToothIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Automated Treasury Sweep Rules
                            </h4>
                            
                            {[
                                { type: 'auto_sweep', label: 'Excess Liquidity Auto-Sweep', desc: 'Automatically sweep surplus operating funds when primary checking exceeds threshold.', icon: ArrowsRightLeftIcon },
                                { type: 'salary_split', label: 'Incoming Wire & Payroll Allocation', desc: 'Route a fixed percentage of inbound commercial wires directly into this partition.', icon: ArrowDownTrayIcon },
                                { type: 'round_up', label: 'Disbursement Basis Rounding', desc: 'Transfer settlement rounding differentials from commercial card clearings.', icon: PlusCircleIcon },
                            ].map((def) => {
                                const rule = vault.rules.find(r => r.type === def.type);
                                const isActive = !!rule?.active;

                                return (
                                    <div key={def.type} className={`p-5 rounded-2xl border transition-colors ${isActive ? 'bg-emerald-50 dark:bg-emerald-950/25 border-emerald-500/30' : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800'}`}>
                                        <div className="flex justify-between items-start gap-4">
                                            <div className="flex items-start gap-3.5">
                                                <div className={`p-2.5 rounded-xl border ${isActive ? 'bg-emerald-100 dark:bg-emerald-950/80 border-emerald-500/40 text-emerald-700 dark:text-emerald-400' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'}`}>
                                                    <def.icon className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <h5 className="font-semibold text-xs text-slate-900 dark:text-white">{def.label}</h5>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{def.desc}</p>
                                                </div>
                                            </div>
                                            <button 
                                                onClick={() => {
                                                    const newRules = [...vault.rules];
                                                    const existingIdx = newRules.findIndex(r => r.type === def.type);
                                                    if (existingIdx >= 0) newRules[existingIdx].active = !newRules[existingIdx].active;
                                                    else newRules.push({ type: def.type as any, active: true });
                                                    onUpdate({ ...vault, rules: newRules });
                                                }}
                                                className={`w-11 h-6 rounded-full relative transition-colors shrink-0 cursor-pointer ${isActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                                            >
                                                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${isActive ? 'left-6' : 'left-1'}`}></div>
                                            </button>
                                        </div>
                                        {isActive && def.type === 'auto_sweep' && (
                                            <div className="mt-3.5 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
                                                <span className="text-slate-500 dark:text-slate-400">Sweep Trigger Threshold</span>
                                                <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">$5,000.00</span>
                                            </div>
                                        )}
                                        {isActive && def.type === 'salary_split' && (
                                            <div className="mt-3.5 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
                                                <span className="text-slate-500 dark:text-slate-400">Inbound Allocation Ratio</span>
                                                <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">30.0%</span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const AddVaultModal: React.FC<{ onClose: () => void; onAdd: (vault: Vault) => void }> = ({ onClose, onAdd }) => {
    const [step, setStep] = useState<'form' | 'processing' | 'success'>('form');
    const [name, setName] = useState('');
    const [target, setTarget] = useState('');
    const [currency, setCurrency] = useState('USD');
    const [icon, setIcon] = useState('TRSY');

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        setStep('processing');
        setTimeout(() => {
            onAdd({ 
                id: `v_${Date.now()}`, name, target: parseFloat(target) || 100000, saved: 0, currency, icon, apy: 4.85, autoLock: false,
                accountNumber: `${Math.floor(1000000000 + Math.random() * 9000000000)}`,
                routingNumber: '122000218',
                rules: []
            });
            setStep('success');
            setTimeout(onClose, 1400);
        }, 1200);
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[70] p-4 animate-fade-in">
            <div className="bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative animate-fade-in-up text-slate-900 dark:text-white">
                {step === 'form' && (
                    <div className="p-7">
                        <div className="flex justify-between items-center mb-5">
                            <div>
                                <h3 className="text-base font-semibold text-slate-900 dark:text-white font-serif">Provision Custody Sub-Ledger</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Create a ring-fenced balance sheet partition</p>
                            </div>
                            <button onClick={onClose} className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><XIcon className="w-5 h-5"/></button>
                        </div>
                        <form onSubmit={handleCreate} className="space-y-5">
                            <div>
                                <label className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2 block">Desk Classification Code</label>
                                <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                                    {PARTITION_CODES.map(code => (
                                        <button
                                            key={code}
                                            type="button"
                                            onClick={() => setIcon(code)}
                                            className={`px-3 py-2 rounded-xl flex-shrink-0 font-mono text-xs font-bold transition-colors cursor-pointer ${
                                                icon === code
                                                    ? 'bg-amber-500/15 border border-amber-500/60 text-amber-700 dark:text-amber-300'
                                                    : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                            }`}
                                        >
                                            {code}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 block">Sub-Ledger Title</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-3.5 text-slate-900 dark:text-white text-sm font-medium outline-none focus:border-emerald-500/60"
                                    placeholder="e.g. Q4 Corporate Tax Escrow"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3.5">
                                <div>
                                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 block">Target Reserve</label>
                                    <input
                                        type="number"
                                        value={target}
                                        onChange={e => setTarget(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-3.5 text-slate-900 dark:text-white font-mono tabular-nums text-sm outline-none focus:border-emerald-500/60"
                                        placeholder="250000"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 block">Base Currency</label>
                                    <select
                                        value={currency}
                                        onChange={e => setCurrency(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-3.5 text-slate-900 dark:text-white font-mono text-sm outline-none focus:border-emerald-500/60"
                                    >
                                        <option value="USD">USD — US Dollar</option>
                                        <option value="EUR">EUR — Euro</option>
                                        <option value="GBP">GBP — Pound Sterling</option>
                                        <option value="CHF">CHF — Swiss Franc</option>
                                    </select>
                                </div>
                            </div>
                            <button
                                type="submit"
                                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                            >
                                Initialize Sub-Ledger Partition
                            </button>
                        </form>
                    </div>
                )}
                {step === 'processing' && (
                    <div className="p-12 flex flex-col items-center justify-center text-center space-y-4">
                        <SpinnerIcon className="w-10 h-10 text-emerald-600 dark:text-emerald-400 animate-spin" />
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Assigning Segregated ABA Routing & Custody Ledger...</p>
                    </div>
                )}
                {step === 'success' && (
                    <div className="p-12 flex flex-col items-center justify-center text-center space-y-3 bg-emerald-50 dark:bg-emerald-950/40">
                        <CheckCircleIcon className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white font-serif">Sub-Ledger Provisioned</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">Ring-fenced custody partition is active and ready for settlement.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export const SavingsVaults: React.FC = () => {
    const [vaults, setVaults] = useState<Vault[]>([]); 
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [selectedVault, setSelectedVault] = useState<Vault | null>(null);

    useEffect(() => {
        const stored = localStorage.getItem('fpb_smart_vaults');
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                const upgraded = parsed.map((v: any) => ({
                    ...v,
                    accountNumber: v.accountNumber || `${Math.floor(1000000000 + Math.random() * 9000000000)}`,
                    routingNumber: v.routingNumber || '122000218',
                    rules: v.rules || []
                }));
                setVaults(upgraded);
            } catch {
                setVaults(INITIAL_VAULTS);
            }
        } else {
            setVaults(INITIAL_VAULTS);
            localStorage.setItem('fpb_smart_vaults', JSON.stringify(INITIAL_VAULTS));
        }
    }, []);

    const saveVaults = (newVaults: Vault[]) => {
        setVaults(newVaults);
        localStorage.setItem('fpb_smart_vaults', JSON.stringify(newVaults));
    };

    const handleAddVault = (vault: Vault) => {
        saveVaults([...vaults, vault]);
    };

    const handleUpdateVault = (updated: Vault) => {
        const newVaults = vaults.map(v => v.id === updated.id ? updated : v);
        saveVaults(newVaults);
        setSelectedVault(updated);
    };

    const totalSaved = vaults.reduce((sum, v) => sum + v.saved, 0);

    return (
        <div className="bank-widget-card bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-widget relative overflow-hidden h-full flex flex-col group transition-colors duration-300 text-slate-900 dark:text-white">
            <div className="relative z-10 flex flex-col h-full">
                <div className="flex justify-between items-start mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <BankIcon className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                            <ContextTooltip
                                title="Isolated Sovereign Sub-Ledgers"
                                category="SECURITY"
                                formula="Bankruptcy-Remote Segregated Accounts"
                                content="Sub-account partition architecture segregating assets into ring-fenced legal sub-ledgers with dedicated virtual debit routes and automated liquidity sweeps."
                                side="bottom"
                                align="start"
                            >
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-amber-300 transition-colors cursor-help font-serif">
                                    Custody Partitions & Reserves
                                </h3>
                            </ContextTooltip>
                        </div>
                        <div className="flex items-baseline gap-2.5 mt-1">
                            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-mono tabular-nums tracking-tight">
                                ${totalSaved.toLocaleString(undefined, { minimumFractionDigits: 0 })}
                            </h2>
                            <span className="text-xs text-slate-500 dark:text-slate-400">Segmented Liquidity</span>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsAddOpen(true)}
                        title="Provision New Custody Partition"
                        className="px-3 py-2 bg-slate-100 dark:bg-slate-900/90 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl transition-colors border border-slate-200 dark:border-slate-700/80 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                        <PlusCircleIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>New Partition</span>
                    </button>
                </div>

                <div className="space-y-3.5 flex-grow overflow-y-auto custom-scrollbar pr-1">
                    {vaults.map((vault, idx) => {
                        const progress = Math.min((vault.saved / vault.target) * 100, 100);
                        const badgeCode = getVaultBadgeCode(vault.icon, vault.currency);
                        return (
                            <motion.div 
                                key={vault.id}
                                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ duration: 0.42, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                                whileHover={{ y: -2, scale: 1.008 }}
                                onClick={() => setSelectedVault(vault)}
                                className="bg-slate-50 dark:bg-slate-900/75 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl p-4 transition-colors cursor-pointer group/item"
                            >
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="w-11 h-11 bg-white dark:bg-slate-950 rounded-xl flex items-center justify-center text-[11px] font-mono font-bold text-amber-600 dark:text-amber-300 relative border border-slate-200 dark:border-slate-800 shrink-0">
                                            {badgeCode}
                                            {vault.virtualCard && (
                                                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-600 border border-white dark:border-slate-950 rounded-full flex items-center justify-center" title="Dedicated SPV Card Active">
                                                    <CreditCardIcon className="w-2.5 h-2.5 text-white dark:text-slate-950" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="text-sm font-semibold text-slate-900 dark:text-white group-hover/item:text-amber-600 dark:group-hover/item:text-amber-300 transition-colors truncate">
                                                {vault.name}
                                            </h4>
                                            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                                <span>•••• {vault.accountNumber.slice(-4)}</span>
                                                <span aria-hidden="true">·</span>
                                                <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                                                    <TrendingUpIcon className="w-3 h-3" /> {vault.apy.toFixed(2)}% APY
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="w-7 h-7 rounded-lg bg-slate-200/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 flex items-center justify-center group-hover/item:bg-emerald-500/20 group-hover/item:text-emerald-600 dark:group-hover/item:text-emerald-300 transition-colors shrink-0">
                                        <ArrowRightIcon className="w-3.5 h-3.5 -rotate-45" />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <div className="flex justify-between text-xs font-mono tabular-nums">
                                        <span className="text-slate-900 dark:text-white font-semibold">{vault.currency} {vault.saved.toLocaleString()}</span>
                                        <span className="text-slate-500 dark:text-slate-400">Target: {vault.currency} {vault.target.toLocaleString()}</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${progress}%` }}
                                            transition={{ duration: 0.75, delay: 0.15 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                                            className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 rounded-full"
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            </div>

            {isAddOpen && <AddVaultModal onClose={() => setIsAddOpen(false)} onAdd={handleAddVault} />}
            {selectedVault && <SubAccountDetailModal vault={selectedVault} onClose={() => setSelectedVault(null)} onUpdate={handleUpdateVault} />}
        </div>
    );
};
