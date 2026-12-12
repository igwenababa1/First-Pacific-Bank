import React, { useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';
import { AnimatedCounter } from './AnimatedCounter';
import { ContextTooltip } from './ContextTooltip';

interface HistoricalNetWorthWidgetProps {
    totalNetWorth: number;
}

type TimeRange = 'month' | 'quarter' | 'year';

export const HistoricalNetWorthWidget: React.FC<HistoricalNetWorthWidgetProps> = ({ totalNetWorth }) => {
    const [range, setRange] = useState<TimeRange>('quarter');
    const { formatCurrency } = useCurrency();

    const chartData = useMemo(() => {
        const data: Array<{ label: string; date: string; value: number; benchmark: number }> = [];
        const base = totalNetWorth;
        const now = new Date();

        if (range === 'month') {
            for (let i = 29; i >= 0; i--) {
                const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
                const fluctuation = Math.sin(i * 0.4) * 0.015 - Math.cos(i * 0.15) * 0.008 - (i * 0.001);
                data.push({
                    label: date.toLocaleDateString([], { day: 'numeric', month: 'short' }),
                    date: date.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
                    value: parseFloat((base * (1 + (i === 0 ? 0 : fluctuation))).toFixed(2)),
                    benchmark: parseFloat((base * 0.95 * (1 + (i === 0 ? 0 : fluctuation * 0.6))).toFixed(2))
                });
            }
        } else if (range === 'quarter') {
            for (let i = 11; i >= 0; i--) {
                const date = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
                const fluctuation = Math.sin(i * 0.8) * 0.035 - (i * 0.005) - (Math.cos(i * 0.3) * 0.01);
                data.push({
                    label: `Wk ${12 - i}`,
                    date: `Week of ${date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`,
                    value: parseFloat((base * (1 + (i === 0 ? 0 : fluctuation))).toFixed(2)),
                    benchmark: parseFloat((base * 0.94 * (1 + (i === 0 ? 0 : fluctuation * 0.5))).toFixed(2))
                });
            }
        } else {
            for (let i = 11; i >= 0; i--) {
                const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const fluctuation = Math.sin(i * 0.6) * 0.08 - (i * 0.012) + (Math.sin(i * 1.8) * 0.02);
                data.push({
                    label: date.toLocaleDateString([], { month: 'short' }),
                    date: date.toLocaleDateString([], { month: 'long', year: 'numeric' }),
                    value: parseFloat((base * (1 + (i === 0 ? 0 : fluctuation))).toFixed(2)),
                    benchmark: parseFloat((base * 0.92 * (1 + (i === 0 ? 0 : fluctuation * 0.4))).toFixed(2))
                });
            }
        }
        return data;
    }, [totalNetWorth, range]);

    const startVal = chartData[0]?.value || 0;
    const endVal = chartData[chartData.length - 1]?.value || 0;
    const difference = endVal - startVal;
    const isPositive = difference >= 0;
    const pctChange = ((difference / (startVal || 1)) * 100).toFixed(2);

    return (
        <div className="bank-widget-card flex flex-col h-full justify-between relative group p-6 rounded-3xl bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 shadow-widget overflow-hidden text-slate-900 dark:text-white font-sans">
            {/* Header Controls */}
            <div className="relative z-10 flex flex-row items-center justify-between gap-2 mb-3">
                <div>
                    <ContextTooltip
                        title="Consolidated Capital Valuation"
                        category="METRIC"
                        formula="Valuation_t = ∑(Settled Balances_t) + Custodial Reserve"
                        content="Historical valuation curve tracking depository holdings, treasury reserves, and custodial assets benchmarked against institutional yields."
                        side="bottom"
                        align="start"
                    >
                        <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white flex items-center gap-2 cursor-help hover:text-amber-600 dark:hover:text-amber-300 transition-colors font-serif">
                            <TrendingUp className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                            Capital Valuation History
                        </h3>
                    </ContextTooltip>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Reconciled Book & Custodial Index
                    </p>
                </div>

                {/* Range Selector */}
                <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                    {(['month', 'quarter', 'year'] as TimeRange[]).map((r) => (
                        <button
                            key={r}
                            onClick={() => setRange(r)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                range === r
                                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            {r === 'month' ? '1M' : r === 'quarter' ? '3M' : '1Y'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Net Worth Change Stats */}
            <div className="flex justify-between items-end mb-3 z-10">
                <div>
                    <span className="text-xs text-content-muted font-medium">
                        Consolidated Valuation
                    </span>
                    <p className="text-2xl font-bold tracking-tight text-content-primary mt-0.5 leading-none tabular-nums">
                        <AnimatedCounter value={totalNetWorth} formatCurrency={formatCurrency} highlightOnUpdate={false} />
                    </p>
                </div>
                <div className="text-right">
                    <span className="text-xs text-content-muted font-medium">
                        Period Return
                    </span>
                    <p className={`text-xs font-semibold tracking-tight mt-0.5 leading-none flex items-center justify-end gap-1 tabular-nums ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPositive ? '+' : ''}{pctChange}%
                    </p>
                </div>
            </div>

            {/* Recharts Main AreaChart */}
            <div className="w-full flex-1 min-h-[140px] relative z-10 mt-1">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="widgetNetWorthGradLuxury" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <XAxis 
                            dataKey="label" 
                            stroke="#94a3b8" 
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            dy={8}
                        />
                        <YAxis 
                            stroke="#94a3b8" 
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                            dx={-5}
                            orientation="right"
                        />
                        <Tooltip 
                            content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                    return (
                                        <div className="bg-slate-950/95 border border-white/15 p-3 rounded-xl shadow-2xl text-xs text-white">
                                            <div className="text-slate-400 font-medium mb-1">{payload[0].payload.date}</div>
                                            <div className="text-white font-bold tabular-nums">
                                                Valuation: {formatCurrency(payload[0].value as number)}
                                            </div>
                                        </div>
                                    );
                                }
                                return null;
                            }}
                        />
                        <Area 
                            type="monotone" 
                            dataKey="value" 
                            stroke="#10b981" 
                            strokeWidth={2} 
                            fillOpacity={1} 
                            fill="url(#widgetNetWorthGradLuxury)" 
                            activeDot={{ r: 4, stroke: '#10b981', strokeWidth: 2, fill: '#ffffff' }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};
