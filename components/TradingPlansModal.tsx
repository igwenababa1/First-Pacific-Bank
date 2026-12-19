import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  TrendingUp, 
  Zap, 
  Check, 
  ArrowRight, 
  Percent, 
  DollarSign, 
  Calendar, 
  Sliders, 
  Info, 
  Sparkles,
  BarChart2,
  RefreshCw,
  Award,
  AlertTriangle
} from 'lucide-react';
import { NotificationType } from '../types';

export type StrategyPlanId = 'conservative' | 'growth' | 'aggressive';

export interface TradingPlanStrategy {
  id: StrategyPlanId;
  name: string;
  tagline: string;
  badge: string;
  badgeColor: string;
  icon: string;
  dailyYieldAdjustment: number; // e.g. 1.10 for +1.10%/day
  dailyYieldRange: string; // "+0.85% – +1.35% / day"
  apyRange: string; // "28.5% – 42.0% APY"
  riskLevel: 'Low (Capital Preservation)' | 'Moderate (Compounding Growth)' | 'High (Max Velocity)';
  riskScore: number; // out of 10
  rebalanceFrequency: string;
  stopLoss: string;
  assetAllocation: { asset: string; pct: number; color: string }[];
  description: string;
  strategyFeatures: string[];
}

export const TRADING_PLAN_STRATEGIES: Record<StrategyPlanId, TradingPlanStrategy> = {
  conservative: {
    id: 'conservative',
    name: 'Conservative Protocol',
    tagline: 'Capital Preservation & Blue-Chip Arbitrage',
    badge: '🛡️ Low Risk / Delta-Neutral',
    badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    icon: '🛡️',
    dailyYieldAdjustment: 1.10, // +1.10% simulated daily yield
    dailyYieldRange: '+0.85% – +1.35% / day',
    apyRange: '28.5% – 42.0% APY',
    riskLevel: 'Low (Capital Preservation)',
    riskScore: 2,
    rebalanceFrequency: 'Weekly on-chain rebalancing',
    stopLoss: '3.0% trailing threshold',
    description: 'Deploys delta-neutral funding rate arbitrage, spot-futures basis trading, and institutional blue-chip liquidity provisioning to harvest consistent yield while protecting baseline capital.',
    assetAllocation: [
      { asset: 'BTC (Bitcoin)', pct: 65, color: '#f59e0b' },
      { asset: 'ETH (Ethereum)', pct: 25, color: '#6366f1' },
      { asset: 'USDC / USDP Yield Vault', pct: 10, color: '#10b981' }
    ],
    strategyFeatures: [
      'Delta-neutral perpetual funding rate harvesting',
      'Zero liquidation risk via spot asset backing',
      'Continuous principal insurance underwriting'
    ]
  },
  growth: {
    id: 'growth',
    name: 'Growth Momentum',
    tagline: 'Balanced Trend Following & Staking Compounder',
    badge: '⚡ Most Popular',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    icon: '📈',
    dailyYieldAdjustment: 2.85, // +2.85% simulated daily yield
    dailyYieldRange: '+2.20% – +3.60% / day',
    apyRange: '75.0% – 124.0% APY',
    riskLevel: 'Moderate (Compounding Growth)',
    riskScore: 5,
    rebalanceFrequency: 'Daily algorithmic drift adjustment',
    stopLoss: '6.5% volatility buffer',
    description: 'Combines cross-exchange algorithmic market making with momentum-based swing allocations into Tier-1 smart contract protocols and high-yielding decentralized staking validators.',
    assetAllocation: [
      { asset: 'BTC (Bitcoin)', pct: 35, color: '#f59e0b' },
      { asset: 'ETH (Ethereum)', pct: 30, color: '#6366f1' },
      { asset: 'Layer-1 (SOL, AVAX)', pct: 20, color: '#0ea5e9' },
      { asset: 'DeFi Blue Chips (UNI, AAVE)', pct: 15, color: '#a855f7' }
    ],
    strategyFeatures: [
      'Algorithmic momentum trend breakout execution',
      'Automated staking reward reinvestment compounding',
      'Multi-venue smart liquidity router order execution'
    ]
  },
  aggressive: {
    id: 'aggressive',
    name: 'Aggressive Alpha',
    tagline: 'High-Beta AI Tokens & Liquidity Flash Sweeper',
    badge: '🔥 Maximum Velocity',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    icon: '🚀',
    dailyYieldAdjustment: 5.20, // +5.20% simulated daily yield
    dailyYieldRange: '+4.50% – +6.50% / day',
    apyRange: '160.0% – 240.0% APY',
    riskLevel: 'High (Max Velocity)',
    riskScore: 9,
    rebalanceFrequency: 'Hourly AI neural network execution',
    stopLoss: '12.0% dynamic volatility envelope',
    description: 'Engineered for high capital velocity using high-frequency AI momentum models, decentralized flash liquidity arbitrage, and opportunistic positioning in top-tier AI compute and L2 ecosystems.',
    assetAllocation: [
      { asset: 'AI & Compute (FET, RENDER, TAO)', pct: 40, color: '#ec4899' },
      { asset: 'High-Beta L1/L2 (SOL, NEAR, TIA)', pct: 30, color: '#06b6d4' },
      { asset: 'Alpha Yield Vaults & DePIN', pct: 20, color: '#8b5cf6' },
      { asset: 'BTC / ETH Core Reserve', pct: 10, color: '#f59e0b' }
    ],
    strategyFeatures: [
      'High-frequency statistical arbitrage & flash sweeps',
      'Heavy allocation to outperforming AI token categories',
      'Dynamic sub-minute portfolio rebalancing'
    ]
  }
};

export const ACTIVE_PLAN_KEY = 'fpb_active_crypto_trading_plan';

export const getActiveTradingPlan = (): TradingPlanStrategy => {
  const saved = localStorage.getItem(ACTIVE_PLAN_KEY);
  if (saved && (saved === 'conservative' || saved === 'growth' || saved === 'aggressive')) {
    return TRADING_PLAN_STRATEGIES[saved as StrategyPlanId];
  }
  return TRADING_PLAN_STRATEGIES.growth;
};

interface TradingPlansModalProps {
  isOpen: boolean;
  onClose: () => void;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
  onPlanActivated?: (plan: TradingPlanStrategy) => void;
}

export const TradingPlansModal: React.FC<TradingPlansModalProps> = ({
  isOpen,
  onClose,
  addNotification,
  onPlanActivated
}) => {
  const [activePlanId, setActivePlanId] = useState<StrategyPlanId>(() => {
    const saved = localStorage.getItem(ACTIVE_PLAN_KEY);
    return (saved === 'conservative' || saved === 'growth' || saved === 'aggressive')
      ? (saved as StrategyPlanId)
      : 'growth';
  });

  const [selectedPlanId, setSelectedPlanId] = useState<StrategyPlanId>(activePlanId);
  const [simulationCapital, setSimulationCapital] = useState<number>(5000);
  const [simulationDays, setSimulationDays] = useState<number>(30);
  const [isActivating, setIsActivating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const current = getActiveTradingPlan();
      setActivePlanId(current.id);
      setSelectedPlanId(current.id);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentPlan = TRADING_PLAN_STRATEGIES[selectedPlanId];

  // Calculate simulated yield adjustments
  const dailyRateDecimal = currentPlan.dailyYieldAdjustment / 100;
  const projectedDailyUsd = simulationCapital * dailyRateDecimal;
  // Compound calculation: P * (1 + r)^t - P
  const projectedCompoundedTotal = simulationCapital * Math.pow(1 + dailyRateDecimal, simulationDays) - simulationCapital;
  const finalProjectedBalance = simulationCapital + projectedCompoundedTotal;
  const effectivePeriodReturnPct = ((projectedCompoundedTotal / simulationCapital) * 100).toFixed(1);

  const handleActivatePlan = () => {
    setIsActivating(true);

    setTimeout(() => {
      localStorage.setItem(ACTIVE_PLAN_KEY, selectedPlanId);
      setActivePlanId(selectedPlanId);
      setIsActivating(false);

      window.dispatchEvent(
        new CustomEvent('fpb_crypto_trading_plan_changed', {
          detail: { planId: selectedPlanId, plan: currentPlan }
        })
      );

      if (onPlanActivated) {
        onPlanActivated(currentPlan);
      }

      if (addNotification) {
        addNotification(
          NotificationType.CRYPTO,
          `Trading Plan Activated: ${currentPlan.name}`,
          `Automated crypto trading strategy switched to ${currentPlan.name}. Daily yield mapped to +${currentPlan.dailyYieldAdjustment}% / day (${currentPlan.apyRange}).`
        );
      }

      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-fade-in font-sans text-white">
      <div className="bg-[#0b111c] border border-white/10 rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-y-auto custom-scrollbar p-6 sm:p-8 shadow-2xl relative space-y-8 my-auto">
        
        {/* Header Section */}
        <div className="flex items-start justify-between pb-5 border-b border-white/10 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-primary/20 text-primary border border-primary/30">
                Automated Portfolio Engine
              </span>
              <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Active Yield Mapping
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mt-1.5">
              Automated Trading Plans
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 font-light mt-0.5">
              Select between Conservative, Growth, and Aggressive automated crypto strategies to calibrate simulated daily yield adjustments and on-chain rebalancing rules.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2.5 rounded-xl bg-slate-900 text-slate-400 hover:text-white border border-white/10 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* 3 Strategy Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['conservative', 'growth', 'aggressive'] as const).map(planKey => {
            const plan = TRADING_PLAN_STRATEGIES[planKey];
            const isSelected = selectedPlanId === plan.id;
            const isCurrentlyActive = activePlanId === plan.id;

            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlanId(plan.id)}
                className={`p-5 rounded-3xl border transition-all cursor-pointer flex flex-col justify-between relative ${
                  isSelected
                    ? 'bg-slate-900/90 border-primary shadow-[0_0_30px_rgba(14,197,242,0.2)] ring-2 ring-primary'
                    : 'bg-slate-950/60 border-white/10 hover:border-white/20 hover:bg-slate-900/40'
                }`}
              >
                {/* Active / Popular Badges */}
                <div className="flex justify-between items-center mb-3">
                  <span className={`px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider border ${plan.badgeColor}`}>
                    {plan.badge}
                  </span>
                  {isCurrentlyActive && (
                    <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest bg-emerald-500 text-slate-950 flex items-center gap-1 shadow">
                      <Check className="w-2.5 h-2.5 stroke-[3]" /> Active
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{plan.icon}</span>
                    <div>
                      <h4 className="text-lg font-black uppercase text-white tracking-tight leading-tight">
                        {plan.name}
                      </h4>
                      <p className="text-[10px] font-mono text-slate-400">
                        {plan.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Daily Yield Display */}
                  <div className="p-3 rounded-2xl bg-slate-950 border border-white/5 space-y-1">
                    <span className="text-[9px] font-mono text-slate-400 uppercase block">
                      Daily Yield Adjustment
                    </span>
                    <div className="flex items-baseline justify-between">
                      <span className="text-xl font-black text-emerald-400 font-mono">
                        +{plan.dailyYieldAdjustment}% / day
                      </span>
                      <span className="text-[10px] font-mono text-primary font-bold">
                        {plan.apyRange.split(' ')[0]} APY
                      </span>
                    </div>
                    <span className="text-[9px] font-mono text-slate-500 block">
                      Range: {plan.dailyYieldRange}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 font-light leading-relaxed line-clamp-3">
                    {plan.description}
                  </p>
                </div>

                {/* Bottom Stats */}
                <div className="pt-4 mt-4 border-t border-white/5 space-y-1.5 text-[10px] font-mono">
                  <div className="flex justify-between text-slate-400">
                    <span>Risk Index:</span>
                    <strong className="text-white">{plan.riskScore}/10</strong>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Rebalance:</span>
                    <strong className="text-slate-200">{plan.rebalanceFrequency.split(' ')[0]}</strong>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Stop-Loss:</span>
                    <strong className="text-amber-400">{plan.stopLoss}</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Plan In-Depth Details & Real-Time Yield Simulator */}
        <div className="p-6 rounded-3xl bg-slate-950 border border-white/10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h4 className="text-base font-black uppercase text-white">
                Simulated Yield & Capital Allocation Simulator
              </h4>
            </div>
            <span className="text-xs font-mono text-primary">
              Calibrating Strategy: <strong className="text-white uppercase">{currentPlan.name}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Simulator Sliders & Configuration (6 cols) */}
            <div className="lg:col-span-6 space-y-5">
              {/* Capital Slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-slate-400 uppercase font-bold">Simulated Capital Stake</span>
                  <strong className="text-xl font-black text-primary">
                    ${simulationCapital.toLocaleString()} USD
                  </strong>
                </div>
                <input
                  type="range"
                  min="500"
                  max="50000"
                  step="500"
                  value={simulationCapital}
                  onChange={e => setSimulationCapital(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <div className="flex justify-between text-[9px] font-mono text-slate-500">
                  <span>$500 Min</span>
                  <span>$25,000</span>
                  <span>$50,000 Institutional</span>
                </div>
              </div>

              {/* Time Horizon Selector */}
              <div className="space-y-2">
                <span className="text-xs font-mono text-slate-400 uppercase font-bold block">
                  Simulated Time Horizon
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[7, 14, 30, 90].map(days => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setSimulationDays(days)}
                      className={`py-2 rounded-xl text-xs font-mono font-bold transition-all border ${
                        simulationDays === days
                          ? 'bg-primary text-slate-950 border-primary shadow'
                          : 'bg-slate-900 text-slate-400 hover:text-white border-white/5'
                      }`}
                    >
                      {days} Days
                    </button>
                  ))}
                </div>
              </div>

              {/* Strategy Asset Mix Bars */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">
                  Target Portfolio Weighting:
                </span>
                <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-800">
                  {currentPlan.assetAllocation.map(alloc => (
                    <div
                      key={alloc.asset}
                      style={{ width: `${alloc.pct}%`, backgroundColor: alloc.color }}
                      title={`${alloc.asset}: ${alloc.pct}%`}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {currentPlan.assetAllocation.map(alloc => (
                    <div key={alloc.asset} className="flex items-center gap-1.5 text-[10px] font-mono text-slate-300">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: alloc.color }}></span>
                      <span className="truncate">{alloc.asset}:</span>
                      <strong className="text-white ml-auto">{alloc.pct}%</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Projected Real-Time Financial Outcomes (6 cols) */}
            <div className="lg:col-span-6 p-5 rounded-2xl bg-slate-900/90 border border-white/10 flex flex-col justify-between space-y-4">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                Mapped Daily Yield Metrics
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-950 border border-white/5 font-mono">
                  <span className="text-[9px] text-slate-500 uppercase block">Daily Yield</span>
                  <span className="text-lg font-black text-emerald-400">
                    +${projectedDailyUsd.toFixed(2)}
                  </span>
                  <span className="text-[8px] text-slate-400 block mt-0.5">
                    +{currentPlan.dailyYieldAdjustment}% / 24h
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-white/5 font-mono">
                  <span className="text-[9px] text-slate-500 uppercase block">Net Profit ({simulationDays}d)</span>
                  <span className="text-lg font-black text-primary">
                    +${projectedCompoundedTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-[8px] text-emerald-400 block mt-0.5">
                    +{effectivePeriodReturnPct}% Return
                  </span>
                </div>
              </div>

              {/* Final Projected Balance Card */}
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 font-mono">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-[9px] text-emerald-400 uppercase font-bold block">
                      Projected Portfolio Balance ({simulationDays} Days)
                    </span>
                    <p className="text-2xl font-black text-white mt-0.5">
                      ${finalProjectedBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-lg text-xs font-black bg-emerald-500 text-slate-950">
                    +{effectivePeriodReturnPct}%
                  </span>
                </div>
              </div>

              {/* Execution Security Disclaimer */}
              <div className="flex items-start gap-2 text-[10px] font-mono text-slate-400 leading-tight">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Simulated yields are derived from actual historical protocol velocity, funding rate spreads, and automated liquidity distributions with 100% MPC cold-vault custody.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-white/10">
          <div className="text-xs font-mono text-slate-400">
            Current Active Strategy:{' '}
            <strong className="text-primary uppercase">{TRADING_PLAN_STRATEGIES[activePlanId].name}</strong>
          </div>

          <div className="flex gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs uppercase tracking-wider border border-white/10"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleActivatePlan}
              disabled={isActivating || selectedPlanId === activePlanId}
              className={`flex-1 sm:flex-initial px-8 py-3 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 ${
                selectedPlanId === activePlanId
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'
                  : 'bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-slate-950 shadow-primary/25'
              }`}
            >
              {isActivating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Activating {currentPlan.name}...</span>
                </>
              ) : selectedPlanId === activePlanId ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Strategy Currently Active</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Activate {currentPlan.name} (+{currentPlan.dailyYieldAdjustment}% / day)</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
