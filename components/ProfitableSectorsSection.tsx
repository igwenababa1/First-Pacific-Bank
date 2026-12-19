import React, { useState, useRef, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import { 
  TrendingUp, 
  TrendingDown, 
  Sparkles, 
  Layers, 
  ShieldCheck, 
  CheckCircle2, 
  ArrowUpRight, 
  DollarSign, 
  Lock, 
  ExternalLink,
  ChevronRight,
  Zap,
  Award,
  BarChart3
} from 'lucide-react';
import { RealisticCryptoCoin } from './RealisticCryptoCoin';
import { NotificationType } from '../types';

export interface SectorCoin {
  symbol: string;
  name: string;
  weight: number; // percentage in basket
  price: number;
  change24h: number;
}

export interface ProfitableCryptoSector {
  id: string;
  name: string;
  category: string;
  icon: string;
  badge: string;
  avgChange24h: number;
  change7d: number;
  marketCap: string;
  volume30d: string;
  riskLevel: 'Conservative' | 'Balanced' | 'Growth' | 'High-Growth';
  expectedApy: string;
  description: string;
  keyDrivers: string[];
  historicalTrend: number[]; // 7-day or 14-day normalized index points for D3 sparkline
  coins: SectorCoin[];
}

export const PROFITABLE_CRYPTO_SECTORS: ProfitableCryptoSector[] = [
  {
    id: 'ai-tokens',
    name: 'AI & Decentralized Compute',
    category: 'Artificial Intelligence & Neural Compute',
    icon: '🤖',
    badge: '🔥 Highest Momentum',
    avgChange24h: 26.3,
    change7d: 48.2,
    marketCap: '$38.9B',
    volume30d: '$16.2B',
    riskLevel: 'High-Growth',
    expectedApy: '42.0% - 68.5%',
    description: 'Decentralized GPU compute networks, autonomous AI agent economic rails, and open-source intelligence training hubs.',
    keyDrivers: [
      'Surging global demand for enterprise GPU compute clusters',
      'Autonomous agent multi-sig wallets transacting on-chain',
      'Decentralized data crowdsourcing with tokenized incentive models'
    ],
    historicalTrend: [100, 106, 114, 111, 124, 136, 148.2],
    coins: [
      { symbol: 'FET', name: 'ASI Alliance', weight: 35, price: 1.48, change24h: 28.4 },
      { symbol: 'RENDER', name: 'Render Network', weight: 30, price: 6.25, change24h: 24.1 },
      { symbol: 'TAO', name: 'Bittensor', weight: 20, price: 340.50, change24h: 31.2 },
      { symbol: 'AKT', name: 'Akash Network', weight: 15, price: 3.12, change24h: 18.9 }
    ]
  },
  {
    id: 'layer-1',
    name: 'Layer-1 Base Protocols',
    category: 'Sovereign Consensus Networks',
    icon: '⚡',
    badge: '🏛️ Core Institutional Base',
    avgChange24h: 8.4,
    change7d: 16.8,
    marketCap: '$492.6B',
    volume30d: '$112.4B',
    riskLevel: 'Conservative',
    expectedApy: '18.5% - 28.0%',
    description: 'Fundamental L1 blockchains commanding billions in Total Value Locked (TVL) and institutional ETF inflows.',
    keyDrivers: [
      'Global institutional asset management spot ETF allocations',
      'Record-high active daily wallet addresses across Solana & Ethereum',
      'Sub-second transaction finality upgrades and throughput scaling'
    ],
    historicalTrend: [100, 102, 105, 103, 108, 111, 116.8],
    coins: [
      { symbol: 'ETH', name: 'Ethereum', weight: 40, price: 3520.00, change24h: 7.2 },
      { symbol: 'SOL', name: 'Solana', weight: 35, price: 146.50, change24h: 12.8 },
      { symbol: 'AVAX', name: 'Avalanche', weight: 15, price: 28.40, change24h: 6.5 },
      { symbol: 'NEAR', name: 'NEAR Protocol', weight: 10, price: 5.35, change24h: 9.1 }
    ]
  },
  {
    id: 'defi',
    name: 'DeFi & Automated Liquidity',
    category: 'Decentralized Finance & Yield',
    icon: '🏦',
    badge: '💰 Cash-Flow Generating',
    avgChange24h: 14.8,
    change7d: 29.4,
    marketCap: '$84.2B',
    volume30d: '$28.5B',
    riskLevel: 'Balanced',
    expectedApy: '24.5% - 39.0%',
    description: 'Automated market makers, over-collateralized lending markets, and revenue-sharing governance tokens.',
    keyDrivers: [
      'Fee-switch activation distributing genuine protocol revenues to holders',
      'Cross-chain intent-based liquidity bridges eliminating front-running',
      'Surge in real yields surpassing traditional sovereign treasury rates'
    ],
    historicalTrend: [100, 104, 108, 106, 115, 121, 129.4],
    coins: [
      { symbol: 'UNI', name: 'Uniswap', weight: 35, price: 8.90, change24h: 16.4 },
      { symbol: 'AAVE', name: 'Aave', weight: 30, price: 162.00, change24h: 18.2 },
      { symbol: 'MKR', name: 'Maker / Sky', weight: 20, price: 2150.00, change24h: 11.5 },
      { symbol: 'SNX', name: 'Synthetix', weight: 15, price: 2.10, change24h: 12.0 }
    ]
  },
  {
    id: 'rwa',
    name: 'Real World Assets (RWA)',
    category: 'Tokenized Physical & Sovereign Assets',
    icon: '🏢',
    badge: '🛡️ Asset-Backed Safety',
    avgChange24h: 11.2,
    change7d: 21.0,
    marketCap: '$24.7B',
    volume30d: '$7.8B',
    riskLevel: 'Conservative',
    expectedApy: '16.0% - 24.5%',
    description: 'Institutional tokenization of short-term US Treasuries, private credit, corporate debt, and luxury real estate.',
    keyDrivers: [
      'Wall Street giants (BlackRock, Franklin Templeton) scaling on-chain BUIDL funds',
      'Direct legal bankruptcy-remote SPV title deed backing',
      'Daily programmatic compounding yield distributions'
    ],
    historicalTrend: [100, 102.5, 106, 109, 112, 116, 121.0],
    coins: [
      { symbol: 'ONDO', name: 'Ondo Finance', weight: 45, price: 0.88, change24h: 14.2 },
      { symbol: 'LINK', name: 'Chainlink (CCIP)', weight: 35, price: 13.75, change24h: 9.8 },
      { symbol: 'POLYX', name: 'Polymesh', weight: 10, price: 0.28, change24h: 8.5 },
      { symbol: 'CFG', name: 'Centrifuge', weight: 10, price: 0.44, change24h: 7.6 }
    ]
  },
  {
    id: 'layer-2',
    name: 'Layer-2 & Modular Rollups',
    category: 'Ethereum Execution Scale',
    icon: '🧱',
    badge: '🚀 Gas Optimization Hub',
    avgChange24h: 9.6,
    change7d: 19.5,
    marketCap: '$19.4B',
    volume30d: '$8.9B',
    riskLevel: 'Balanced',
    expectedApy: '20.0% - 32.0%',
    description: 'Zero-knowledge proofs and optimistic rollups reducing Ethereum L1 gas fees by 99% while inheriting security.',
    keyDrivers: [
      'EIP-4844 Proto-Danksharding blobs reducing rollup gas costs to near-zero',
      'Rapid migration of high-frequency trading and Web3 gaming to rollups',
      'Inter-rollup unified liquidity bridges preventing liquidity fragmentation'
    ],
    historicalTrend: [100, 103, 107, 105, 111, 114, 119.5],
    coins: [
      { symbol: 'ARB', name: 'Arbitrum One', weight: 40, price: 0.62, change24h: 10.4 },
      { symbol: 'OP', name: 'Optimism', weight: 30, price: 1.68, change24h: 9.2 },
      { symbol: 'POL', name: 'Polygon', weight: 20, price: 0.42, change24h: 8.6 },
      { symbol: 'TIA', name: 'Celestia', weight: 10, price: 5.80, change24h: 11.0 }
    ]
  },
  {
    id: 'depin',
    name: 'DePIN (Physical Infrastructure)',
    category: 'Decentralized Hardware Networks',
    icon: '📡',
    badge: '🌐 Real Hardware Proof',
    avgChange24h: 18.5,
    change7d: 34.0,
    marketCap: '$16.8B',
    volume30d: '$6.4B',
    riskLevel: 'Growth',
    expectedApy: '28.0% - 44.0%',
    description: 'Decentralized physical hardware networks spanning decentralized 5G wireless, immutable file storage, and mapping sensors.',
    keyDrivers: [
      'Commercial enterprise migration to decentralized storage providers',
      'Global mesh 5G hotspot footprint expansion without telecom Capex',
      'Verified physical hardware proof-of-work cryptographic attestation'
    ],
    historicalTrend: [100, 105, 110, 108, 118, 125, 134.0],
    coins: [
      { symbol: 'HNT', name: 'Helium Network', weight: 35, price: 6.80, change24h: 22.4 },
      { symbol: 'FIL', name: 'Filecoin', weight: 30, price: 4.15, change24h: 14.8 },
      { symbol: 'AR', name: 'Arweave', weight: 20, price: 21.40, change24h: 19.2 },
      { symbol: 'THETA', name: 'Theta Network', weight: 15, price: 1.55, change24h: 16.0 }
    ]
  }
];

// D3-DRIVEN SPARKLINES COMPONENT
interface D3SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  isPositive?: boolean;
  sectorName: string;
}

export const D3Sparkline: React.FC<D3SparklineProps> = ({
  data,
  width = 240,
  height = 70,
  isPositive = true,
  sectorName
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; val: number; day: string } | null>(null);

  useEffect(() => {
    if (!svgRef.current || !data || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const margin = { top: 8, right: 8, bottom: 8, left: 8 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleLinear().domain([0, data.length - 1]).range([0, innerWidth]);
    const minVal = d3.min(data) || 0;
    const maxVal = d3.max(data) || 100;
    const padding = (maxVal - minVal) * 0.1 || 1;
    const yScale = d3.scaleLinear().domain([minVal - padding, maxVal + padding]).range([innerHeight, 0]);

    // Unique Gradient ID
    const gradientId = `spark-grad-${sectorName.replace(/[^a-zA-Z0-9]/g, '')}`;
    const defs = svg.append('defs');
    const linearGradient = defs
      .append('linearGradient')
      .attr('id', gradientId)
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    const strokeColor = isPositive ? '#10b981' : '#f43f5e';
    linearGradient
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', strokeColor)
      .attr('stop-opacity', 0.45);

    linearGradient
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', strokeColor)
      .attr('stop-opacity', 0.0);

    // Area generator
    const areaGenerator = d3
      .area<number>()
      .x((_, i) => xScale(i))
      .y0(innerHeight)
      .y1(d => yScale(d))
      .curve(d3.curveMonotoneX);

    // Line generator
    const lineGenerator = d3
      .line<number>()
      .x((_, i) => xScale(i))
      .y(d => yScale(d))
      .curve(d3.curveMonotoneX);

    // Render Area
    g.append('path')
      .datum(data)
      .attr('fill', `url(#${gradientId})`)
      .attr('d', areaGenerator);

    // Render Line
    const path = g
      .append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', strokeColor)
      .attr('stroke-width', 2.5)
      .attr('stroke-linecap', 'round')
      .attr('stroke-linejoin', 'round')
      .attr('d', lineGenerator);

    // Animate path drawing
    const totalLength = path.node()?.getTotalLength() || 0;
    path
      .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
      .attr('stroke-dashoffset', totalLength)
      .transition()
      .duration(1200)
      .ease(d3.easeCubicOut)
      .attr('stroke-dashoffset', 0);

    // End point highlight dot
    const lastX = xScale(data.length - 1);
    const lastY = yScale(data[data.length - 1]);

    g.append('circle')
      .attr('cx', lastX)
      .attr('cy', lastY)
      .attr('r', 4.5)
      .attr('fill', strokeColor)
      .attr('stroke', '#0c121e')
      .attr('stroke-width', 2)
      .attr('class', 'animate-pulse');

    // Invisible interactive rect for mouse move
    const dayLabels = ['7d ago', '6d ago', '5d ago', '4d ago', '3d ago', '2d ago', 'Now'];

    svg
      .append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', 'transparent')
      .on('mousemove', (event) => {
        const [mx] = d3.pointer(event);
        const adjX = Math.max(0, Math.min(innerWidth, mx - margin.left));
        const index = Math.round(xScale.invert(adjX));
        if (index >= 0 && index < data.length) {
          const val = data[index];
          const px = xScale(index) + margin.left;
          const py = yScale(val) + margin.top;
          setHoveredPoint({ x: px, y: py, val, day: dayLabels[index] || `Day ${index + 1}` });
        }
      })
      .on('mouseleave', () => {
        setHoveredPoint(null);
      });

  }, [data, width, height, isPositive, sectorName]);

  return (
    <div className="relative w-full overflow-hidden flex flex-col justify-end">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible cursor-crosshair"
      />
      {hoveredPoint && (
        <div
          className="absolute pointer-events-none transform -translate-x-1/2 -translate-y-full bg-slate-900/95 border border-primary/40 px-2 py-1 rounded-lg text-[9px] font-mono shadow-xl z-20 whitespace-nowrap text-white"
          style={{ left: hoveredPoint.x, top: hoveredPoint.y - 6 }}
        >
          <span className="text-slate-400 mr-1">{hoveredPoint.day}:</span>
          <strong className="text-emerald-400 font-bold">{hoveredPoint.val.toFixed(1)} pts</strong>
        </div>
      )}
    </div>
  );
};

interface ProfitableSectorsSectionProps {
  onOpenTradeCoin?: (symbol: string) => void;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
}

export const ProfitableSectorsSection: React.FC<ProfitableSectorsSectionProps> = ({
  onOpenTradeCoin,
  addNotification
}) => {
  const [selectedSector, setSelectedSector] = useState<ProfitableCryptoSector | null>(null);
  const [allocationAmount, setAllocationAmount] = useState<number>(2500);
  const [isAllocating, setIsAllocating] = useState(false);

  const handleAllocate = (sector: ProfitableCryptoSector) => {
    setIsAllocating(true);
    setTimeout(() => {
      setIsAllocating(false);
      setSelectedSector(null);

      if (addNotification) {
        addNotification(
          NotificationType.CRYPTO,
          `Sector Capital Allocated: ${sector.name}`,
          `Successfully allocated $${allocationAmount.toLocaleString()} USD into the ${sector.name} basket across ${sector.coins.length} constituent assets. Expected APY: ${sector.expectedApy}.`
        );
      }
    }, 1400);
  };

  return (
    <div className="space-y-8 font-sans text-white">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          High-Yield Sector Momentum
        </div>
        <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
          Our Profitable Investment Sectors
        </h3>
        <p className="text-xs sm:text-sm text-slate-400 font-light leading-relaxed">
          Proprietary quantitative sector baskets benchmarking high-performing crypto categories with real-time D3-driven momentum trendlines, algorithmic rebalancing, and direct constituent exposure.
        </p>
      </div>

      {/* 6 High-Performing Sectors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {PROFITABLE_CRYPTO_SECTORS.map(sector => {
          const isPositive = sector.avgChange24h >= 0;

          return (
            <div
              key={sector.id}
              className="rounded-3xl border border-white/10 bg-slate-950/80 hover:border-primary/40 hover:shadow-[0_15px_40px_-10px_rgba(14,197,242,0.15)] transition-all duration-300 flex flex-col justify-between overflow-hidden group relative"
            >
              {/* Top Accent Strip */}
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center text-2xl shadow-inner group-hover:scale-110 transition-transform">
                      {sector.icon}
                    </div>
                    <div>
                      <span className="text-[10px] font-mono text-primary font-bold uppercase tracking-wider block">
                        {sector.category}
                      </span>
                      <h4 className="text-base font-black text-white uppercase tracking-tight">
                        {sector.name}
                      </h4>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider bg-slate-900 border border-white/10 text-amber-300 whitespace-nowrap">
                    {sector.badge}
                  </span>
                </div>

                <p className="text-xs text-slate-300 font-light leading-relaxed line-clamp-2">
                  {sector.description}
                </p>

                {/* D3-Driven Sparkline Card */}
                <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-400 flex items-center gap-1">
                      <BarChart3 className="w-3 h-3 text-primary" />
                      7-Day Index Trend
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">7D:</span>
                      <strong className={`font-bold ${sector.change7d >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        +{sector.change7d}%
                      </strong>
                    </div>
                  </div>

                  {/* D3 Sparkline SVG */}
                  <D3Sparkline
                    data={sector.historicalTrend}
                    isPositive={isPositive}
                    sectorName={sector.name}
                    width={260}
                    height={75}
                  />

                  <div className="flex justify-between text-[8px] font-mono text-slate-500 pt-1 border-t border-white/5">
                    <span>7 Days Ago (Base 100)</span>
                    <span className="text-slate-300">Peak Performance</span>
                    <span className="text-emerald-400 font-bold">Latest Index</span>
                  </div>
                </div>

                {/* Key Metrics Strip */}
                <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-900/60 border border-white/5 text-center font-mono">
                  <div>
                    <span className="text-[8px] text-slate-500 uppercase block">24h Alpha</span>
                    <span className="text-xs font-black text-emerald-400">+{sector.avgChange24h}%</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 uppercase block">Target APY</span>
                    <span className="text-xs font-black text-primary">{sector.expectedApy.split(' ')[0]}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-500 uppercase block">Sector Cap</span>
                    <span className="text-xs font-bold text-white">{sector.marketCap}</span>
                  </div>
                </div>

                {/* Constituent Coins Preview */}
                <div className="space-y-1.5 pt-2 border-t border-white/5">
                  <span className="text-[9px] font-mono uppercase text-slate-400 font-bold block">
                    Basket Allocation Weights:
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {sector.coins.map(coin => (
                      <div
                        key={coin.symbol}
                        onClick={() => onOpenTradeCoin && onOpenTradeCoin(coin.symbol)}
                        className="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-white/5 hover:border-primary/40 hover:bg-slate-900 transition-all cursor-pointer group/coin"
                        title={`Click to trade ${coin.symbol}`}
                      >
                        <div className="flex items-center gap-1.5">
                          <RealisticCryptoCoin symbol={coin.symbol} size="sm" />
                          <div>
                            <span className="text-[10px] font-black text-white group-hover/coin:text-primary transition-colors block leading-tight">
                              {coin.symbol}
                            </span>
                            <span className="text-[8px] font-mono text-slate-500">
                              {coin.weight}% weight
                            </span>
                          </div>
                        </div>
                        <span className="text-[9px] font-mono text-emerald-400 font-bold">
                          +{coin.change24h}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Action Footer */}
              <div className="p-4 bg-slate-950 border-t border-white/10 flex items-center justify-between gap-3">
                <div className="text-[10px] font-mono text-slate-400">
                  Risk Tier: <strong className="text-white">{sector.riskLevel}</strong>
                </div>

                <button
                  onClick={() => setSelectedSector(sector)}
                  className="px-4 py-2 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-slate-950 font-black text-[10px] uppercase tracking-wider rounded-xl shadow-md shadow-primary/20 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                >
                  <span>Allocate Basket</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sector Capital Allocation Modal */}
      {selectedSector && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-[#0b101b] border border-white/10 rounded-3xl w-full max-w-lg p-6 sm:p-8 space-y-6 shadow-2xl relative text-white">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{selectedSector.icon}</span>
                <div>
                  <h4 className="text-lg font-black uppercase text-white">
                    Allocate Into {selectedSector.name}
                  </h4>
                  <p className="text-xs text-primary font-mono">{selectedSector.expectedApy} Projected APY</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedSector(null)}
                className="p-2 rounded-xl bg-slate-900 text-slate-400 hover:text-white border border-white/10"
              >
                ✕
              </button>
            </div>

            {/* Constituents Breakdown */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 space-y-2.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Automatic Pro-Rata Basket Distribution:
              </span>
              <div className="space-y-2">
                {selectedSector.coins.map(coin => {
                  const coinAllocUsd = (allocationAmount * (coin.weight / 100));
                  return (
                    <div key={coin.symbol} className="flex justify-between items-center text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <RealisticCryptoCoin symbol={coin.symbol} size="sm" />
                        <span className="text-white font-bold">{coin.name} ({coin.symbol})</span>
                        <span className="text-[10px] text-slate-500">({coin.weight}%)</span>
                      </div>
                      <strong className="text-emerald-400">
                        ${coinAllocUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Amount Input */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Investment Amount (USD)
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={allocationAmount}
                  onChange={e => setAllocationAmount(Math.max(100, parseFloat(e.target.value) || 0))}
                  className="w-full bg-slate-900 border border-white/10 rounded-2xl px-5 py-3.5 text-xl font-mono font-bold text-white focus:outline-none focus:border-primary"
                  placeholder="Enter amount"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400 font-bold">
                  USD
                </span>
              </div>

              <div className="flex gap-2 pt-1">
                {[500, 1000, 2500, 5000, 10000].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAllocationAmount(val)}
                    className="flex-1 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-[10px] font-mono text-slate-300 border border-white/5"
                  >
                    ${val.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Expected Returns Card */}
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono space-y-1 text-emerald-300">
              <div className="flex justify-between">
                <span>Estimated 30-Day Yield:</span>
                <strong className="text-white">+${((allocationAmount * (selectedSector.avgChange24h / 100) * 1.5)).toFixed(2)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Rebalancing Frequency:</span>
                <strong className="text-white">Daily Algorithmic Drift Check</strong>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setSelectedSector(null)}
                className="flex-1 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs uppercase tracking-wider border border-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleAllocate(selectedSector)}
                disabled={isAllocating}
                className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {isAllocating ? (
                  <>
                    <Zap className="w-4 h-4 animate-spin" />
                    <span>Allocating Basket...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Confirm Allocation</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
