import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { CryptoHolding, CryptoAsset } from '../types';
import { LockClosedIcon, CheckCircleIcon, SparklesIcon, ChartBarIcon } from './Icons';

interface CryptoStakingDonutChartProps {
    cryptoHoldings?: CryptoHolding[];
    cryptoAssets?: CryptoAsset[];
}

interface AssetSliceData {
    assetId: string;
    symbol: string;
    name: string;
    price: number;
    totalAmount: number;
    stakedAmount: number;
    unstakedAmount: number;
    totalUsd: number;
    stakedUsd: number;
    unstakedUsd: number;
    stakedPercentage: number;
    apr: number;
}

const DEFAULT_HOLDINGS: CryptoHolding[] = [
    { assetId: 'btc', amount: 0.45, avgBuyPrice: 62000.00, stakedAmount: 0.15, stakingApr: 3.5 },
    { assetId: 'eth', amount: 4.8, avgBuyPrice: 3200.00, stakedAmount: 1.5, stakingApr: 5.2 },
    { assetId: 'sol', amount: 42.0, avgBuyPrice: 135.00, stakedAmount: 18.0, stakingApr: 7.8 }
];

const DEFAULT_PRICES: Record<string, { name: string; symbol: string; price: number; apr: number }> = {
    btc: { name: 'Bitcoin', symbol: 'BTC', price: 64230.50, apr: 3.5 },
    eth: { name: 'Ethereum', symbol: 'ETH', price: 3450.25, apr: 5.2 },
    sol: { name: 'Solana', symbol: 'SOL', price: 145.80, apr: 7.8 },
    ada: { name: 'Cardano', symbol: 'ADA', price: 0.45, apr: 4.2 },
    dot: { name: 'Polkadot', symbol: 'DOT', price: 7.20, apr: 11.4 }
};

export const CryptoStakingDonutChart: React.FC<CryptoStakingDonutChartProps> = ({
    cryptoHoldings,
    cryptoAssets
}) => {
    const d3Container = useRef<SVGSVGElement | null>(null);
    const [selectedView, setSelectedView] = useState<string>('all'); // 'all' or assetId
    const [hoveredSlice, setHoveredSlice] = useState<{ label: string; value: number; percent: number } | null>(null);

    // Compute structured breakdown for each asset
    const assetBreakdown: AssetSliceData[] = useMemo(() => {
        const rawHoldings = (cryptoHoldings && cryptoHoldings.length > 0) ? cryptoHoldings : DEFAULT_HOLDINGS;

        return rawHoldings.map((h) => {
            const assetInfo = cryptoAssets?.find(a => a.id === h.assetId);
            const fallback = DEFAULT_PRICES[h.assetId] || { 
                name: h.assetId.toUpperCase(), 
                symbol: h.assetId.toUpperCase(), 
                price: 100, 
                apr: 5.0 
            };

            const price = assetInfo?.price || fallback.price;
            const name = assetInfo?.name || fallback.name;
            const symbol = assetInfo?.symbol || fallback.symbol;
            const apr = h.stakingApr || fallback.apr;

            const total = h.amount || 0;
            const staked = Math.min(total, h.stakedAmount || 0);
            const unstaked = Math.max(0, total - staked);

            const totalUsd = total * price;
            const stakedUsd = staked * price;
            const unstakedUsd = unstaked * price;
            const stakedPercentage = total > 0 ? (staked / total) * 100 : 0;

            return {
                assetId: h.assetId,
                symbol,
                name,
                price,
                totalAmount: total,
                stakedAmount: staked,
                unstakedAmount: unstaked,
                totalUsd,
                stakedUsd,
                unstakedUsd,
                stakedPercentage,
                apr
            };
        });
    }, [cryptoHoldings, cryptoAssets]);

    // Active target asset or aggregate
    const activeAsset = useMemo(() => {
        if (selectedView === 'all') return null;
        return assetBreakdown.find(a => a.assetId === selectedView) || null;
    }, [selectedView, assetBreakdown]);

    // Compute chart data segments (Staked vs Unstaked)
    const chartSegments = useMemo(() => {
        if (activeAsset) {
            const total = activeAsset.totalAmount;
            return [
                {
                    label: 'Staked Assets',
                    value: activeAsset.stakedAmount,
                    usdValue: activeAsset.stakedUsd,
                    color: '#6366f1', // Indigo
                    percentage: total > 0 ? (activeAsset.stakedAmount / total) * 100 : 0,
                    symbol: activeAsset.symbol
                },
                {
                    label: 'Liquid (Unstaked)',
                    value: activeAsset.unstakedAmount,
                    usdValue: activeAsset.unstakedUsd,
                    color: '#10b981', // Emerald
                    percentage: total > 0 ? (activeAsset.unstakedAmount / total) * 100 : 0,
                    symbol: activeAsset.symbol
                }
            ];
        }

        // Aggregate All Portfolio
        const totalStakedUsd = assetBreakdown.reduce((sum, a) => sum + a.stakedUsd, 0);
        const totalUnstakedUsd = assetBreakdown.reduce((sum, a) => sum + a.unstakedUsd, 0);
        const totalPortfolioUsd = totalStakedUsd + totalUnstakedUsd;

        return [
            {
                label: 'Total Staked',
                value: totalStakedUsd,
                usdValue: totalStakedUsd,
                color: '#6366f1',
                percentage: totalPortfolioUsd > 0 ? (totalStakedUsd / totalPortfolioUsd) * 100 : 0,
                symbol: 'USD'
            },
            {
                label: 'Total Liquid Unstaked',
                value: totalUnstakedUsd,
                usdValue: totalUnstakedUsd,
                color: '#10b981',
                percentage: totalPortfolioUsd > 0 ? (totalUnstakedUsd / totalPortfolioUsd) * 100 : 0,
                symbol: 'USD'
            }
        ];
    }, [activeAsset, assetBreakdown]);

    // D3 Donut Rendering
    useEffect(() => {
        if (!d3Container.current) return;

        const svg = d3.select(d3Container.current);
        svg.selectAll('*').remove();

        const width = 280;
        const height = 280;
        const radius = Math.min(width, height) / 2;
        const innerRadius = radius * 0.65; // Donut hole
        const outerRadius = radius - 10;

        const g = svg
            .attr('width', width)
            .attr('height', height)
            .append('g')
            .attr('transform', `translate(${width / 2}, ${height / 2})`);

        // Defs for gradients & shadows
        const defs = svg.append('defs');
        
        // Indigo gradient for Staked
        const stakedGradient = defs.append('linearGradient')
            .attr('id', 'staked-gradient')
            .attr('x1', '0%').attr('y1', '0%')
            .attr('x2', '100%').attr('y2', '100%');
        stakedGradient.append('stop').attr('offset', '0%').attr('stop-color', '#818cf8');
        stakedGradient.append('stop').attr('offset', '100%').attr('stop-color', '#4f46e5');

        // Emerald gradient for Unstaked
        const unstakedGradient = defs.append('linearGradient')
            .attr('id', 'unstaked-gradient')
            .attr('x1', '0%').attr('y1', '0%')
            .attr('x2', '100%').attr('y2', '100%');
        unstakedGradient.append('stop').attr('offset', '0%').attr('stop-color', '#34d399');
        unstakedGradient.append('stop').attr('offset', '100%').attr('stop-color', '#059669');

        // Pie generator
        const pie = d3.pie<any>()
            .value((d: any) => Math.max(0.0001, d.value))
            .sort(null)
            .padAngle(0.04);

        // Arc generators
        const arc = d3.arc<any>()
            .innerRadius(innerRadius)
            .outerRadius(outerRadius)
            .cornerRadius(6);

        const arcHover = d3.arc<any>()
            .innerRadius(innerRadius - 4)
            .outerRadius(outerRadius + 6)
            .cornerRadius(8);

        const dataReady = pie(chartSegments);

        // Draw Arcs
        const path = g.selectAll('path')
            .data(dataReady)
            .enter()
            .append('path')
            .attr('d', arc)
            .attr('fill', (d: any) => d.data.label.includes('Staked') ? 'url(#staked-gradient)' : 'url(#unstaked-gradient)')
            .attr('stroke', '#0f172a')
            .attr('stroke-width', 3)
            .style('cursor', 'pointer')
            .style('filter', 'drop-shadow(0px 4px 10px rgba(0, 0, 0, 0.4))')
            .on('mouseenter', function(event: any, d: any) {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr('d', arcHover)
                    .style('filter', 'drop-shadow(0px 0px 16px rgba(99, 102, 241, 0.6))');

                setHoveredSlice({
                    label: d.data.label,
                    value: d.data.value,
                    percent: d.data.percentage
                });
            })
            .on('mouseleave', function() {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr('d', arc)
                    .style('filter', 'drop-shadow(0px 4px 10px rgba(0, 0, 0, 0.4))');

                setHoveredSlice(null);
            });

        // Add subtle center circle glow
        g.append('circle')
            .attr('r', innerRadius - 8)
            .attr('fill', '#0f172a')
            .attr('stroke', '#1e293b')
            .attr('stroke-width', 1.5);

    }, [chartSegments]);

    const currentStakedPct = useMemo(() => {
        const stakedSeg = chartSegments.find(s => s.label.includes('Staked'));
        return stakedSeg ? stakedSeg.percentage : 0;
    }, [chartSegments]);

    return (
        <div className="bg-slate-900 border border-slate-700/80 rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative overflow-hidden">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/15 border border-indigo-500/30 rounded-full mb-2">
                        <ChartBarIcon className="w-3.5 h-3.5 text-indigo-400" />
                        <span className="text-[9px] font-black text-indigo-300 uppercase tracking-widest">D3 Crypto Analytics</span>
                    </div>
                    <h3 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-2">
                        Staked vs. Unstaked Ratio
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                        Dynamic split between yield-generating locked contracts and liquid wallet assets.
                    </p>
                </div>

                <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-2xl border border-slate-800">
                    <button
                        onClick={() => setSelectedView('all')}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                            selectedView === 'all'
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        Portfolio Total
                    </button>
                    {assetBreakdown.map((a) => (
                        <button
                            key={a.assetId}
                            onClick={() => setSelectedView(a.assetId)}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                                selectedView === a.assetId
                                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            {a.symbol}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Content Area: Donut Chart + Asset Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Donut Chart Visualizer */}
                <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
                    <div className="relative">
                        <svg ref={d3Container} className="overflow-visible" />

                        {/* Central Donut Readout */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                {hoveredSlice ? hoveredSlice.label : (activeAsset ? `${activeAsset.symbol} Staked` : 'Total Staked')}
                            </span>
                            <span className="text-3xl font-black font-mono text-white tracking-tight mt-0.5">
                                {hoveredSlice 
                                    ? `${hoveredSlice.percent.toFixed(1)}%` 
                                    : `${currentStakedPct.toFixed(1)}%`}
                            </span>
                            <span className="text-[11px] font-mono text-indigo-400 mt-0.5 font-bold">
                                {hoveredSlice
                                    ? `$${hoveredSlice.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                                    : (activeAsset ? `${activeAsset.stakedAmount.toFixed(4)} ${activeAsset.symbol}` : '30-Day Smart Lock')}
                            </span>
                        </div>
                    </div>

                    {/* Quick Donut Legend */}
                    <div className="flex items-center gap-6 mt-4">
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                            <span className="text-xs font-black text-slate-300 uppercase tracking-wider">Staked (Locked)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                            <span className="text-xs font-black text-slate-300 uppercase tracking-wider">Liquid (Unstaked)</span>
                        </div>
                    </div>
                </div>

                {/* Per-Asset Split Cards */}
                <div className="lg:col-span-7 space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-400 px-2">
                        <span>Holding Asset</span>
                        <span>Staked vs Liquid Split</span>
                    </div>

                    <div className="space-y-2.5 max-h-[320px] overflow-y-auto custom-scrollbar pr-1">
                        {assetBreakdown.map((item) => {
                            const isSelected = selectedView === item.assetId;
                            return (
                                <div
                                    key={item.assetId}
                                    onClick={() => setSelectedView(item.assetId)}
                                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                                        isSelected 
                                            ? 'bg-indigo-950/40 border-indigo-500/50 shadow-lg shadow-indigo-950/50' 
                                            : 'bg-slate-800/60 border-slate-700/60 hover:border-slate-600 hover:bg-slate-800'
                                    }`}
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center font-black font-mono text-xs text-white">
                                                {item.symbol}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h4 className="text-sm font-black text-white uppercase">{item.name}</h4>
                                                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                                        +{item.apr}% APR
                                                    </span>
                                                </div>
                                                <span className="text-[10px] font-mono text-slate-400">
                                                    Total: {item.totalAmount.toFixed(4)} {item.symbol} (${item.totalUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })})
                                                </span>
                                            </div>
                                        </div>

                                        <div className="text-right">
                                            <span className="text-xs font-black font-mono text-indigo-300 block">
                                                {item.stakedPercentage.toFixed(1)}% Staked
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-mono">
                                                ${item.stakedUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })} locked
                                            </span>
                                        </div>
                                    </div>

                                    {/* Segmented Visual Bar */}
                                    <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden flex">
                                        <div 
                                            className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 transition-all duration-500"
                                            style={{ width: `${item.stakedPercentage}%` }}
                                            title={`Staked: ${item.stakedAmount.toFixed(4)} ${item.symbol}`}
                                        />
                                        <div 
                                            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500"
                                            style={{ width: `${100 - item.stakedPercentage}%` }}
                                            title={`Liquid: ${item.unstakedAmount.toFixed(4)} ${item.symbol}`}
                                        />
                                    </div>

                                    <div className="flex justify-between items-center text-[10px] font-mono mt-2 text-slate-400">
                                        <span className="flex items-center gap-1.5 text-indigo-300 font-bold">
                                            <LockClosedIcon className="w-3 h-3 text-indigo-400" />
                                            Staked: {item.stakedAmount.toFixed(4)} {item.symbol}
                                        </span>
                                        <span className="text-emerald-400 font-bold">
                                            Liquid: {item.unstakedAmount.toFixed(4)} {item.symbol}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};
