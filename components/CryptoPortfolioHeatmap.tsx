import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { CryptoAsset, CryptoHolding } from '../types';
import { 
    SparklesIcon, 
    LockClosedIcon, 
    ArrowPathIcon,
    ShieldCheckIcon
} from './Icons';
import { ArrowUpRight, ArrowDownRight, Layers, Eye, Activity } from 'lucide-react';

interface CryptoPortfolioHeatmapProps {
    cryptoAssets?: CryptoAsset[];
    cryptoHoldings?: CryptoHolding[];
    onSelectAsset?: (asset: CryptoAsset) => void;
    onStakeAsset?: (assetId: string) => void;
}

interface HeatmapNode extends d3.SimulationNodeDatum {
    id: string;
    name: string;
    symbol: string;
    price: number;
    change24h: number;
    apr: number;
    amount: number;
    usdValue: number;
    stakedAmount: number;
    liquidAmount: number;
    radius: number;
    portfolioShare: number;
    color: string;
}

const DEFAULT_ASSETS_FALLBACK: Partial<CryptoAsset>[] = [
    { id: 'btc', name: 'Bitcoin', symbol: 'BTC', price: 92450.00, change24h: 3.42, marketCap: 1820000000000 },
    { id: 'eth', name: 'Ethereum', symbol: 'ETH', price: 3420.00, change24h: 4.85, marketCap: 412000000000 },
    { id: 'sol', name: 'Solana', symbol: 'SOL', price: 188.50, change24h: 7.12, marketCap: 89000000000 },
    { id: 'ada', name: 'Cardano', symbol: 'ADA', price: 0.78, change24h: -1.24, marketCap: 28000000000 },
    { id: 'dot', name: 'Polkadot', symbol: 'DOT', price: 8.95, change24h: 2.15, marketCap: 12500000000 },
    { id: 'link', name: 'Chainlink', symbol: 'LINK', price: 19.40, change24h: 5.60, marketCap: 11400000000 },
    { id: 'usdt', name: 'Tether USD', symbol: 'USDT', price: 1.00, change24h: 0.01, marketCap: 118000000000 },
    { id: 'avax', name: 'Avalanche', symbol: 'AVAX', price: 32.80, change24h: -2.85, marketCap: 13200000000 },
    { id: 'bnb', name: 'BNB Chain', symbol: 'BNB', price: 615.00, change24h: 1.80, marketCap: 94000000000 }
];

const DEFAULT_HOLDINGS_FALLBACK: CryptoHolding[] = [
    { assetId: 'btc', amount: 1.45, avgBuyPrice: 65000, stakedAmount: 1.00, stakingApr: 3.5 },
    { assetId: 'eth', amount: 12.8, avgBuyPrice: 2800, stakedAmount: 10.0, stakingApr: 5.2 },
    { assetId: 'sol', amount: 85.0, avgBuyPrice: 120, stakedAmount: 60.0, stakingApr: 7.8 },
    { assetId: 'ada', amount: 4500, avgBuyPrice: 0.55, stakedAmount: 3000, stakingApr: 4.2 },
    { assetId: 'dot', amount: 350, avgBuyPrice: 6.80, stakedAmount: 250, stakingApr: 11.4 },
    { assetId: 'link', amount: 200, avgBuyPrice: 14.50, stakedAmount: 0, stakingApr: 6.0 },
    { assetId: 'usdt', amount: 25000, avgBuyPrice: 1.00, stakedAmount: 15000, stakingApr: 8.5 }
];

export const CryptoPortfolioHeatmap: React.FC<CryptoPortfolioHeatmapProps> = ({
    cryptoAssets,
    cryptoHoldings,
    onSelectAsset,
    onStakeAsset
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const [dimensions, setDimensions] = useState({ width: 0, height: 440 });
    const [colorMetric, setColorMetric] = useState<'PERFORMANCE' | 'APR'>('PERFORMANCE');
    const [onlyHoldings, setOnlyHoldings] = useState<boolean>(false);
    const [selectedNode, setSelectedNode] = useState<HeatmapNode | null>(null);
    const [hoveredNode, setHoveredNode] = useState<{ node: HeatmapNode; x: number; y: number } | null>(null);

    // Dynamic resize observer
    useEffect(() => {
        if (!containerRef.current) return;
        const observer = new ResizeObserver(entries => {
            if (!entries || entries.length === 0) return;
            const { width } = entries[0].contentRect;
            setDimensions({
                width: Math.max(320, width),
                height: width < 640 ? 400 : 460
            });
        });
        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    // Consolidate dataset
    const processedNodes = useMemo<HeatmapNode[]>(() => {
        const rawAssets = (cryptoAssets && cryptoAssets.length > 0) ? cryptoAssets : (DEFAULT_ASSETS_FALLBACK as CryptoAsset[]);
        const rawHoldings = (cryptoHoldings && cryptoHoldings.length > 0) ? cryptoHoldings : DEFAULT_HOLDINGS_FALLBACK;

        const baseList = rawAssets.map(asset => {
            const holding = rawHoldings.find(h => h.assetId.toLowerCase() === asset.id.toLowerCase() || h.assetId.toLowerCase() === asset.symbol.toLowerCase());
            const amount = holding ? holding.amount : 0;
            const stakedAmount = holding ? (holding.stakedAmount || 0) : 0;
            const liquidAmount = Math.max(0, amount - stakedAmount);
            const usdValue = amount * asset.price;
            const apr = holding?.stakingApr || (asset.id === 'dot' ? 11.4 : asset.id === 'sol' ? 7.8 : asset.id === 'usdt' ? 8.5 : asset.id === 'eth' ? 5.2 : 4.0);

            return {
                id: asset.id,
                name: asset.name,
                symbol: asset.symbol,
                price: asset.price,
                change24h: asset.change24h,
                apr,
                amount,
                usdValue,
                stakedAmount,
                liquidAmount,
                radius: 0,
                portfolioShare: 0,
                color: '#64748b'
            };
        });

        const filtered = onlyHoldings ? baseList.filter(a => a.amount > 0) : baseList;
        const totalPortfolioUsd = filtered.reduce((sum, a) => sum + a.usdValue, 0) || 1;

        // Radius scale: Min radius 26px, Max radius 74px
        const maxUsd = Math.max(...filtered.map(a => a.usdValue), 1000);
        const radiusScale = d3.scaleSqrt()
            .domain([0, maxUsd])
            .range([26, 74]);

        // Performance color interpolator
        const perfColorScale = d3.scaleLinear<string>()
            .domain([-5, -1, 0, 1.5, 6])
            .range(['#ef4444', '#f97316', '#475569', '#34d399', '#10b981']);

        // APR color interpolator
        const aprColorScale = d3.scaleLinear<string>()
            .domain([2, 5, 8, 12])
            .range(['#64748b', '#818cf8', '#a855f7', '#ec4899']);

        return filtered.map(item => {
            const share = (item.usdValue / totalPortfolioUsd) * 100;
            const radius = radiusScale(item.usdValue);
            const color = colorMetric === 'PERFORMANCE' 
                ? perfColorScale(item.change24h) 
                : aprColorScale(item.apr);

            return {
                ...item,
                radius,
                portfolioShare: share,
                color
            };
        });
    }, [cryptoAssets, cryptoHoldings, onlyHoldings, colorMetric]);

    // D3 Simulation and Rendering
    useEffect(() => {
        if (!svgRef.current || dimensions.width === 0 || processedNodes.length === 0) return;

        const svg = d3.select(svgRef.current);
        svg.selectAll('*').remove();

        const { width, height } = dimensions;

        // Deep copy nodes for D3 simulation
        const nodes: HeatmapNode[] = processedNodes.map(d => ({ ...d }));

        // Force simulation
        const simulation = d3.forceSimulation<HeatmapNode>(nodes)
            .force('center', d3.forceCenter(width / 2, height / 2).strength(0.8))
            .force('charge', d3.forceManyBody().strength(-30))
            .force('collide', d3.forceCollide<HeatmapNode>().radius(d => d.radius + 6).iterations(3))
            .force('x', d3.forceX(width / 2).strength(0.12))
            .force('y', d3.forceY(height / 2).strength(0.15))
            .stop();

        // Run simulation ticks synchronously for snappy rendering
        for (let i = 0; i < 150; ++i) simulation.tick();

        // Main chart group
        const g = svg.append('g').attr('class', 'chart-group');

        // Background subtle grid rings
        const centerRings = [60, 130, 200];
        centerRings.forEach(r => {
            g.append('circle')
                .attr('cx', width / 2)
                .attr('cy', height / 2)
                .attr('r', r)
                .attr('fill', 'none')
                .attr('stroke', '#334155')
                .attr('stroke-width', 1)
                .attr('stroke-dasharray', '3 4')
                .attr('opacity', 0.25);
        });

        // Bubble groups
        const bubbleGroups = g.selectAll<SVGGElement, HeatmapNode>('g.bubble')
            .data(nodes, d => d.id)
            .join('g')
            .attr('class', 'bubble cursor-pointer')
            .attr('transform', d => `translate(${d.x || width / 2},${d.y || height / 2})`);

        // Pulsing selection ring for selected node
        bubbleGroups.filter(d => selectedNode?.id === d.id)
            .append('circle')
            .attr('r', d => d.radius + 7)
            .attr('fill', 'none')
            .attr('stroke', '#38bdf8')
            .attr('stroke-width', 2.5)
            .attr('stroke-dasharray', '4 2')
            .attr('class', 'animate-spin-slow');

        // Main circle bubble
        bubbleGroups.append('circle')
            .attr('r', d => d.radius)
            .attr('fill', d => d.color)
            .attr('stroke', '#ffffff')
            .attr('stroke-width', d => selectedNode?.id === d.id ? 2.5 : 1)
            .attr('stroke-opacity', d => selectedNode?.id === d.id ? 0.9 : 0.3)
            .style('filter', d => `drop-shadow(0 4px 14px ${d.color}55)`)
            .style('transition', 'all 0.25s ease-out');

        // Inner glowing highlight arc for glossy depth
        bubbleGroups.append('path')
            .attr('d', d => {
                const r = d.radius;
                return `M ${-r * 0.6} ${-r * 0.4} A ${r * 0.8} ${r * 0.8} 0 0 1 ${r * 0.6} ${-r * 0.4}`;
            })
            .attr('fill', 'none')
            .attr('stroke', '#ffffff')
            .attr('stroke-width', 1.5)
            .attr('stroke-linecap', 'round')
            .attr('stroke-opacity', 0.35);

        // Asset Symbol Text
        bubbleGroups.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', d => d.radius > 45 ? '-0.5em' : '0.1em')
            .attr('fill', '#ffffff')
            .attr('font-weight', '900')
            .attr('font-family', 'monospace')
            .attr('font-size', d => d.radius > 50 ? '15px' : d.radius > 35 ? '12px' : '10px')
            .text(d => d.symbol);

        // Performance or APR metric text
        bubbleGroups.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', d => d.radius > 45 ? '0.9em' : '1.3em')
            .attr('fill', '#ffffff')
            .attr('font-weight', 'bold')
            .attr('font-family', 'monospace')
            .attr('font-size', d => d.radius > 45 ? '11px' : '9px')
            .attr('opacity', 0.95)
            .text(d => colorMetric === 'PERFORMANCE' 
                ? `${d.change24h > 0 ? '+' : ''}${d.change24h.toFixed(1)}%` 
                : `${d.apr.toFixed(1)}% APR`);

        // USD Holding valuation for larger bubbles
        bubbleGroups.filter(d => d.radius >= 42)
            .append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '2.2em')
            .attr('fill', '#e2e8f0')
            .attr('font-weight', '500')
            .attr('font-size', '9px')
            .attr('opacity', 0.8)
            .text(d => {
                if (d.usdValue >= 1000000) return `$${(d.usdValue / 1e6).toFixed(1)}M`;
                if (d.usdValue >= 1000) return `$${(d.usdValue / 1e3).toFixed(1)}K`;
                return `$${d.usdValue.toFixed(0)}`;
            });

        // Interactivity handlers
        bubbleGroups
            .on('mouseenter', function (event, d) {
                d3.select(this).select('circle')
                    .transition().duration(150)
                    .attr('r', d.radius * 1.08)
                    .attr('stroke-opacity', 1);

                const rect = containerRef.current?.getBoundingClientRect();
                const containerX = rect ? event.clientX - rect.left : event.clientX;
                const containerY = rect ? event.clientY - rect.top : event.clientY;

                setHoveredNode({
                    node: d,
                    x: containerX,
                    y: containerY
                });
            })
            .on('mousemove', function (event) {
                const rect = containerRef.current?.getBoundingClientRect();
                if (rect) {
                    setHoveredNode(prev => prev ? {
                        ...prev,
                        x: event.clientX - rect.left,
                        y: event.clientY - rect.top
                    } : null);
                }
            })
            .on('mouseleave', function (event, d) {
                d3.select(this).select('circle')
                    .transition().duration(150)
                    .attr('r', d.radius)
                    .attr('stroke-opacity', selectedNode?.id === d.id ? 0.9 : 0.3);

                setHoveredNode(null);
            })
            .on('click', function (event, d) {
                event.stopPropagation();
                setSelectedNode(d);
                if (onSelectAsset) {
                    const originalAsset = cryptoAssets?.find(a => a.id === d.id);
                    if (originalAsset) onSelectAsset(originalAsset);
                }
            });

    }, [processedNodes, dimensions, colorMetric, selectedNode]);

    return (
        <div className="bg-slate-900 border border-slate-700/80 p-6 sm:p-8 rounded-[2.5rem] shadow-2xl flex flex-col space-y-6 relative overflow-hidden">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-0.5 bg-emerald-500/10 border border-emerald-500/30 rounded-full mb-1">
                        <Activity className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-[9px] font-black text-emerald-300 uppercase tracking-widest">
                            D3.js Quantitative Bubble Matrix
                        </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
                        Crypto Portfolio Heatmap
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                        Color-coded by performance; bubble radii dynamically proportional to capital holdings valuation.
                    </p>
                </div>

                {/* Metric & Display Controls */}
                <div className="flex flex-wrap items-center gap-2">
                    {/* Performance vs APR Switcher */}
                    <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                        <button
                            onClick={() => setColorMetric('PERFORMANCE')}
                            className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${
                                colorMetric === 'PERFORMANCE'
                                    ? 'bg-emerald-600 text-white shadow-md'
                                    : 'text-slate-400 hover:text-white'
                            } cursor-pointer`}
                        >
                            24h Performance
                        </button>
                        <button
                            onClick={() => setColorMetric('APR')}
                            className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${
                                colorMetric === 'APR'
                                    ? 'bg-indigo-600 text-white shadow-md'
                                    : 'text-slate-400 hover:text-white'
                            } cursor-pointer`}
                        >
                            Staking APR
                        </button>
                    </div>

                    {/* Holdings Filter Toggle */}
                    <button
                        onClick={() => setOnlyHoldings(!onlyHoldings)}
                        className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-xl border transition-all ${
                            onlyHoldings
                                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                        } cursor-pointer`}
                    >
                        {onlyHoldings ? 'Funded Only' : 'All Currencies'}
                    </button>
                </div>
            </div>

            {/* Color Legend Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 px-3 py-2 bg-slate-950/70 rounded-xl border border-slate-800 text-[10px] font-mono">
                <div className="flex items-center gap-2 text-slate-400">
                    <span className="font-bold text-slate-300">Bubble Radius:</span>
                    <span>Proportional to USD Holdings Position</span>
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-slate-400 font-bold">
                        {colorMetric === 'PERFORMANCE' ? 'Color Legend:' : 'APR Yield:'}
                    </span>
                    {colorMetric === 'PERFORMANCE' ? (
                        <div className="flex items-center gap-1.5">
                            <span className="text-rose-400">-5%</span>
                            <div className="w-24 h-2.5 rounded-full bg-gradient-to-r from-rose-500 via-slate-600 to-emerald-500" />
                            <span className="text-emerald-400">+6%</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5">
                            <span className="text-slate-400">2%</span>
                            <div className="w-24 h-2.5 rounded-full bg-gradient-to-r from-slate-600 via-indigo-500 to-pink-500" />
                            <span className="text-pink-400">12%+</span>
                        </div>
                    )}
                </div>
            </div>

            {/* D3 Interactive Heatmap Stage */}
            <div 
                ref={containerRef} 
                className="w-full relative min-h-[400px] sm:min-h-[440px] bg-slate-950/90 rounded-2xl border border-slate-800/80 overflow-hidden flex items-center justify-center select-none"
                onClick={() => setSelectedNode(null)}
            >
                <svg
                    ref={svgRef}
                    width={dimensions.width}
                    height={dimensions.height}
                    className="overflow-visible"
                />

                {/* Floating Interactive Hover Tooltip */}
                {hoveredNode && (
                    <div
                        className="absolute pointer-events-none z-30 bg-slate-900/95 border border-slate-700 shadow-2xl p-3.5 rounded-2xl text-white font-mono text-xs w-64 backdrop-blur-md transition-all duration-75 ease-out"
                        style={{
                            left: Math.min(Math.max(10, hoveredNode.x + 15), dimensions.width - 270),
                            top: Math.min(Math.max(10, hoveredNode.y - 40), dimensions.height - 180)
                        }}
                    >
                        <div className="flex justify-between items-start border-b border-slate-800 pb-2 mb-2">
                            <div>
                                <span className="font-black text-sm uppercase text-white block">
                                    {hoveredNode.node.name}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                    {hoveredNode.node.symbol} · ${hoveredNode.node.price.toLocaleString()}
                                </span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                hoveredNode.node.change24h >= 0 
                                    ? 'bg-emerald-500/20 text-emerald-400' 
                                    : 'bg-rose-500/20 text-rose-400'
                            }`}>
                                {hoveredNode.node.change24h > 0 ? '+' : ''}{hoveredNode.node.change24h.toFixed(2)}%
                            </span>
                        </div>

                        <div className="space-y-1.5 text-[11px]">
                            <div className="flex justify-between">
                                <span className="text-slate-400">Total Holdings:</span>
                                <span className="font-black text-white">
                                    {hoveredNode.node.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {hoveredNode.node.symbol}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400">Position Value:</span>
                                <span className="font-black text-emerald-400">
                                    ${hoveredNode.node.usdValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400">Portfolio Weight:</span>
                                <span className="font-black text-indigo-300">
                                    {hoveredNode.node.portfolioShare.toFixed(1)}%
                                </span>
                            </div>
                            <div className="flex justify-between pt-1 border-t border-slate-800 text-[10px]">
                                <span className="text-indigo-400">🔒 Staked: {hoveredNode.node.stakedAmount.toFixed(2)}</span>
                                <span className="text-amber-400">⚡ {hoveredNode.node.apr}% APR</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Selected Asset Inspection Card */}
            {selectedNode && (
                <div className="bg-slate-800/80 border border-indigo-500/40 p-5 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-4 animate-fade-in">
                    <div className="flex items-center gap-4">
                        <div 
                            className="w-12 h-12 rounded-2xl flex items-center justify-center font-mono font-black text-white text-base shadow-lg"
                            style={{ backgroundColor: selectedNode.color }}
                        >
                            {selectedNode.symbol}
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="text-base font-black text-white uppercase tracking-tight">
                                    {selectedNode.name}
                                </h4>
                                <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-900 text-indigo-300 rounded border border-slate-700">
                                    {selectedNode.portfolioShare.toFixed(1)}% of Crypto
                                </span>
                            </div>
                            <p className="text-xs font-mono text-slate-300 mt-0.5">
                                Current Price: <strong>${selectedNode.price.toLocaleString()}</strong> · 24h Change:{' '}
                                <span className={selectedNode.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                                    {selectedNode.change24h > 0 ? '+' : ''}{selectedNode.change24h.toFixed(2)}%
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="text-left sm:text-right font-mono">
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest block">Holdings Value</span>
                            <span className="text-lg font-black text-emerald-400">
                                ${selectedNode.usdValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                        </div>

                        {onStakeAsset && selectedNode.liquidAmount > 0 && (
                            <button
                                onClick={() => onStakeAsset(selectedNode.id)}
                                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
                            >
                                <LockClosedIcon className="w-3.5 h-3.5" />
                                Stake ({selectedNode.liquidAmount.toFixed(2)} liquid)
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
