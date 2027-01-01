import React, { useState, useEffect } from 'react';
import { 
    FINTECH_TRADING_PLANS, 
    FINTECH_PROFITABLE_SECTORS, 
    TradingPlan, 
    InvestmentSector, 
    UserActivePlan, 
    UserSectorAllocation,
    calculatePlanReturns 
} from './cryptoTradingData';
import { RealisticCryptoCoin } from './RealisticCryptoCoin';
import { Account, CryptoAsset, CryptoHolding } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import { 
    Zap, 
    CheckCircle2, 
    Clock, 
    Shield, 
    TrendingUp, 
    Calculator, 
    ArrowUpRight, 
    Layers, 
    Award,
    ChevronRight,
    Sparkles,
    DollarSign
} from 'lucide-react';

interface FintechTradingPlansWidgetProps {
    checkingAccount?: Account;
    cryptoHoldings?: CryptoHolding[];
    cryptoAssets?: CryptoAsset[];
    onOpenTradingTerminal: () => void;
    addNotification?: (type: any, title: string, message: string) => void;
}

export const FintechTradingPlansWidget: React.FC<FintechTradingPlansWidgetProps> = ({
    checkingAccount,
    cryptoHoldings = [],
    cryptoAssets = [],
    onOpenTradingTerminal,
    addNotification
}) => {
    const { formatCurrency } = useCurrency();
    const [subTab, setSubTab] = useState<'PLANS' | 'SECTORS'>('PLANS');
    const [selectedPlanId, setSelectedPlanId] = useState<'plan-a' | 'plan-b' | 'plan-c'>('plan-a');
    const [depositInput, setDepositInput] = useState<number>(2000);

    const [activeUserPlans, setActiveUserPlans] = useState<UserActivePlan[]>(() => {
        const saved = localStorage.getItem('fintech_user_trading_plans');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { return []; }
        }
        return [
            {
                id: 'plan-act-1',
                planId: 'plan-a',
                planName: 'Plan A (Starter Growth)',
                depositAmount: 2500,
                dailyRoi: 0.03,
                durationDays: 6,
                startDate: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
                endDate: new Date(Date.now() + 4 * 24 * 3600 * 1000).toISOString(),
                earnedSoFar: 150,
                totalExpectedProfit: 450,
                status: 'ACTIVE'
            }
        ];
    });

    const [userSectorAllocations, setUserSectorAllocations] = useState<UserSectorAllocation[]>(() => {
        const saved = localStorage.getItem('fintech_user_sector_allocations');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { return []; }
        }
        return [
            {
                id: 'alloc-1',
                sectorId: 'crypto-trading-mining',
                sectorTitle: 'Cryptocurrency Trading & Mining',
                amount: 5000,
                allocatedAt: new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString(),
                accruedEarnings: 385,
                annualizedYield: 34.2
            }
        ];
    });

    useEffect(() => {
        localStorage.setItem('fintech_user_trading_plans', JSON.stringify(activeUserPlans));
    }, [activeUserPlans]);

    useEffect(() => {
        localStorage.setItem('fintech_user_sector_allocations', JSON.stringify(userSectorAllocations));
    }, [userSectorAllocations]);

    const activePlan = FINTECH_TRADING_PLANS.find(p => p.id === selectedPlanId) || FINTECH_TRADING_PLANS[0];
    const planReturns = calculatePlanReturns(activePlan, depositInput);

    const handleEnrollInPlan = (plan: TradingPlan, amount: number) => {
        if (amount < plan.minDeposit || (plan.maxDeposit && amount > plan.maxDeposit)) {
            if (addNotification) {
                addNotification('ERROR', 'Invalid Deposit', `Deposit must be between $${plan.minDeposit.toLocaleString()} and ${plan.maxDeposit ? `$${plan.maxDeposit.toLocaleString()}` : 'no limit'}.`);
            }
            return;
        }

        const newPlan: UserActivePlan = {
            id: `plan-${Date.now()}`,
            planId: plan.id,
            planName: plan.name,
            depositAmount: amount,
            dailyRoi: plan.dailyRoi,
            durationDays: plan.durationDays,
            startDate: new Date().toISOString(),
            endDate: new Date(Date.now() + plan.durationDays * 24 * 3600 * 1000).toISOString(),
            earnedSoFar: 0,
            totalExpectedProfit: amount * plan.dailyRoi * plan.durationDays,
            status: 'ACTIVE'
        };

        setActiveUserPlans(prev => [newPlan, ...prev]);

        if (addNotification) {
            addNotification(
                'SUCCESS',
                `Subscribed: ${plan.name}`,
                `Successfully deployed $${amount.toLocaleString()} into ${plan.name}. 24-hour payouts will trigger automatically at ${(plan.dailyRoi * 100).toFixed(0)}% daily.`
            );
        }
    };

    return (
        <div className="bg-[#0b111e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative overflow-hidden group">
            {/* Background Glow */}
            <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none"></div>

            {/* Header */}
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10 mb-6">
                <div>
                    <div className="flex items-center gap-2 mb-1.5">
                        <span className="p-1.5 rounded-lg bg-primary/15 text-primary border border-primary/30">
                            <Zap className="w-4 h-4" />
                        </span>
                        <span className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">
                            FintechWealth Invest Infrastructure
                        </span>
                        <span className="px-2 py-0.5 rounded text-[8px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            Verified
                        </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase">
                        Automated Trading Plans & Profitable Sectors
                    </h3>
                </div>

                <div className="flex items-center gap-2">
                    <div className="flex p-1 bg-slate-900 rounded-xl border border-white/10">
                        <button
                            onClick={() => setSubTab('PLANS')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                                subTab === 'PLANS' ? 'bg-primary text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            Trading Plans (6-Day)
                        </button>
                        <button
                            onClick={() => setSubTab('SECTORS')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                                subTab === 'SECTORS' ? 'bg-primary text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            Profitable Sectors (6)
                        </button>
                    </div>

                    <button
                        onClick={onOpenTradingTerminal}
                        className="px-3 py-2 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-slate-950 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shrink-0 shadow-lg shadow-primary/20 cursor-pointer"
                    >
                        <span>Full Terminal</span>
                        <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                </div>
            </div>

            {/* TAB 1: TRADING PLANS */}
            {subTab === 'PLANS' && (
                <div className="relative z-10 space-y-6">
                    {/* 3 Plans Overview Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {FINTECH_TRADING_PLANS.map(plan => {
                            const isSelected = selectedPlanId === plan.id;
                            const dailyPct = (plan.dailyRoi * 100).toFixed(0);
                            const totalPct = (plan.dailyRoi * plan.durationDays * 100).toFixed(0);

                            return (
                                <div
                                    key={plan.id}
                                    onClick={() => {
                                        setSelectedPlanId(plan.id);
                                        setDepositInput(plan.minDeposit);
                                    }}
                                    className={`p-5 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                                        isSelected
                                            ? 'bg-slate-900 border-primary ring-1 ring-primary shadow-[0_0_20px_rgba(14,197,242,0.15)]'
                                            : 'bg-slate-950/60 border-white/5 hover:border-white/15'
                                    }`}
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider">
                                            {plan.tier}
                                        </span>
                                        {plan.badge && (
                                            <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-primary/20 text-primary border border-primary/30">
                                                {plan.badge}
                                            </span>
                                        )}
                                    </div>
                                    <h4 className="text-sm font-black text-white uppercase tracking-tight mb-2">
                                        {plan.name}
                                    </h4>
                                    <div className="text-2xl font-black font-mono text-primary mb-1">
                                        {dailyPct}% <span className="text-xs text-slate-400 uppercase font-normal">Daily</span>
                                    </div>
                                    <div className="text-[10px] font-mono text-emerald-400 font-bold mb-3">
                                        +{totalPct}% Net Return in {plan.durationDays} Days (24h Payouts)
                                    </div>

                                    <div className="text-[10px] font-mono text-slate-400 space-y-1 pt-2 border-t border-white/5">
                                        <div className="flex justify-between">
                                            <span>Min Deposit:</span>
                                            <strong className="text-white">${plan.minDeposit.toLocaleString()}</strong>
                                        </div>
                                        <div className="flex justify-between">
                                            <span>Principal Return:</span>
                                            <strong className="text-emerald-400">100% Returned</strong>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Quick Deposit & Calculator Bar */}
                    <div className="p-5 rounded-2xl bg-slate-950/80 border border-white/10 flex flex-col lg:flex-row items-center justify-between gap-6">
                        <div className="w-full lg:w-1/2 space-y-2">
                            <div className="flex justify-between text-xs font-mono">
                                <span className="text-slate-400">Deposit Principal for {activePlan.name}:</span>
                                <strong className="text-primary font-bold">${depositInput.toLocaleString()}</strong>
                            </div>
                            <input
                                type="range"
                                min={activePlan.minDeposit}
                                max={activePlan.maxDeposit || 50000}
                                step={100}
                                value={depositInput}
                                onChange={e => setDepositInput(parseFloat(e.target.value))}
                                className="w-full accent-primary h-2 bg-slate-800 rounded-lg cursor-pointer"
                            />
                            <div className="flex justify-between text-[9px] font-mono text-slate-500">
                                <span>Min: ${activePlan.minDeposit.toLocaleString()}</span>
                                <span>Max: {activePlan.maxDeposit ? `$${activePlan.maxDeposit.toLocaleString()}` : 'No Limit'}</span>
                            </div>
                        </div>

                        {/* Calculated Stats */}
                        <div className="flex items-center gap-4 text-center shrink-0">
                            <div>
                                <span className="text-[9px] font-mono text-slate-400 uppercase block">Daily Payout</span>
                                <span className="text-base font-black font-mono text-emerald-400">
                                    +${planReturns.dailyProfit.toFixed(2)}
                                </span>
                            </div>
                            <div className="w-px h-8 bg-white/10"></div>
                            <div>
                                <span className="text-[9px] font-mono text-slate-400 uppercase block">Total Net Profit</span>
                                <span className="text-base font-black font-mono text-primary">
                                    +${planReturns.totalProfit.toFixed(2)}
                                </span>
                            </div>
                            <div className="w-px h-8 bg-white/10"></div>
                            <div>
                                <span className="text-[9px] font-mono text-slate-400 uppercase block">Gross Return</span>
                                <span className="text-base font-black font-mono text-white">
                                    ${planReturns.totalGrossReturn.toFixed(2)}
                                </span>
                            </div>

                            <button
                                onClick={() => handleEnrollInPlan(activePlan, depositInput)}
                                className="px-5 py-2.5 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-slate-950 font-black text-[11px] uppercase tracking-wider rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
                            >
                                Activate Plan
                            </button>
                        </div>
                    </div>

                    {/* Active Plans Strip */}
                    {activeUserPlans.length > 0 && (
                        <div className="space-y-3 pt-2">
                            <div className="text-xs font-mono uppercase text-slate-400 font-bold">
                                Active Automated Trading Plans ({activeUserPlans.length})
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {activeUserPlans.map(up => (
                                    <div key={up.id} className="p-4 rounded-xl bg-slate-950 border border-white/10 flex justify-between items-center">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-black text-white">{up.planName}</span>
                                                <span className="px-2 py-0.2 rounded text-[8px] font-mono font-bold bg-emerald-500/20 text-emerald-400">
                                                    6-Day Term
                                                </span>
                                            </div>
                                            <div className="text-[10px] font-mono text-slate-400 mt-1">
                                                Deposit: ${up.depositAmount.toLocaleString()} • Daily: +${(up.depositAmount * up.dailyRoi).toFixed(2)}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[9px] font-mono text-slate-400 block">Est. Net Profit</span>
                                            <span className="text-sm font-black font-mono text-primary">
                                                +${up.totalExpectedProfit.toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 2: OUR PROFITABLE SECTORS */}
            {subTab === 'SECTORS' && (
                <div className="relative z-10 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {FINTECH_PROFITABLE_SECTORS.map(sec => (
                            <div
                                key={sec.id}
                                className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 hover:border-primary/40 transition-all flex flex-col justify-between space-y-3"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xl">{sec.icon}</span>
                                        <div>
                                            <h4 className="text-xs font-black text-white uppercase tracking-tight">
                                                {sec.title}
                                            </h4>
                                            <span className="text-[9px] font-mono text-slate-400">{sec.category}</span>
                                        </div>
                                    </div>
                                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                        {sec.expectedRoi}
                                    </span>
                                </div>

                                <p className="text-[11px] text-slate-400 line-clamp-2">
                                    {sec.description}
                                </p>

                                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                    <span className="text-[10px] font-mono text-slate-400">
                                        Min: <strong className="text-white">${sec.minAllocation.toLocaleString()}</strong>
                                    </span>
                                    <button
                                        onClick={onOpenTradingTerminal}
                                        className="px-3 py-1.5 rounded-lg bg-primary/20 hover:bg-primary text-primary hover:text-slate-950 font-black text-[9px] uppercase tracking-wider border border-primary/30 transition-all cursor-pointer flex items-center gap-1"
                                    >
                                        <span>Allocate</span>
                                        <ChevronRight className="w-3 h-3" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
