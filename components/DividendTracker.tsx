import React, { useState, useMemo } from 'react';
import { 
    DollarSign, 
    Calendar, 
    TrendingUp, 
    Clock, 
    CheckCircle2, 
    Repeat, 
    PieChart, 
    Download, 
    ArrowUpRight, 
    Plus, 
    Sparkles, 
    AlertCircle, 
    Building2, 
    Landmark, 
    ChevronRight,
    Search,
    Filter,
    ShieldCheck
} from 'lucide-react';
import { Account, Transaction } from '../types';

export interface UpcomingDividend {
    id: string;
    symbol: string;
    name: string;
    sector: string;
    assetType: 'Sovereign Bond' | 'Blue-Chip Equity' | 'REIT' | 'Energy Infrastructure' | 'Tech Dividend';
    shares: number;
    dividendPerShare: number;
    payoutFrequency: 'Monthly' | 'Quarterly' | 'Semi-Annual' | 'Annual';
    exDividendDate: string;
    recordDate: string;
    paymentDate: string;
    estimatedPayout: number;
    annualYield: number;
    status: 'Confirmed' | 'Declared' | 'Projected';
    isDripEnabled: boolean;
    icon: string;
}

export interface HistoricalDividend {
    id: string;
    date: string;
    symbol: string;
    name: string;
    grossAmount: number;
    withholdingTax: number; // 0 for sovereign exemption
    netAmount: number;
    sharesHeld: number;
    dripReinvested: boolean;
    destinationAccount: string;
    voucherRef: string;
}

interface DividendTrackerProps {
    accounts?: Account[];
    setAccounts?: React.Dispatch<React.SetStateAction<Account[]>>;
    transactions?: Transaction[];
    setTransactions?: React.Dispatch<React.SetStateAction<Transaction[]>>;
    addNotification?: (type: 'SUCCESS' | 'ALERT' | 'INFO' | 'SECURITY', title: string, message: string) => void;
}

const INITIAL_UPCOMING_DIVIDENDS: UpcomingDividend[] = [
    {
        id: 'div-1',
        symbol: 'FPB.TB10',
        name: 'First Pacific 10Y Sovereign Treasury Bond',
        sector: 'Government Debt',
        assetType: 'Sovereign Bond',
        shares: 500,
        dividendPerShare: 2.75,
        payoutFrequency: 'Semi-Annual',
        exDividendDate: '2026-10-14',
        recordDate: '2026-10-16',
        paymentDate: '2026-10-24',
        estimatedPayout: 1375.00,
        annualYield: 5.50,
        status: 'Confirmed',
        isDripEnabled: true,
        icon: '🏛️'
    },
    {
        id: 'div-2',
        symbol: 'O',
        name: 'Realty Income Sovereign Trust',
        sector: 'Commercial Real Estate',
        assetType: 'REIT',
        shares: 850,
        dividendPerShare: 0.263,
        payoutFrequency: 'Monthly',
        exDividendDate: '2026-10-28',
        recordDate: '2026-10-31',
        paymentDate: '2026-11-15',
        estimatedPayout: 223.55,
        annualYield: 5.45,
        status: 'Declared',
        isDripEnabled: false,
        icon: '🏢'
    },
    {
        id: 'div-3',
        symbol: 'MSFT',
        name: 'Microsoft Sovereign Strategic Tech',
        sector: 'Enterprise Software',
        assetType: 'Tech Dividend',
        shares: 320,
        dividendPerShare: 0.83,
        payoutFrequency: 'Quarterly',
        exDividendDate: '2026-11-18',
        recordDate: '2026-11-20',
        paymentDate: '2026-12-10',
        estimatedPayout: 265.60,
        annualYield: 0.82,
        status: 'Confirmed',
        isDripEnabled: true,
        icon: '💻'
    },
    {
        id: 'div-4',
        symbol: 'XOM',
        name: 'ExxonMobil Global Energy Infrastructure',
        sector: 'Energy & Transition',
        assetType: 'Energy Infrastructure',
        shares: 450,
        dividendPerShare: 0.99,
        payoutFrequency: 'Quarterly',
        exDividendDate: '2026-11-12',
        recordDate: '2026-11-14',
        paymentDate: '2026-12-09',
        estimatedPayout: 445.50,
        annualYield: 3.42,
        status: 'Declared',
        isDripEnabled: true,
        icon: '⚡'
    },
    {
        id: 'div-5',
        symbol: 'JNJ',
        name: 'Johnson & Johnson Sovereign Healthcare',
        sector: 'Healthcare & Pharma',
        assetType: 'Blue-Chip Equity',
        shares: 280,
        dividendPerShare: 1.24,
        payoutFrequency: 'Quarterly',
        exDividendDate: '2026-11-24',
        recordDate: '2026-11-26',
        paymentDate: '2026-12-05',
        estimatedPayout: 347.20,
        annualYield: 3.05,
        status: 'Projected',
        isDripEnabled: false,
        icon: '🏥'
    },
    {
        id: 'div-6',
        symbol: 'VIG',
        name: 'Vanguard Dividend Appreciation ETF',
        sector: 'Diversified Large-Cap',
        assetType: 'Blue-Chip Equity',
        shares: 600,
        dividendPerShare: 0.94,
        payoutFrequency: 'Quarterly',
        exDividendDate: '2026-12-18',
        recordDate: '2026-12-21',
        paymentDate: '2026-12-28',
        estimatedPayout: 564.00,
        annualYield: 1.95,
        status: 'Projected',
        isDripEnabled: true,
        icon: '📈'
    }
];

const INITIAL_HISTORICAL_DIVIDENDS: HistoricalDividend[] = [
    {
        id: 'hist-1',
        date: '2026-09-15',
        symbol: 'O',
        name: 'Realty Income Sovereign Trust',
        grossAmount: 223.55,
        withholdingTax: 0,
        netAmount: 223.55,
        sharesHeld: 850,
        dripReinvested: false,
        destinationAccount: 'Strategic Asset checking (*4829)',
        voucherRef: 'DIV-2026-09-8812'
    },
    {
        id: 'hist-2',
        date: '2026-09-10',
        symbol: 'MSFT',
        name: 'Microsoft Sovereign Strategic Tech',
        grossAmount: 265.60,
        withholdingTax: 0,
        netAmount: 265.60,
        sharesHeld: 320,
        dripReinvested: true,
        destinationAccount: 'Auto-Reinvested (+0.584 Shares)',
        voucherRef: 'DIV-2026-09-7741'
    },
    {
        id: 'hist-3',
        date: '2026-09-08',
        symbol: 'XOM',
        name: 'ExxonMobil Global Energy Infrastructure',
        grossAmount: 445.50,
        withholdingTax: 0,
        netAmount: 445.50,
        sharesHeld: 450,
        dripReinvested: true,
        destinationAccount: 'Auto-Reinvested (+3.81 Shares)',
        voucherRef: 'DIV-2026-09-6629'
    },
    {
        id: 'hist-4',
        date: '2026-08-15',
        symbol: 'O',
        name: 'Realty Income Sovereign Trust',
        grossAmount: 223.55,
        withholdingTax: 0,
        netAmount: 223.55,
        sharesHeld: 850,
        dripReinvested: false,
        destinationAccount: 'Strategic Asset checking (*4829)',
        voucherRef: 'DIV-2026-08-4412'
    },
    {
        id: 'hist-5',
        date: '2026-07-24',
        symbol: 'FPB.TB10',
        name: 'First Pacific 10Y Sovereign Treasury Bond',
        grossAmount: 1375.00,
        withholdingTax: 0,
        netAmount: 1375.00,
        sharesHeld: 500,
        dripReinvested: true,
        destinationAccount: 'Auto-Reinvested (+13.75 Bonds)',
        voucherRef: 'DIV-2026-07-2290'
    },
    {
        id: 'hist-6',
        date: '2026-07-15',
        symbol: 'O',
        name: 'Realty Income Sovereign Trust',
        grossAmount: 223.55,
        withholdingTax: 0,
        netAmount: 223.55,
        sharesHeld: 850,
        dripReinvested: false,
        destinationAccount: 'Strategic Asset checking (*4829)',
        voucherRef: 'DIV-2026-07-1108'
    },
    {
        id: 'hist-7',
        date: '2026-06-12',
        symbol: 'MSFT',
        name: 'Microsoft Sovereign Strategic Tech',
        grossAmount: 265.60,
        withholdingTax: 0,
        netAmount: 265.60,
        sharesHeld: 320,
        dripReinvested: true,
        destinationAccount: 'Auto-Reinvested (+0.612 Shares)',
        voucherRef: 'DIV-2026-06-9041'
    },
    {
        id: 'hist-8',
        date: '2026-06-10',
        symbol: 'XOM',
        name: 'ExxonMobil Global Energy Infrastructure',
        grossAmount: 445.50,
        withholdingTax: 0,
        netAmount: 445.50,
        sharesHeld: 450,
        dripReinvested: true,
        destinationAccount: 'Auto-Reinvested (+3.95 Shares)',
        voucherRef: 'DIV-2026-06-8831'
    },
    {
        id: 'hist-9',
        date: '2026-05-15',
        symbol: 'O',
        name: 'Realty Income Sovereign Trust',
        grossAmount: 223.55,
        withholdingTax: 0,
        netAmount: 223.55,
        sharesHeld: 850,
        dripReinvested: false,
        destinationAccount: 'Strategic Asset checking (*4829)',
        voucherRef: 'DIV-2026-05-5519'
    }
];

// 12-Month Historical Dividend Bar Chart Data
const MONTHLY_DIVIDEND_HISTORY = [
    { month: 'Oct 25', amount: 890, projected: false },
    { month: 'Nov 25', amount: 960, projected: false },
    { month: 'Dec 25', amount: 1540, projected: false },
    { month: 'Jan 26', amount: 1120, projected: false },
    { month: 'Feb 26', amount: 980, projected: false },
    { month: 'Mar 26', amount: 1460, projected: false },
    { month: 'Apr 26', amount: 1040, projected: false },
    { month: 'May 26', amount: 1180, projected: false },
    { month: 'Jun 26', amount: 1620, projected: false },
    { month: 'Jul 26', amount: 2310, projected: false },
    { month: 'Aug 26', amount: 1150, projected: false },
    { month: 'Sep 26', amount: 1780, projected: false },
    { month: 'Oct 26 (Est)', amount: 1820, projected: true },
    { month: 'Nov 26 (Est)', amount: 1480, projected: true },
];

export const DividendTracker: React.FC<DividendTrackerProps> = ({
    accounts = [],
    setAccounts,
    transactions = [],
    setTransactions,
    addNotification
}) => {
    const [upcomingDividends, setUpcomingDividends] = useState<UpcomingDividend[]>(INITIAL_UPCOMING_DIVIDENDS);
    const [historicalDividends, setHistoricalDividends] = useState<HistoricalDividend[]>(INITIAL_HISTORICAL_DIVIDENDS);
    const [activeSection, setActiveSection] = useState<'UPCOMING' | 'HISTORY' | 'SIMULATOR'>('UPCOMING');
    const [filterCategory, setFilterCategory] = useState<string>('ALL');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [globalDripEnabled, setGlobalDripEnabled] = useState<boolean>(true);
    const [isClaiming, setIsClaiming] = useState<boolean>(false);
    const [claimSuccessMessage, setClaimSuccessMessage] = useState<string | null>(null);

    // Add Position Modal state
    const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
    const [newSymbol, setNewSymbol] = useState('');
    const [newName, setNewName] = useState('');
    const [newShares, setNewShares] = useState('100');
    const [newDividendPerShare, setNewDividendPerShare] = useState('1.50');
    const [newFrequency, setNewFrequency] = useState<'Monthly' | 'Quarterly' | 'Semi-Annual' | 'Annual'>('Quarterly');
    const [newPaymentDate, setNewPaymentDate] = useState('2026-11-20');

    // Simulator State
    const [simPrincipal, setSimPrincipal] = useState<number>(50000);
    const [simYield, setSimYield] = useState<number>(5.5);
    const [simGrowth, setSimGrowth] = useState<number>(6.0);
    const [simMonthlyAdd, setSimMonthlyAdd] = useState<number>(500);
    const [simYears, setSimYears] = useState<number>(10);

    // Computed KPIs
    const totalAnnualDividendIncome = useMemo(() => {
        return upcomingDividends.reduce((acc, d) => {
            const mult = d.payoutFrequency === 'Monthly' ? 12 : d.payoutFrequency === 'Quarterly' ? 4 : d.payoutFrequency === 'Semi-Annual' ? 2 : 1;
            return acc + (d.dividendPerShare * d.shares * mult);
        }, 0);
    }, [upcomingDividends]);

    const upcoming30DaysPayout = useMemo(() => {
        return upcomingDividends
            .filter(d => d.status === 'Confirmed' || d.status === 'Declared')
            .reduce((acc, d) => acc + d.estimatedPayout, 0);
    }, [upcomingDividends]);

    const totalHistoricalEarned = useMemo(() => {
        return historicalDividends.reduce((acc, d) => acc + d.netAmount, 0);
    }, [historicalDividends]);

    const averageYield = useMemo(() => {
        if (upcomingDividends.length === 0) return 0;
        const total = upcomingDividends.reduce((acc, d) => acc + d.annualYield, 0);
        return (total / upcomingDividends.length).toFixed(2);
    }, [upcomingDividends]);

    // Filtered Upcoming List
    const filteredUpcoming = useMemo(() => {
        return upcomingDividends.filter(d => {
            const matchesCategory = filterCategory === 'ALL' || d.assetType === filterCategory;
            const matchesSearch = d.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                  d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                  d.sector.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        });
    }, [upcomingDividends, filterCategory, searchQuery]);

    // Toggle individual DRIP
    const toggleDrip = (id: string) => {
        setUpcomingDividends(prev => prev.map(d => {
            if (d.id === id) {
                const next = !d.isDripEnabled;
                if (addNotification) {
                    addNotification('INFO', 'DRIP Setting Updated', `${d.symbol} auto-reinvestment set to ${next ? 'ENABLED (DRIP)' : 'CASH SWEEP'}.`);
                }
                return { ...d, isDripEnabled: next };
            }
            return d;
        }));
    };

    // Global DRIP Toggle
    const handleToggleGlobalDrip = () => {
        const next = !globalDripEnabled;
        setGlobalDripEnabled(next);
        setUpcomingDividends(prev => prev.map(d => ({ ...d, isDripEnabled: next })));
        if (addNotification) {
            addNotification('SUCCESS', 'Portfolio DRIP Updated', `All dividend holdings set to ${next ? 'Auto-Reinvestment (DRIP)' : 'Liquid Cash Sweep'}.`);
        }
    };

    // Claim / Sweep Accrued Dividends into Checking Account
    const handleClaimDividends = () => {
        if (upcoming30DaysPayout <= 0) return;
        setIsClaiming(true);
        setTimeout(() => {
            const amountToCredit = upcoming30DaysPayout;
            if (setAccounts && accounts.length > 0) {
                setAccounts(prev => prev.map(acc => {
                    if (acc.id === accounts[0].id) {
                        return { ...acc, balance: acc.balance + amountToCredit };
                    }
                    return acc;
                }));
            }

            if (setTransactions) {
                const newTx: Transaction = {
                    id: `DIV-SWEEP-${Date.now()}`,
                    description: `Sovereign Dividend Distribution Sweep (30-Day Batch)`,
                    amount: amountToCredit,
                    type: 'credit',
                    category: 'Dividend Income',
                    date: new Date().toISOString(),
                    status: 'completed',
                    accountId: accounts[0]?.id || 'acc-1'
                } as any;
                setTransactions(prev => [newTx, ...prev]);
            }

            // Add to historical ledger
            const newHist: HistoricalDividend = {
                id: `hist-${Date.now()}`,
                date: new Date().toISOString().split('T')[0],
                symbol: 'SOV.BATCH',
                name: 'Consolidated Sovereign Yield Sweep',
                grossAmount: amountToCredit,
                withholdingTax: 0,
                netAmount: amountToCredit,
                sharesHeld: 1,
                dripReinvested: false,
                destinationAccount: `${accounts[0]?.nickname || 'Checking'} (*${accounts[0]?.id?.slice(-4) || '4829'})`,
                voucherRef: `DIV-${Date.now().toString().slice(-6)}`
            };
            setHistoricalDividends(prev => [newHist, ...prev]);

            setIsClaiming(false);
            setClaimSuccessMessage(`Successfully settled $${amountToCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })} dividend payout directly into ${accounts[0]?.nickname || 'Sovereign Account'}.`);
            if (addNotification) {
                addNotification('SUCCESS', 'Dividends Swept to Reserve', `$${amountToCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })} credited with 0% sovereign tax withholding.`);
            }
            setTimeout(() => setClaimSuccessMessage(null), 6000);
        }, 1200);
    };

    // Add Custom Position
    const handleAddPosition = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newSymbol || !newName) return;
        const shares = parseFloat(newShares) || 100;
        const dps = parseFloat(newDividendPerShare) || 1.0;
        const estimated = shares * dps;
        const newPos: UpcomingDividend = {
            id: `div-custom-${Date.now()}`,
            symbol: newSymbol.toUpperCase(),
            name: newName,
            sector: 'Custom Asset Placement',
            assetType: 'Blue-Chip Equity',
            shares: shares,
            dividendPerShare: dps,
            payoutFrequency: newFrequency,
            exDividendDate: '2026-11-05',
            recordDate: '2026-11-08',
            paymentDate: newPaymentDate || '2026-11-20',
            estimatedPayout: estimated,
            annualYield: 4.8,
            status: 'Confirmed',
            isDripEnabled: true,
            icon: '💎'
        };

        setUpcomingDividends(prev => [newPos, ...prev]);
        setIsAddModalOpen(false);
        setNewSymbol('');
        setNewName('');
        if (addNotification) {
            addNotification('SUCCESS', 'Dividend Position Added', `${newPos.symbol} position scheduled with $${estimated.toFixed(2)} estimated payout.`);
        }
    };

    // Download Statement
    const handleDownloadStatement = () => {
        const csvContent = "data:text/csv;charset=utf-8," 
            + "Date,Symbol,Asset Name,Gross Payout,Withholding Tax,Net Received,Disposition,Voucher Ref\n"
            + historicalDividends.map(h => `${h.date},${h.symbol},"${h.name}",$${h.grossAmount.toFixed(2)},$${h.withholdingTax.toFixed(2)},$${h.netAmount.toFixed(2)},"${h.destinationAccount}",${h.voucherRef}`).join("\n");
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `First_Pacific_Dividend_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        if (addNotification) {
            addNotification('INFO', 'Voucher Exported', 'Dividend audit schedule downloaded as CSV.');
        }
    };

    // Calculate Compound Simulator projection
    const simulationData = useMemo(() => {
        const points = [];
        let dripBalance = simPrincipal;
        let cashBalance = simPrincipal;
        const effectiveAnnualRate = (simYield + simGrowth) / 100;
        const cashOnlyRate = simGrowth / 100;

        for (let y = 0; y <= simYears; y++) {
            points.push({
                year: y,
                dripBalance: Math.round(dripBalance),
                cashBalance: Math.round(cashBalance),
                annualDividend: Math.round(dripBalance * (simYield / 100))
            });
            dripBalance = (dripBalance + (simMonthlyAdd * 12)) * (1 + effectiveAnnualRate);
            cashBalance = (cashBalance + (simMonthlyAdd * 12)) * (1 + cashOnlyRate);
        }
        return points;
    }, [simPrincipal, simYield, simGrowth, simMonthlyAdd, simYears]);

    const latestSim = simulationData[simulationData.length - 1];

    return (
        <div className="space-y-8 animate-fade-in text-slate-900 dark:text-white">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 border border-slate-700/60 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                    <div className="space-y-3 max-w-2xl">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-black uppercase tracking-wider">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Institutional Sovereign Income Desk</span>
                        </div>
                        <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight uppercase">
                            Dividend Income & Yield Tracker
                        </h2>
                        <p className="text-sm text-slate-300 font-medium leading-relaxed">
                            Monitor upcoming cash flows, schedule corporate distributions, and harness automated Dividend Re-Investment (DRIP) to compound wealth exponentially at 0% sovereign tax withholding.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            onClick={handleToggleGlobalDrip}
                            className={`px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 border cursor-pointer ${
                                globalDripEnabled
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                            }`}
                        >
                            <Repeat className="w-4 h-4 text-emerald-400" />
                            <span>DRIP: {globalDripEnabled ? 'AUTO-COMPOUND ON' : 'CASH SWEEP'}</span>
                        </button>

                        <button
                            onClick={() => setIsAddModalOpen(true)}
                            className="px-5 py-3 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-primary/20 flex items-center gap-2 transition-all cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Add Dividend Asset</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Notification alert if claim succeeded */}
            {claimSuccessMessage && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-3 animate-fade-in">
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                    <span>{claimSuccessMessage}</span>
                </div>
            )}

            {/* Metric KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 rounded-2xl shadow-digital">
                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider">Annual Projected Income</span>
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                            <DollarSign className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                        ${totalAnnualDividendIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs font-semibold text-emerald-500 mt-2 flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>~${(totalAnnualDividendIncome / 12).toFixed(2)}/mo passive cash flow</span>
                    </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 rounded-2xl shadow-digital">
                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider">Upcoming 30-Day Cash Flow</span>
                        <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                            <Calendar className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                        ${upcoming30DaysPayout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="flex items-center justify-between mt-2">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Scheduled payouts</span>
                        <button
                            onClick={handleClaimDividends}
                            disabled={isClaiming || upcoming30DaysPayout <= 0}
                            className="text-xs font-black text-primary hover:text-primary/80 uppercase tracking-wider cursor-pointer underline disabled:opacity-40"
                        >
                            {isClaiming ? 'Settling...' : 'Sweep to Checking'}
                        </button>
                    </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 rounded-2xl shadow-digital">
                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider">Average Dividend Yield</span>
                        <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
                            <PieChart className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                        {averageYield}%
                    </div>
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-2">
                        <span>vs 1.45% S&P 500 Market Benchmark</span>
                    </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 rounded-2xl shadow-digital">
                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider">All-Time Yield Collected</span>
                        <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center">
                            <Landmark className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                        ${totalHistoricalEarned.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-xs font-semibold text-purple-400 mt-2 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>0% Withholding Sovereign Treaty</span>
                    </div>
                </div>
            </div>

            {/* Sub-Navigation Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setActiveSection('UPCOMING')}
                        className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                            activeSection === 'UPCOMING'
                                ? 'bg-primary text-white shadow-md'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        Upcoming Payouts Schedule ({upcomingDividends.length})
                    </button>
                    <button
                        onClick={() => setActiveSection('HISTORY')}
                        className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                            activeSection === 'HISTORY'
                                ? 'bg-primary text-white shadow-md'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        Historical Income Ledger ({historicalDividends.length})
                    </button>
                    <button
                        onClick={() => setActiveSection('SIMULATOR')}
                        className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                            activeSection === 'SIMULATOR'
                                ? 'bg-primary text-white shadow-md'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        DRIP Compound Simulator
                    </button>
                </div>

                {activeSection === 'HISTORY' && (
                    <button
                        onClick={handleDownloadStatement}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-all cursor-pointer"
                    >
                        <Download className="w-4 h-4" />
                        <span>Export CSV Audit Ledger</span>
                    </button>
                )}
            </div>

            {/* ============================================================ */}
            {/* VIEW 1: UPCOMING DIVIDENDS SCHEDULE                          */}
            {/* ============================================================ */}
            {activeSection === 'UPCOMING' && (
                <div className="space-y-6">
                    {/* Controls Bar: Search & Category Filter */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-white/10">
                        <div className="relative flex-1 max-w-md">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by symbol, asset name, or sector..."
                                className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-primary"
                            />
                        </div>

                        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                                <Filter className="w-3.5 h-3.5" />
                                Type:
                            </span>
                            {['ALL', 'Sovereign Bond', 'Blue-Chip Equity', 'REIT', 'Energy Infrastructure', 'Tech Dividend'].map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setFilterCategory(cat)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                                        filterCategory === cat
                                            ? 'bg-primary/10 text-primary border border-primary/30'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    {cat === 'ALL' ? 'All Assets' : cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Upcoming Table */}
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-digital overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-100 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-white/10">
                                    <tr>
                                        <th className="px-6 py-4">Asset & Sector</th>
                                        <th className="px-6 py-4">Payout Date</th>
                                        <th className="px-6 py-4">Position / Div per Share</th>
                                        <th className="px-6 py-4">Annual Yield</th>
                                        <th className="px-6 py-4 text-right">Estimated Cash Flow</th>
                                        <th className="px-6 py-4 text-center">DRIP Reinvestment</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-white/5 font-medium">
                                    {filteredUpcoming.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                                                No dividend assets match the current filter or search criteria.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUpcoming.map((item) => (
                                            <tr key={item.id} className="hover:bg-slate-100/70 dark:hover:bg-slate-800/50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-white/10 flex items-center justify-center text-lg shadow-sm">
                                                            {item.icon}
                                                        </div>
                                                        <div>
                                                            <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                                                                <span>{item.symbol}</span>
                                                                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                                                    item.status === 'Confirmed' 
                                                                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                                                                        : item.status === 'Declared'
                                                                        ? 'bg-primary/10 text-primary border border-primary/20'
                                                                        : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                                                }`}>
                                                                    {item.status}
                                                                </span>
                                                            </div>
                                                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                                {item.name} &bull; <span className="font-semibold">{item.sector}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4">
                                                    <div className="font-mono font-bold text-slate-900 dark:text-white">
                                                        {item.paymentDate}
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                        Ex-Div: {item.exDividendDate}
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4">
                                                    <div className="font-mono text-slate-900 dark:text-white">
                                                        {item.shares.toLocaleString()} shares
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                        ${item.dividendPerShare.toFixed(3)} / share ({item.payoutFrequency})
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4">
                                                    <div className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                                                        {item.annualYield.toFixed(2)}% APY
                                                    </div>
                                                    <div className="text-[11px] text-slate-500">
                                                        0% Sovereign Tax
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4 text-right">
                                                    <div className="font-mono font-black text-base text-slate-900 dark:text-white">
                                                        +${item.estimatedPayout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {item.isDripEnabled ? 'Compounding in shares' : 'Cash sweep'}
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4 text-center">
                                                    <button
                                                        onClick={() => toggleDrip(item.id)}
                                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border cursor-pointer ${
                                                            item.isDripEnabled
                                                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                                                : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-white/10 hover:bg-slate-300 dark:hover:bg-slate-700'
                                                        }`}
                                                    >
                                                        {item.isDripEnabled ? 'DRIP Active' : 'Cash Sweep'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================ */}
            {/* VIEW 2: HISTORICAL INCOME & GROWTH ANALYTICS                 */}
            {/* ============================================================ */}
            {activeSection === 'HISTORY' && (
                <div className="space-y-8">
                    {/* Monthly Income Visual Chart */}
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-digital">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                            <div>
                                <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                                    <TrendingUp className="w-5 h-5 text-emerald-500" />
                                    <span>Historical Monthly Dividend Payout Trajectory</span>
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-1">
                                    Track realized sovereign income distributions month-over-month.
                                </p>
                            </div>
                            <div className="flex items-center gap-4 text-xs font-bold text-slate-600 dark:text-slate-400">
                                <div className="flex items-center gap-1.5">
                                    <span className="w-3 h-3 bg-primary rounded"></span>
                                    <span>Realized Income</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <span className="w-3 h-3 bg-emerald-500/60 rounded border border-dashed border-emerald-400"></span>
                                    <span>Projected</span>
                                </div>
                            </div>
                        </div>

                        {/* Bar Chart Visualization */}
                        <div className="h-56 flex items-end gap-2 sm:gap-4 pt-6 px-2 overflow-x-auto scrollbar-none border-b border-slate-200 dark:border-white/10">
                            {MONTHLY_DIVIDEND_HISTORY.map((m, idx) => {
                                const maxAmount = 2500;
                                const heightPercent = Math.min(100, (m.amount / maxAmount) * 100);
                                return (
                                    <div key={idx} className="flex-1 min-w-[40px] flex flex-col items-center gap-2 group h-full justify-end">
                                        <span className="text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                            ${m.amount}
                                        </span>
                                        <div 
                                            style={{ height: `${heightPercent}%` }}
                                            className={`w-full max-w-[36px] rounded-t-lg transition-all ${
                                                m.projected
                                                    ? 'bg-emerald-500/40 border border-dashed border-emerald-400'
                                                    : 'bg-primary hover:bg-primary/80 shadow-md'
                                            }`}
                                        ></div>
                                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-tighter truncate w-full text-center">
                                            {m.month.split(' ')[0]}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Historical Table */}
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-digital overflow-hidden">
                        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
                            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                                <Clock className="w-4 h-4 text-primary" />
                                <span>Realized Dividend Distributions Ledger</span>
                            </h3>
                            <span className="text-xs font-mono font-bold text-slate-500">
                                Total Settled: ${totalHistoricalEarned.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-100 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-white/10">
                                    <tr>
                                        <th className="px-6 py-4">Settlement Date</th>
                                        <th className="px-6 py-4">Asset Ticker</th>
                                        <th className="px-6 py-4 text-right">Gross Dividend</th>
                                        <th className="px-6 py-4 text-center">Withholding Tax</th>
                                        <th className="px-6 py-4 text-right">Net Received</th>
                                        <th className="px-6 py-4">Disposition / Account</th>
                                        <th className="px-6 py-4 text-right">Voucher Ref</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-white/5 font-medium">
                                    {historicalDividends.map((h) => (
                                        <tr key={h.id} className="hover:bg-slate-100/70 dark:hover:bg-slate-800/50 transition-colors">
                                            <td className="px-6 py-4 font-mono font-bold text-slate-900 dark:text-white">
                                                {h.date}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-extrabold text-slate-900 dark:text-white">{h.symbol}</div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">{h.name}</div>
                                            </td>
                                            <td className="px-6 py-4 text-right font-mono text-slate-700 dark:text-slate-300">
                                                ${h.grossAmount.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                                    $0.00 (0% Treaty)
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                                                +${h.netAmount.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                {h.dripReinvested ? (
                                                    <span className="flex items-center gap-1 text-primary">
                                                        <Repeat className="w-3.5 h-3.5" />
                                                        {h.destinationAccount}
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1 text-emerald-500">
                                                        <Landmark className="w-3.5 h-3.5" />
                                                        {h.destinationAccount}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-right font-mono text-xs text-slate-500">
                                                {h.voucherRef}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================ */}
            {/* VIEW 3: DRIP COMPOUND SIMULATOR                              */}
            {/* ============================================================ */}
            {activeSection === 'SIMULATOR' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    {/* Controls */}
                    <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-digital space-y-6">
                        <div>
                            <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                                <Repeat className="w-5 h-5 text-emerald-500" />
                                <span>Compound Acceleration Controls</span>
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-1">
                                Test how reinvesting your dividends transforms long-term capital accumulation.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <div className="flex justify-between text-xs font-bold uppercase mb-1">
                                    <span className="text-slate-700 dark:text-slate-300">Principal Portfolio Base</span>
                                    <span className="font-mono text-primary font-black">${simPrincipal.toLocaleString()}</span>
                                </div>
                                <input
                                    type="range"
                                    min="5000"
                                    max="500000"
                                    step="5000"
                                    value={simPrincipal}
                                    onChange={(e) => setSimPrincipal(parseInt(e.target.value))}
                                    className="w-full accent-primary h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between text-xs font-bold uppercase mb-1">
                                    <span className="text-slate-700 dark:text-slate-300">Monthly Added Contribution</span>
                                    <span className="font-mono text-primary font-black">${simMonthlyAdd.toLocaleString()}/mo</span>
                                </div>
                                <input
                                    type="range"
                                    min="0"
                                    max="5000"
                                    step="100"
                                    value={simMonthlyAdd}
                                    onChange={(e) => setSimMonthlyAdd(parseInt(e.target.value))}
                                    className="w-full accent-primary h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between text-xs font-bold uppercase mb-1">
                                    <span className="text-slate-700 dark:text-slate-300">Average Portfolio Dividend Yield</span>
                                    <span className="font-mono text-emerald-500 font-black">{simYield}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="1.0"
                                    max="12.0"
                                    step="0.25"
                                    value={simYield}
                                    onChange={(e) => setSimYield(parseFloat(e.target.value))}
                                    className="w-full accent-emerald-500 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between text-xs font-bold uppercase mb-1">
                                    <span className="text-slate-700 dark:text-slate-300">Annual Dividend Growth Rate</span>
                                    <span className="font-mono text-amber-500 font-black">{simGrowth}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="0.0"
                                    max="15.0"
                                    step="0.5"
                                    value={simGrowth}
                                    onChange={(e) => setSimGrowth(parseFloat(e.target.value))}
                                    className="w-full accent-amber-500 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between text-xs font-bold uppercase mb-1">
                                    <span className="text-slate-700 dark:text-slate-300">Compound Horizon Horizon</span>
                                    <span className="font-mono text-primary font-black">{simYears} Years</span>
                                </div>
                                <input
                                    type="range"
                                    min="1"
                                    max="30"
                                    step="1"
                                    value={simYears}
                                    onChange={(e) => setSimYears(parseInt(e.target.value))}
                                    className="w-full accent-primary h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                                />
                            </div>
                        </div>

                        <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 text-xs font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
                            💡 First Pacific Sovereign DRIP executes orders with zero slippage and no trade commissions, reinvesting fractional shares within 1 second of distribution clearance.
                        </div>
                    </div>

                    {/* Results & Visual */}
                    <div className="lg:col-span-7 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-digital flex flex-col justify-between space-y-6">
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <span className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                    Projected Valuation at Year {simYears}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400">
                                    +{(((latestSim.dripBalance - latestSim.cashBalance) / latestSim.cashBalance) * 100).toFixed(1)}% DRIP Advantage
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                        With Automated DRIP
                                    </span>
                                    <p className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white mt-1">
                                        ${latestSim.dripBalance.toLocaleString()}
                                    </p>
                                    <span className="text-xs font-semibold text-emerald-500">
                                        Annual Dividend: ${latestSim.annualDividend.toLocaleString()}/yr
                                    </span>
                                </div>

                                <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                        Without DRIP (Cash Withdrawn)
                                    </span>
                                    <p className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white mt-1">
                                        ${latestSim.cashBalance.toLocaleString()}
                                    </p>
                                    <span className="text-xs font-semibold text-slate-500">
                                        Forfeited Compound Momentum
                                    </span>
                                </div>
                            </div>

                            {/* SVG Comparison Curve */}
                            <div className="h-44 relative bg-slate-100 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-white/10 flex flex-col justify-between">
                                <svg className="w-full h-full absolute inset-0 p-4 overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                                    <polyline
                                        fill="none"
                                        stroke="#10b981"
                                        strokeWidth="3"
                                        points={simulationData.map((d, i) => {
                                            const x = (i / (simulationData.length - 1)) * 100;
                                            const y = 100 - (d.dripBalance / latestSim.dripBalance) * 90;
                                            return `${x},${y}`;
                                        }).join(' ')}
                                    />
                                    <polyline
                                        fill="none"
                                        stroke="#64748b"
                                        strokeWidth="2"
                                        strokeDasharray="4"
                                        points={simulationData.map((d, i) => {
                                            const x = (i / (simulationData.length - 1)) * 100;
                                            const y = 100 - (d.cashBalance / latestSim.dripBalance) * 90;
                                            return `${x},${y}`;
                                        }).join(' ')}
                                    />
                                </svg>
                                <div className="relative z-10 flex justify-between text-xs font-mono text-slate-500 pointer-events-none">
                                    <span>Today ($0)</span>
                                    <span className="text-emerald-500 font-bold">DRIP Compound Growth</span>
                                    <span>Year {simYears}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-400">
                            <span>Sovereign Tax Benefit: 100% Tax-Deferred Compounding</span>
                            <span className="text-primary font-mono">${(latestSim.dripBalance - latestSim.cashBalance).toLocaleString()} Extra Growth</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Add Dividend Asset */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                                <Plus className="w-5 h-5 text-primary" />
                                <span>Schedule Dividend Asset</span>
                            </h3>
                            <button
                                onClick={() => setIsAddModalOpen(false)}
                                className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleAddPosition} className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                                    Asset Symbol
                                </label>
                                <input
                                    type="text"
                                    value={newSymbol}
                                    onChange={(e) => setNewSymbol(e.target.value)}
                                    placeholder="e.g. KO, PG, JNJ, FPB.BOND"
                                    required
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-primary"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                                    Full Asset / Company Name
                                </label>
                                <input
                                    type="text"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    placeholder="e.g. Coca-Cola Sovereign Trust"
                                    required
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-primary"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                                        Nominal Shares
                                    </label>
                                    <input
                                        type="number"
                                        value={newShares}
                                        onChange={(e) => setNewShares(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                                        Dividend / Share ($)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={newDividendPerShare}
                                        onChange={(e) => setNewDividendPerShare(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                                        Frequency
                                    </label>
                                    <select
                                        value={newFrequency}
                                        onChange={(e) => setNewFrequency(e.target.value as any)}
                                        className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                                    >
                                        <option value="Monthly">Monthly</option>
                                        <option value="Quarterly">Quarterly</option>
                                        <option value="Semi-Annual">Semi-Annual</option>
                                        <option value="Annual">Annual</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block mb-1">
                                        Next Payout Date
                                    </label>
                                    <input
                                        type="date"
                                        value={newPaymentDate}
                                        onChange={(e) => setNewPaymentDate(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="flex-1 py-3 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-primary/20"
                                >
                                    Add Position
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
