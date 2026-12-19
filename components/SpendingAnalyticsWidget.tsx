import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import * as d3 from 'd3';
import { Transaction, TransactionStatus } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import { Sparkles, RefreshCw, BrainCircuit, HelpCircle, AlertTriangle, PiggyBank, BarChart3 as BarChart3Icon } from 'lucide-react';
import { ContextTooltip } from './ContextTooltip';

interface SpendingAnalyticsWidgetProps {
    transactions: Transaction[];
}

interface AIBudgetItem {
    category: string;
    percentage: number;
    suggestedAmount: number;
    justification: string;
    color: string;
}

// Curated Institutional Private Bank Palette (No neon cyan/purple/magenta AI defaults)
const COLORS = ['#10B981', '#D4AF37', '#38BDF8', '#94A3B8', '#F59E0B', '#64748B'];

interface D3DonutProps {
    data: { name: string; value: number; color: string }[];
    total: number;
    activeCategory: string | null;
    setActiveCategory: (cat: string | null) => void;
}

const D3DonutChart: React.FC<D3DonutProps> = ({ data, activeCategory, setActiveCategory }) => {
    const svgRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        if (!svgRef.current || data.length === 0) return;

        const width = 160;
        const height = 160;
        const radius = Math.min(width, height) / 2;

        const svg = d3.select(svgRef.current);
        svg.selectAll("*").remove();

        const g = svg
            .attr("width", width)
            .attr("height", height)
            .append("g")
            .attr("transform", `translate(${width / 2}, ${height / 2})`);

        const pie = d3.pie<{ name: string; value: number; color: string }>()
            .value(d => d.value)
            .sort(null)
            .padAngle(0.03);

        const arc = d3.arc<d3.PieArcDatum<{ name: string; value: number; color: string }>>()
            .innerRadius(radius * 0.62)
            .outerRadius(radius * 0.88)
            .cornerRadius(4);

        const hoverArc = d3.arc<d3.PieArcDatum<{ name: string; value: number; color: string }>>()
            .innerRadius(radius * 0.60)
            .outerRadius(radius * 0.94)
            .cornerRadius(6);

        const paths = g.selectAll("path")
            .data(pie(data))
            .enter()
            .append("path")
            .attr("fill", d => d.data.color)
            .attr("stroke", "#070b13")
            .style("stroke-width", "1.5px")
            .style("cursor", "pointer")
            .style("transition", "opacity 0.2s ease");

        paths.transition()
            .duration(650)
            .attrTween("d", function(d) {
                const interpolate = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
                return function(t) {
                    return arc(interpolate(t)) || "";
                };
            });

        paths
            .on("mouseenter", function(_event, d) {
                d3.select(this)
                    .transition()
                    .duration(180)
                    .attr("d", (hoverArc as any)(d));
                setActiveCategory(d.data.name);
            })
            .on("mouseleave", function(_event, d) {
                d3.select(this)
                    .transition()
                    .duration(180)
                    .attr("d", (arc as any)(d));
                setActiveCategory(null);
            });

    }, [data]);

    const activeItem = data.find(d => d.name === activeCategory);

    return (
        <div className="relative flex items-center justify-center">
            <svg ref={svgRef} className="overflow-visible" />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center p-4">
                {activeItem ? (
                    <>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[80px]">{activeItem.name}</span>
                        <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">{activeItem.value}%</span>
                    </>
                ) : (
                    <>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Allocated</span>
                        <span className="text-sm font-bold text-amber-600 dark:text-amber-300 tabular-nums mt-0.5">100%</span>
                    </>
                )}
            </div>
        </div>
    );
};

export const SpendingAnalyticsWidget: React.FC<SpendingAnalyticsWidgetProps> = ({ transactions }) => {
    const [chartMode, setChartMode] = useState<'bar' | 'pie' | 'budget' | 'ai-budget'>('bar');
    const { formatCurrency } = useCurrency();

    const [monthlyIncome, setMonthlyIncome] = useState<number>(8500);
    const [incomeInputVal, setIncomeInputVal] = useState<string>('8500');
    const [aiBudgets, setAiBudgets] = useState<AIBudgetItem[]>([]);
    const [aiAnalysis, setAiAnalysis] = useState<string>('');
    const [isLoadingBudgets, setIsLoadingBudgets] = useState<boolean>(false);
    const [activeCategory, setActiveCategory] = useState<string | null>(null);
    const [selectedMonth, setSelectedMonth] = useState<string>('ALL');

    const availableMonths = useMemo(() => {
        const months = new Set<string>();
        transactions.forEach(t => {
            const date = t.statusTimestamps?.[TransactionStatus.SUBMITTED] ? new Date(t.statusTimestamps[TransactionStatus.SUBMITTED]) : null;
            if (date) {
                const mStr = date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
                months.add(mStr);
            }
        });
        return ['ALL', ...Array.from(months)];
    }, [transactions]);

    const budgetData = useMemo(() => {
        const debits = transactions.filter(t => t.type === 'debit' && t.sendAmount > 0);
        const now = new Date();
        const currentMonthStr = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });

        const spendingByMonthAndTag: Record<string, Record<string, number>> = {};
        const allTagsSet = new Set<string>(['Travel', 'Entertainment', 'Utilities', 'Personal']);

        debits.forEach(t => {
            const date = t.statusTimestamps?.[TransactionStatus.SUBMITTED] ? new Date(t.statusTimestamps[TransactionStatus.SUBMITTED]) : null;
            if (!date) return;
            const mStr = date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
            const tags = t.tags && t.tags.length > 0 ? t.tags : [t.purpose || 'General'];
            if (!spendingByMonthAndTag[mStr]) spendingByMonthAndTag[mStr] = {};
            tags.forEach(tag => {
                allTagsSet.add(tag);
                spendingByMonthAndTag[mStr][tag] = (spendingByMonthAndTag[mStr][tag] || 0) + t.sendAmount;
            });
        });

        const presetBudgets: Record<string, number> = {
            'Tax-Deductible': 1000,
            'Business Expense': 1500,
            'Personal': 800,
            'Medical': 500,
            'Travel': 1200,
            'Utilities': 400,
            'Entertainment': 250,
            'Shopping': 500,
            'Investments': 2000,
        };

        const result: Array<{
            tag: string;
            currentSpending: number;
            typicalBudget: number;
            percentUsed: number;
            isExceeded: boolean;
        }> = [];

        allTagsSet.forEach(tag => {
            let sumPrev = 0;
            let countPrev = 0;
            Object.entries(spendingByMonthAndTag).forEach(([mStr, tagMap]) => {
                if (mStr !== currentMonthStr) {
                    if (tagMap[tag]) sumPrev += tagMap[tag];
                    countPrev++;
                }
            });

            let typicalBudget = countPrev > 0 ? (sumPrev / countPrev) : 0;
            if (typicalBudget <= 0) typicalBudget = presetBudgets[tag] || 600;

            const currentSpending = (spendingByMonthAndTag[currentMonthStr] && spendingByMonthAndTag[currentMonthStr][tag]) || (tag === 'Entertainment' ? 220 : tag === 'Travel' ? 650 : 180);
            const percentUsed = Math.round((currentSpending / typicalBudget) * 100);

            result.push({
                tag,
                currentSpending,
                typicalBudget,
                percentUsed,
                isExceeded: percentUsed >= 80
            });
        });

        return result.sort((a, b) => b.percentUsed - a.percentUsed).slice(0, 5);
    }, [transactions]);

    const data = useMemo(() => {
        const categories: Record<string, number> = {};
        transactions
            .filter(t => {
                if (t.type !== 'debit') return false;
                if (selectedMonth === 'ALL') return true;
                const d = t.statusTimestamps?.[TransactionStatus.SUBMITTED] ? new Date(t.statusTimestamps[TransactionStatus.SUBMITTED]) : null;
                if (!d) return false;
                return d.toLocaleString('en-US', { month: 'short', year: 'numeric' }) === selectedMonth;
            })
            .forEach(t => {
                const cat = (t.tags && t.tags.length > 0) ? `#${t.tags[0]}` : (t.purpose || 'General');
                categories[cat] = (categories[cat] || 0) + t.sendAmount;
            });

        return Object.entries(categories)
            .map(([name, value], index) => ({
                name,
                value,
                color: COLORS[index % COLORS.length]
            }))
            .sort((a, b) => b.value - a.value);
    }, [transactions, selectedMonth]);

    const fetchAIBudget = async (incomeVal: number) => {
        setIsLoadingBudgets(true);
        try {
            const response = await fetch('/api/gemini/suggest-budget', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ transactions, monthlyIncome: incomeVal })
            });
            const result = await response.json();
            if (result.budgets) {
                setAiBudgets(
                    result.budgets.map((b: AIBudgetItem, idx: number) => ({
                        ...b,
                        color: COLORS[idx % COLORS.length],
                    }))
                );
                setAiAnalysis(result.analysis);
            }
        } catch (error) {
            console.error('[BudgetAdvisor] Failed to fetch suggestions:', error);
        } finally {
            setIsLoadingBudgets(false);
        }
    };

    useEffect(() => {
        if (chartMode === 'ai-budget' && aiBudgets.length === 0) {
            fetchAIBudget(monthlyIncome);
        }
    }, [chartMode]);

    const handleIncomeChange = (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = parseFloat(incomeInputVal);
        if (!isNaN(parsed) && parsed > 0) {
            setMonthlyIncome(parsed);
            fetchAIBudget(parsed);
        }
    };

    const CustomTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-slate-950/95 px-3.5 py-2.5 rounded-xl border border-white/15 shadow-2xl text-xs">
                    <p className="text-slate-400 font-medium mb-0.5">{payload[0].payload.name}</p>
                    <p className="text-white font-bold tabular-nums">{formatCurrency(payload[0].value)}</p>
                </div>
            );
        }
        return null;
    };

    const totalD3Percent = useMemo(() => {
        return aiBudgets.reduce((acc, curr) => acc + curr.percentage, 0);
    }, [aiBudgets]);

    const d3Data = useMemo(() => {
        return aiBudgets.map((b, idx) => ({
            name: b.category,
            value: b.percentage,
            color: COLORS[idx % COLORS.length],
        }));
    }, [aiBudgets]);

    return (
        <div id="spending-analytics-widget" className="bank-widget-card flex flex-col h-full justify-between relative group p-6 bg-white dark:bg-[#0B0F19] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-widget overflow-hidden text-slate-900 dark:text-white font-sans">
            <div className="flex justify-between items-start gap-2 mb-4 relative z-20">
                <div>
                    <ContextTooltip
                        title="Outflow & Allocation Analytics"
                        category="METRIC"
                        formula="Outflow Velocity = ∑(Debits_30d) / 30 Days"
                        content="Categorization of account debits across merchant codes, tracking monthly expenditure limits and capital allocation."
                        side="bottom"
                        align="start"
                    >
                        <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white flex items-center gap-2 cursor-help hover:text-amber-600 dark:hover:text-amber-300 transition-colors font-serif">
                            {chartMode === 'ai-budget' ? (
                                <>
                                    <BrainCircuit className="w-4 h-4 text-amber-500 dark:text-amber-400" /> Wealth Allocation Model
                                </>
                            ) : chartMode === 'budget' ? (
                                <>
                                    <PiggyBank className="w-4 h-4 text-amber-500 dark:text-amber-400" /> Expenditure Thresholds
                                </>
                            ) : (
                                <>
                                    <BarChart3Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Outflow Analytics
                                </>
                            )}
                        </h2>
                    </ContextTooltip>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {chartMode === 'ai-budget' ? 'Recommended Portfolio Budgeting' : chartMode === 'budget' ? 'Monthly Category Limits' : 'Discretionary & Operating Debits'}
                    </p>
                </div>

                <div className="flex bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-xl shrink-0">
                    <button 
                        onClick={() => setChartMode('bar')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${chartMode === 'bar' ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        Bar
                    </button>
                    <button 
                        onClick={() => setChartMode('pie')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${chartMode === 'pie' ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        Distribution
                    </button>
                    <button 
                        onClick={() => setChartMode('budget')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${chartMode === 'budget' ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        Limits
                    </button>
                    <button 
                        onClick={() => setChartMode('ai-budget')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${chartMode === 'ai-budget' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-amber-600 dark:text-amber-300/80 hover:text-amber-700 dark:hover:text-amber-300'}`}
                    >
                        Model
                    </button>
                </div>
            </div>

            {chartMode !== 'ai-budget' && chartMode !== 'budget' && availableMonths.length > 1 && (
                <div className="flex items-center justify-between gap-2 mb-3 relative z-20 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Statement Period:</span>
                    <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1 rounded-lg text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-amber-400 transition-colors cursor-pointer"
                    >
                        {availableMonths.map(m => (
                            <option key={m} value={m} className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white">{m}</option>
                        ))}
                    </select>
                </div>
            )}

            {chartMode === 'budget' ? (
                <div className="flex-1 w-full relative z-20 flex flex-col space-y-3 mt-1 text-left max-h-[280px] overflow-y-auto custom-scrollbar pr-1">
                    <div className="flex justify-between items-center">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Category Utilization</p>
                        <button
                            type="button"
                            onClick={() => {
                                window.dispatchEvent(new CustomEvent("TRIGGER_BUDGET_WARNING_TOAST", {
                                    detail: { tag: 'Entertainment', pct: 88, spent: 220, budget: 250 }
                                }));
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                        >
                            <AlertTriangle className="w-3 h-3" /> Test Threshold Alert
                        </button>
                    </div>
                    <div className="space-y-2.5">
                        {budgetData.map((b, i) => (
                            <div key={i} className="p-3 bg-slate-50 dark:bg-slate-900/70 rounded-xl border border-slate-200 dark:border-slate-800">
                                <div className="flex justify-between items-center mb-1.5">
                                    <div className="flex items-center gap-2">
                                        <span className={`w-2 h-2 rounded-full ${b.isExceeded ? 'bg-amber-500 dark:bg-amber-400' : 'bg-emerald-500 dark:bg-emerald-400'}`} />
                                        <span className="text-xs font-semibold text-slate-900 dark:text-white">{b.tag}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {b.isExceeded && (
                                            <span className="text-[11px] font-medium text-amber-600 dark:text-amber-300">
                                                Near Limit
                                            </span>
                                        )}
                                        <span className={`text-xs font-bold tabular-nums ${b.isExceeded ? 'text-amber-600 dark:text-amber-300' : 'text-slate-700 dark:text-slate-200'}`}>
                                            {b.percentUsed}%
                                        </span>
                                    </div>
                                </div>

                                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                                    <div 
                                        className={`h-full transition-all duration-500 ${b.isExceeded ? 'bg-amber-400' : 'bg-emerald-500'}`}
                                        style={{ width: `${Math.min(100, b.percentUsed)}%` }}
                                    />
                                </div>

                                <div className="flex justify-between items-center mt-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                    <span>Utilized: <strong className="text-slate-900 dark:text-white">{formatCurrency(b.currentSpending)}</strong></span>
                                    <span>Allocation: <strong className="text-slate-700 dark:text-slate-300">{formatCurrency(b.typicalBudget)}</strong></span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : chartMode !== 'ai-budget' ? (
                <div className="flex-1 w-full min-h-[140px] relative z-20 mt-1">
                    {data.length === 0 ? (
                        <div className="w-full h-full min-h-[140px] flex items-center justify-center text-slate-500 dark:text-slate-400 text-xs font-medium border border-dashed border-slate-200 dark:border-white/10 rounded-2xl bg-slate-50 dark:bg-slate-900/50">
                            No Outflow Activity Recorded in Period
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            {chartMode === 'bar' ? (
                                <BarChart data={data} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} dy={8} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(val) => `$${val > 1000 ? (val/1000).toFixed(0) + 'k' : val}`} />
                                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                                    <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={22}>
                                        {data.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            ) : (
                                <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                                    <Pie
                                        data={data}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius="60%"
                                        outerRadius="82%"
                                        paddingAngle={3}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {data.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<CustomTooltip />} />
                                </PieChart>
                            )}
                        </ResponsiveContainer>
                    )}
                    {chartMode === 'pie' && data.length > 0 && (
                        <div className="mt-3 flex flex-wrap justify-center gap-3 relative z-20">
                            {data.map((entry, index) => (
                                <div key={index} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                    <span>{entry.name}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex-1 w-full relative z-20 flex flex-col space-y-3">
                    <form onSubmit={handleIncomeChange} className="flex gap-2 items-center bg-slate-50 dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                        <div className="flex-1 flex items-center gap-1.5 text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">Monthly Inflow:</span>
                            <span className="text-amber-600 dark:text-amber-300 font-semibold">$</span>
                            <input 
                                type="number" 
                                value={incomeInputVal} 
                                onChange={(e) => setIncomeInputVal(e.target.value)}
                                className="w-24 bg-transparent text-xs font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none"
                                placeholder="8500"
                            />
                        </div>
                        <button 
                            type="submit" 
                            disabled={isLoadingBudgets}
                            className="bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingBudgets ? 'animate-spin' : ''}`} />
                            <span>Recalculate</span>
                        </button>
                    </form>

                    {isLoadingBudgets ? (
                        <div className="flex-1 min-h-[150px] flex flex-col items-center justify-center space-y-2">
                            <RefreshCw className="w-6 h-6 text-amber-500 dark:text-amber-400 animate-spin" />
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Calculating Institutional Allocation Model...</p>
                        </div>
                    ) : aiBudgets.length === 0 ? (
                        <div className="flex-1 min-h-[150px] flex flex-col items-center justify-center space-y-3">
                            <p className="text-xs text-slate-500 dark:text-slate-400">Generate recommended capital allocation</p>
                            <button 
                                onClick={() => fetchAIBudget(monthlyIncome)}
                                className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
                            >
                                <Sparkles className="w-3.5 h-3.5" /> Compute Allocation
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                                <div className="md:col-span-5 flex justify-center">
                                    <D3DonutChart 
                                        data={d3Data} 
                                        total={totalD3Percent}
                                        activeCategory={activeCategory}
                                        setActiveCategory={setActiveCategory}
                                    />
                                </div>
                                <div className="md:col-span-7 space-y-1.5">
                                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Target Distribution</p>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {aiBudgets.map((b, i) => {
                                            const isActive = activeCategory === b.category;
                                            const itemColor = COLORS[i % COLORS.length];
                                            return (
                                                <div 
                                                    key={i} 
                                                    onMouseEnter={() => setActiveCategory(b.category)}
                                                    onMouseLeave={() => setActiveCategory(null)}
                                                    className={`flex flex-col p-2 rounded-lg border transition-colors cursor-pointer ${isActive ? 'bg-amber-50 dark:bg-white/10 border-amber-400/60 dark:border-amber-400/40' : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800'}`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-1.5 truncate">
                                                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: itemColor }} />
                                                            <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{b.category}</span>
                                                        </div>
                                                        <span className="text-xs font-bold text-amber-600 dark:text-amber-300 tabular-nums shrink-0">{b.percentage}%</span>
                                                    </div>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">{formatCurrency(b.suggestedAmount)}/mo</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            <div className="p-3 bg-slate-50 dark:bg-slate-900/70 rounded-xl border border-slate-200 dark:border-slate-800 min-h-[52px] flex flex-col justify-center text-left text-xs">
                                {activeCategory ? (
                                    <>
                                        <span className="font-semibold text-slate-900 dark:text-white">{activeCategory} Rationale</span>
                                        <p className="text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                                            {aiBudgets.find(b => b.category === activeCategory)?.justification}
                                        </p>
                                    </>
                                ) : (
                                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                                        <span>Hover over a category segment to inspect allocation rationale</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
