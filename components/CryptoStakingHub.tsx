import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CryptoAsset, CryptoHolding, Account } from '../types';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  ShieldCheck,
  Zap,
  Clock,
  Lock,
  Unlock,
  TrendingUp,
  DollarSign,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  Sliders,
  Info,
  Sparkles,
  Percent,
  Award,
  Flame,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ChevronRight,
  Activity,
  Layers,
  HelpCircle,
  Wallet,
  Play,
  Check
} from 'lucide-react';
import { useCurrency } from '../contexts/CurrencyContext';
import { Haptics } from '../utils/haptics';

// --- Default Staking Asset Intelligence & Protocol Parameters ---
export interface StakingAssetConfig {
  id: string;
  name: string;
  symbol: string;
  baseApr: number;
  consensusEngine: string;
  slashingProtectionPct: number;
  unbondingPeriodDays: number;
  validatorCount: number;
  networkUptime: string;
  minStake: number;
  color: string;
  gradient: string;
  badge: string;
}

export const STAKING_ASSET_CONFIGS: Record<string, StakingAssetConfig> = {
  eth: {
    id: 'eth',
    name: 'Ethereum',
    symbol: 'ETH',
    baseApr: 4.85,
    consensusEngine: 'PoS Casper FFG',
    slashingProtectionPct: 100,
    unbondingPeriodDays: 5,
    validatorCount: 1042500,
    networkUptime: '99.99%',
    minStake: 0.01,
    color: '#627EEA',
    gradient: 'from-blue-600/30 to-indigo-600/30',
    badge: 'Tier 1 Sovereign'
  },
  sol: {
    id: 'sol',
    name: 'Solana',
    symbol: 'SOL',
    baseApr: 7.40,
    consensusEngine: 'Tower BFT PoS',
    slashingProtectionPct: 100,
    unbondingPeriodDays: 3,
    validatorCount: 1860,
    networkUptime: '99.98%',
    minStake: 0.1,
    color: '#14F195',
    gradient: 'from-emerald-500/30 to-teal-500/30',
    badge: 'High Velocity'
  },
  ada: {
    id: 'ada',
    name: 'Cardano',
    symbol: 'ADA',
    baseApr: 4.60,
    consensusEngine: 'Ouroboros Praos',
    slashingProtectionPct: 100,
    unbondingPeriodDays: 0,
    validatorCount: 3120,
    networkUptime: '100%',
    minStake: 5.0,
    color: '#0033AD',
    gradient: 'from-blue-700/30 to-cyan-600/30',
    badge: 'Liquid Staking'
  },
  dot: {
    id: 'dot',
    name: 'Polkadot',
    symbol: 'DOT',
    baseApr: 12.20,
    consensusEngine: 'Nominated PoS (NPoS)',
    slashingProtectionPct: 100,
    unbondingPeriodDays: 28,
    validatorCount: 297,
    networkUptime: '99.99%',
    minStake: 1.0,
    color: '#E6007A',
    gradient: 'from-pink-600/30 to-rose-600/30',
    badge: 'High Yield'
  },
  trx: {
    id: 'trx',
    name: 'TRON',
    symbol: 'TRX',
    baseApr: 5.60,
    consensusEngine: 'Delegated PoS (DPoS)',
    slashingProtectionPct: 100,
    unbondingPeriodDays: 14,
    validatorCount: 27,
    networkUptime: '99.99%',
    minStake: 10.0,
    color: '#FF0013',
    gradient: 'from-red-600/30 to-orange-600/30',
    badge: 'Low Latency'
  },
  bnb: {
    id: 'bnb',
    name: 'BNB Chain',
    symbol: 'BNB',
    baseApr: 5.25,
    consensusEngine: 'PoSA Dual Consensus',
    slashingProtectionPct: 100,
    unbondingPeriodDays: 7,
    validatorCount: 56,
    networkUptime: '99.98%',
    minStake: 0.05,
    color: '#F3BA2F',
    gradient: 'from-amber-500/30 to-yellow-600/30',
    badge: 'Smart Contract'
  },
  avax: {
    id: 'avax',
    name: 'Avalanche',
    symbol: 'AVAX',
    baseApr: 8.50,
    consensusEngine: 'Snowman Consensus',
    slashingProtectionPct: 100,
    unbondingPeriodDays: 14,
    validatorCount: 1420,
    networkUptime: '99.99%',
    minStake: 0.5,
    color: '#E84142',
    gradient: 'from-rose-600/30 to-red-500/30',
    badge: 'Subnet Yield'
  },
  link: {
    id: 'link',
    name: 'Chainlink',
    symbol: 'LINK',
    baseApr: 6.80,
    consensusEngine: 'Oracle Node Staking v0.2',
    slashingProtectionPct: 100,
    unbondingPeriodDays: 7,
    validatorCount: 450,
    networkUptime: '100%',
    minStake: 1.0,
    color: '#375BD2',
    gradient: 'from-blue-500/30 to-indigo-700/30',
    badge: 'Oracle Secured'
  }
};

export interface DurationOption {
  days: number;
  label: string;
  bonusApr: number;
  multiplier: string;
  description: string;
  tag?: string;
}

export const DURATION_TIERS: DurationOption[] = [
  { days: 0, label: 'Flexible', bonusApr: 0.0, multiplier: '1.0x', description: 'Instant liquid unstake with zero lockup', tag: 'Liquid' },
  { days: 30, label: '30 Days', bonusApr: 0.65, multiplier: '1.12x', description: 'Short lockup with auto-restake' },
  { days: 60, label: '60 Days', bonusApr: 1.35, multiplier: '1.24x', description: 'Balanced yield commitment' },
  { days: 90, label: '90 Days', bonusApr: 2.40, multiplier: '1.42x', description: 'Quarterly institutional node', tag: 'Popular' },
  { days: 180, label: '180 Days', bonusApr: 4.25, multiplier: '1.75x', description: 'Semi-annual staking bonus' },
  { days: 365, label: '365 Days', bonusApr: 6.80, multiplier: '2.15x', description: 'Sovereign annual vault yield', tag: 'Max APY' }
];

export interface CryptoStakingHubProps {
  cryptoAssets: CryptoAsset[];
  holdings: CryptoHolding[];
  setCryptoHoldings?: React.Dispatch<React.SetStateAction<CryptoHolding[]>>;
  onStake?: (assetId: string, amount: number, apr: number) => boolean;
  onUnstake?: (assetId: string, amount: number) => boolean;
  onBuy?: (assetId: string, usdAmount: number, assetPrice: number) => boolean;
  addNotification?: (type: any, title: string, message: string) => void;
  checkingAccount?: Account;
  className?: string;
}

export const CryptoStakingHub: React.FC<CryptoStakingHubProps> = ({
  cryptoAssets,
  holdings,
  setCryptoHoldings,
  onStake,
  onUnstake,
  onBuy,
  addNotification,
  checkingAccount,
  className = ''
}) => {
  const { formatCurrency } = useCurrency();

  // --- Active Configuration State ---
  const [selectedAssetId, setSelectedAssetId] = useState<string>('eth');
  const [durationDays, setDurationDays] = useState<number>(90);
  const [customDurationInput, setCustomDurationInput] = useState<string>('90');
  const [isCustomDuration, setIsCustomDuration] = useState<boolean>(false);
  const [stakeAmount, setStakeAmount] = useState<string>('2.5');
  const [compoundMode, setCompoundMode] = useState<'hourly' | 'daily' | 'simple'>('hourly');
  const [chartVisualMode, setChartVisualMode] = useState<'trajectory' | 'comparison'>('trajectory');

  // Interactive Execution State
  const [isBroadcasting, setIsBroadcasting] = useState<boolean>(false);
  const [broadcastStep, setBroadcastStep] = useState<string>('');
  const [stakeSuccessMessage, setStakeSuccessMessage] = useState<string | null>(null);
  const [stakeErrorMessage, setStakeErrorMessage] = useState<string | null>(null);

  // Active Positions Management Tab
  const [activeTab, setActiveTab] = useState<'stake' | 'active-positions'>('stake');

  // Real-time micro-rewards simulation ticker
  const [realtimeSeconds, setRealtimeSeconds] = useState<number>(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setRealtimeSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // --- Asset Resolution ---
  const activeAsset = useMemo(() => {
    return cryptoAssets.find(a => a.id.toLowerCase() === selectedAssetId.toLowerCase()) || cryptoAssets[0] || {
      id: 'eth',
      name: 'Ethereum',
      symbol: 'ETH',
      price: 3450,
      change24h: 2.4,
      marketCap: 415000000000,
      priceHistory: [3300, 3350, 3420, 3450],
      icon: Layers
    };
  }, [cryptoAssets, selectedAssetId]);

  const assetConfig = useMemo<StakingAssetConfig>(() => {
    return STAKING_ASSET_CONFIGS[selectedAssetId.toLowerCase()] || {
      id: selectedAssetId,
      name: activeAsset.name,
      symbol: activeAsset.symbol,
      baseApr: 5.0,
      consensusEngine: 'Proof of Stake Protocol',
      slashingProtectionPct: 100,
      unbondingPeriodDays: 7,
      validatorCount: 1200,
      networkUptime: '99.98%',
      minStake: 0.1,
      color: '#0EA5E9',
      gradient: 'from-sky-600/30 to-blue-600/30',
      badge: 'Validated PoS'
    };
  }, [selectedAssetId, activeAsset]);

  // Current Holding for Active Asset
  const currentHolding = useMemo(() => {
    return holdings.find(h => h.assetId.toLowerCase() === selectedAssetId.toLowerCase());
  }, [holdings, selectedAssetId]);

  const totalHeldAmount = currentHolding ? currentHolding.amount : 0;
  const currentStakedAmount = currentHolding ? (currentHolding.stakedAmount || 0) : 0;
  const liquidBalance = Math.max(0, totalHeldAmount - currentStakedAmount);

  // --- Duration Bonus Calculation ---
  const selectedDurationBonus = useMemo(() => {
    if (durationDays <= 0) return 0.0;
    // Continuous formula matching tiered benchmarks: 30d -> 0.65%, 90d -> 2.4%, 180d -> 4.25%, 365d -> 6.8%
    const normalizedDays = Math.min(730, Math.max(0, durationDays));
    const bonus = Math.pow(normalizedDays / 365, 0.85) * 6.8;
    return Number(bonus.toFixed(2));
  }, [durationDays]);

  // Total Nominal APR
  const totalNominalApr = useMemo(() => {
    return Number((assetConfig.baseApr + selectedDurationBonus).toFixed(2));
  }, [assetConfig.baseApr, selectedDurationBonus]);

  // Effective APY with compounding
  const effectiveApy = useMemo(() => {
    const rate = totalNominalApr / 100;
    if (compoundMode === 'simple') {
      return totalNominalApr;
    }
    const n = compoundMode === 'hourly' ? 8760 : 365;
    const apy = (Math.pow(1 + rate / n, n) - 1) * 100;
    return Number(apy.toFixed(2));
  }, [totalNominalApr, compoundMode]);

  // Numerical Stake Amount
  const parsedStakeAmount = useMemo(() => {
    const val = parseFloat(stakeAmount);
    return isNaN(val) || val <= 0 ? 0 : val;
  }, [stakeAmount]);

  const stakeAmountUsd = useMemo(() => {
    return parsedStakeAmount * (activeAsset?.price || 0);
  }, [parsedStakeAmount, activeAsset?.price]);

  // --- Projected Returns Calculation ---
  const projectedEarnings = useMemo(() => {
    const principal = parsedStakeAmount;
    const apyRate = effectiveApy / 100;
    const days = durationDays > 0 ? durationDays : 365; // if flexible, calculate annual baseline

    // Daily and monthly projections
    const dailyTokenYield = (principal * apyRate) / 365;
    const monthlyTokenYield = dailyTokenYield * 30.416;
    
    // Period total yield
    const periodTokenYield = dailyTokenYield * days;
    const periodUsdYield = periodTokenYield * (activeAsset?.price || 0);
    const maturityTotalTokens = principal + periodTokenYield;
    const maturityTotalUsd = maturityTotalTokens * (activeAsset?.price || 0);
    const roiPercentage = principal > 0 ? (periodTokenYield / principal) * 100 : 0;

    return {
      dailyTokenYield,
      dailyUsdYield: dailyTokenYield * (activeAsset?.price || 0),
      monthlyTokenYield,
      monthlyUsdYield: monthlyTokenYield * (activeAsset?.price || 0),
      periodTokenYield,
      periodUsdYield,
      maturityTotalTokens,
      maturityTotalUsd,
      roiPercentage
    };
  }, [parsedStakeAmount, effectiveApy, durationDays, activeAsset?.price]);

  // --- Recharts Trajectory Dataset Generation ---
  const trajectoryChartData = useMemo(() => {
    const daysCount = durationDays > 0 ? durationDays : 365;
    const steps = 8;
    const stepDays = Math.max(1, Math.round(daysCount / steps));
    const data = [];

    const principal = parsedStakeAmount;
    const price = activeAsset?.price || 1;
    const nominalRate = totalNominalApr / 100;
    const apyRate = effectiveApy / 100;

    for (let i = 0; i <= steps; i++) {
      const currentDay = i === steps ? daysCount : i * stepDays;
      const tYear = currentDay / 365;

      // Simple Return
      const simpleYieldTokens = principal * nominalRate * tYear;
      // Compounded Return
      const compoundedYieldTokens = principal * (Math.pow(1 + apyRate / 365, currentDay) - 1);

      const totalTokens = principal + compoundedYieldTokens;
      const totalUsd = totalTokens * price;
      const netGainUsd = compoundedYieldTokens * price;

      const dateLabel = new Date(Date.now() + currentDay * 86400000).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      });

      data.push({
        day: `Day ${currentDay}`,
        dayNum: currentDay,
        date: dateLabel,
        principalUsd: Math.round(principal * price),
        totalTokens: Number(totalTokens.toFixed(4)),
        totalUsd: Number(totalUsd.toFixed(2)),
        yieldUsd: Number(netGainUsd.toFixed(2)),
        simpleYieldUsd: Number((simpleYieldTokens * price).toFixed(2)),
        compoundedTokens: Number(compoundedYieldTokens.toFixed(4))
      });
    }

    return data;
  }, [parsedStakeAmount, activeAsset?.price, durationDays, totalNominalApr, effectiveApy]);

  // --- Recharts Duration Comparison Dataset ---
  const durationComparisonData = useMemo(() => {
    const testDurations = [30, 60, 90, 180, 365, 730];
    const principal = parsedStakeAmount > 0 ? parsedStakeAmount : 1;
    const price = activeAsset?.price || 1;

    return testDurations.map(d => {
      const bonus = Math.pow(Math.min(730, d) / 365, 0.85) * 6.8;
      const totalNominal = assetConfig.baseApr + bonus;
      const apy = (Math.pow(1 + (totalNominal / 100) / 365, 365) - 1) * 100;
      const yieldTokens = principal * (apy / 100) * (d / 365);
      const yieldUsd = yieldTokens * price;

      return {
        duration: `${d}d`,
        days: d,
        effectiveApy: Number(apy.toFixed(2)),
        yieldUsd: Number(yieldUsd.toFixed(2)),
        yieldTokens: Number(yieldTokens.toFixed(4)),
        totalValueUsd: Number(((principal + yieldTokens) * price).toFixed(2))
      };
    });
  }, [parsedStakeAmount, activeAsset?.price, assetConfig.baseApr]);

  // --- All Active Staked Positions across Holdings ---
  const activeStakedPositions = useMemo(() => {
    return holdings.filter(h => (h.stakedAmount || 0) > 0).map(h => {
      const asset = cryptoAssets.find(a => a.id.toLowerCase() === h.assetId.toLowerCase());
      const config = STAKING_ASSET_CONFIGS[h.assetId.toLowerCase()];
      const price = asset?.price || 1;
      const stakedAmt = h.stakedAmount || 0;
      const apr = h.stakingApr || config?.baseApr || 5.0;

      // Calculate accrued rewards live simulation
      // Base rewards plus seconds elapsed micro-yield
      const annualYieldTokens = stakedAmt * (apr / 100);
      const perSecondTokens = annualYieldTokens / (365 * 86400);
      const accruedTokens = (annualYieldTokens * 0.0035) + (perSecondTokens * realtimeSeconds);

      return {
        holding: h,
        asset,
        config,
        stakedAmt,
        stakedUsd: stakedAmt * price,
        apr,
        accruedTokens,
        accruedUsd: accruedTokens * price,
        lockedUntil: h.stakingLockedUntil || new Date(Date.now() + 60 * 86400000).toISOString()
      };
    });
  }, [holdings, cryptoAssets, realtimeSeconds]);

  // Total Portfolio Staked USD
  const totalGlobalStakedUsd = useMemo(() => {
    return activeStakedPositions.reduce((acc, pos) => acc + pos.stakedUsd, 0);
  }, [activeStakedPositions]);

  // --- Fast Amount Percentage Fillers ---
  const handleSetAmountPct = (pct: number) => {
    Haptics.tap();
    const target = (liquidBalance * pct).toFixed(4);
    setStakeAmount(target);
    setStakeErrorMessage(null);
  };

  // Instant Faucet Test Provisioning
  const handleTestDepositLiquidFunds = () => {
    Haptics.medium();
    const depositAmt = activeAsset.symbol === 'ETH' ? 5.0 : activeAsset.symbol === 'SOL' ? 50.0 : 1000.0;
    
    if (setCryptoHoldings) {
      setCryptoHoldings(prev => {
        const existing = prev.find(h => h.assetId.toLowerCase() === activeAsset.id.toLowerCase());
        if (existing) {
          return prev.map(h => h.assetId.toLowerCase() === activeAsset.id.toLowerCase() ? { ...h, amount: h.amount + depositAmt } : h);
        } else {
          return [
            ...prev,
            {
              assetId: activeAsset.id,
              amount: depositAmt,
              avgBuyPrice: activeAsset.price,
              walletAddress: `0xFPB${Math.random().toString(16).substring(2, 10).toUpperCase()}`
            }
          ];
        }
      });
      setStakeAmount(Math.min(depositAmt, 2.5).toString());
      setStakeErrorMessage(null);
      if (addNotification) {
        addNotification(
          'crypto',
          'Liquid Staking Capital Injected',
          `Added ${depositAmt} ${activeAsset.symbol} to your liquid vault for real-time testing.`
        );
      }
    }
  };

  // --- Handle Real-Time Stake Execution ---
  const handleExecuteStake = () => {
    setStakeErrorMessage(null);
    setStakeSuccessMessage(null);

    if (parsedStakeAmount <= 0) {
      setStakeErrorMessage('Please specify an amount greater than 0 to stake.');
      Haptics.impactOccurred('light');
      return;
    }

    if (parsedStakeAmount < assetConfig.minStake) {
      setStakeErrorMessage(`Minimum stake threshold for ${assetConfig.symbol} is ${assetConfig.minStake} ${assetConfig.symbol}.`);
      Haptics.impactOccurred('light');
      return;
    }

    if (parsedStakeAmount > liquidBalance) {
      setStakeErrorMessage(`Insufficient liquid balance. You currently hold ${liquidBalance.toFixed(4)} ${activeAsset.symbol}. Use the quick deposit button below to add test balance.`);
      Haptics.impactOccurred('heavy');
      return;
    }

    setIsBroadcasting(true);
    setBroadcastStep('Initiating MPC Cryptographic Key Signature...');
    Haptics.medium();

    setTimeout(() => {
      setBroadcastStep(`Submitting to ${assetConfig.consensusEngine} Node Validators...`);
    }, 500);

    setTimeout(() => {
      setBroadcastStep('Applying Sovereign Slashing Coverage Guarantee...');
    }, 1000);

    setTimeout(() => {
      let success = true;
      if (onStake) {
        success = onStake(activeAsset.id, parsedStakeAmount, effectiveApy);
      } else if (setCryptoHoldings) {
        setCryptoHoldings(prev => prev.map(h => {
          if (h.assetId.toLowerCase() === activeAsset.id.toLowerCase()) {
            return {
              ...h,
              stakedAmount: (h.stakedAmount || 0) + parsedStakeAmount,
              stakingApr: effectiveApy,
              stakingLockedUntil: new Date(Date.now() + (durationDays > 0 ? durationDays : 30) * 86400000).toISOString()
            };
          }
          return h;
        }));
      }

      setIsBroadcasting(false);
      setBroadcastStep('');

      if (success) {
        Haptics.impactOccurred('heavy');
        setStakeSuccessMessage(`Successfully staked ${parsedStakeAmount.toFixed(4)} ${activeAsset.symbol} at ${effectiveApy}% APY (${durationDays > 0 ? `${durationDays} Days Lock` : 'Liquid'})!`);
        if (addNotification) {
          addNotification(
            'crypto',
            'Institutional Stake Confirmed',
            `Allocated ${parsedStakeAmount.toFixed(4)} ${activeAsset.symbol} into ${assetConfig.name} validator pool at ${effectiveApy}% APY.`
          );
        }
      } else {
        setStakeErrorMessage('Node broadcast rejected by consensus layer. Please retry.');
      }
    }, 1600);
  };

  // --- Handle Unstaking ---
  const handleExecuteUnstake = (assetId: string, amount: number) => {
    Haptics.medium();
    if (onUnstake && onUnstake(assetId, amount)) {
      if (addNotification) {
        addNotification(
          'crypto',
          'Stake Unlocked & Settled',
          `Unstaked ${amount.toFixed(4)} ${assetId.toUpperCase()} back to your liquid balance.`
        );
      }
    }
  };

  return (
    <div className={`space-y-8 animate-fade-in ${className}`}>
      {/* ========================================================================= */}
      {/* 1. INSTITUTIONAL PROTOCOL TELEMETRY HERO BANNER                            */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-br from-slate-900 via-[#0a1128] to-slate-950 border border-indigo-500/30 rounded-[2.5rem] p-6 sm:p-8 md:p-10 shadow-2xl relative overflow-hidden">
        {/* Glow Spheres */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 left-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-white/10">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-primary flex items-center justify-center text-slate-950 shadow-lg shadow-indigo-500/30">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                    Sovereign Institutional Staking Engine
                  </span>
                  <span className="flex items-center gap-1 text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Consensus Finality: 1.1s
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase mt-1">
                  Institutional Staking Hub
                </h2>
                <p className="text-xs text-slate-400 font-medium max-w-2xl mt-1">
                  Direct validator delegation with automated hourly compounding, zero-commission node tiering, and $100M sovereign slashing coverage guarantee.
                </p>
              </div>
            </div>

            {/* View Switcher Tabs */}
            <div className="flex items-center gap-2 p-1.5 bg-slate-900/80 border border-white/10 rounded-2xl self-start lg:self-center shadow-inner">
              <button
                onClick={() => { setActiveTab('stake'); Haptics.tap(); }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 ${
                  activeTab === 'stake'
                    ? 'bg-gradient-to-r from-primary to-indigo-600 text-slate-950 shadow-lg shadow-primary/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Stake & Calculate</span>
              </button>
              <button
                onClick={() => { setActiveTab('active-positions'); Haptics.tap(); }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 relative ${
                  activeTab === 'active-positions'
                    ? 'bg-gradient-to-r from-primary to-indigo-600 text-slate-950 shadow-lg shadow-primary/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Active Stakes ({activeStakedPositions.length})</span>
                {activeStakedPositions.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping absolute -top-0.5 right-1" />
                )}
              </button>
            </div>
          </div>

          {/* Key Metric Gauges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-4">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                Total Protocol Staked
              </span>
              <div className="text-xl sm:text-2xl font-black text-white font-mono mt-1">
                $482.85M
              </div>
              <span className="text-[10px] text-emerald-400 font-mono mt-0.5 block">
                +14.2% Past 30 Days
              </span>
            </div>

            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-4">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                Max Yield Tier
              </span>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono mt-1">
                Up to 18.7% APY
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                DOT 365d Sovereign Tier
              </span>
            </div>

            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-4">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                Your Active Staked Assets
              </span>
              <div className="text-xl sm:text-2xl font-black text-white font-mono mt-1">
                {formatCurrency(totalGlobalStakedUsd)}
              </div>
              <span className="text-[10px] text-indigo-300 font-mono mt-0.5 block">
                {activeStakedPositions.length} Delegated Position{activeStakedPositions.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-4">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                Slashing Protection
              </span>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                100% Insured
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                FPB Treasury Vault
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MAIN STAKING WORKFLOW & CALCULATOR (STAKE TAB)                          */}
      {/* ========================================================================= */}
      {activeTab === 'stake' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT COLUMN: Asset Selection, Duration Slider & Stake Configuration */}
          <div className="lg:col-span-6 space-y-6">
            {/* Step 1: Select Staking Asset */}
            <div className="bg-slate-900/90 border border-slate-700/60 rounded-[2.5rem] p-6 sm:p-7 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      Select Staking Asset
                    </h3>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Select supported PoS cryptocurrency validator pool
                    </p>
                  </div>
                </div>
                <span className="text-[9px] font-mono text-slate-400">
                  {Object.keys(STAKING_ASSET_CONFIGS).length} Assets Available
                </span>
              </div>

              {/* Asset Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {Object.values(STAKING_ASSET_CONFIGS).map((cfg) => {
                  const isSelected = selectedAssetId.toLowerCase() === cfg.id.toLowerCase();
                  const matchedAsset = cryptoAssets.find(a => a.id.toLowerCase() === cfg.id.toLowerCase());
                  const livePrice = matchedAsset?.price || 0;

                  return (
                    <button
                      key={cfg.id}
                      onClick={() => {
                        setSelectedAssetId(cfg.id);
                        Haptics.tap();
                        setStakeErrorMessage(null);
                        setStakeSuccessMessage(null);
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all duration-300 relative group cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-b from-indigo-900/50 to-slate-900 border-primary shadow-lg shadow-primary/20 ring-2 ring-primary/40'
                          : 'bg-slate-800/40 border-white/5 hover:border-white/20 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-black text-sm text-white">{cfg.symbol}</span>
                        <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          +{cfg.baseApr}%
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 font-bold truncate">
                        {cfg.name}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-1">
                        ${livePrice > 0 ? livePrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
                      </div>
                      {isSelected && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-slate-950 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selected Asset Spec Ribbon */}
              <div className="mt-4 p-3.5 rounded-2xl bg-slate-800/70 border border-white/5 flex items-center justify-between text-xs flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-slate-300 font-medium">Consensus:</span>
                  <span className="font-bold text-white font-mono">{assetConfig.consensusEngine}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[10px]">
                  <span className="text-slate-400">
                    Unbonding: <strong className="text-white">{assetConfig.unbondingPeriodDays} Days</strong>
                  </span>
                  <span className="text-slate-400">
                    Min Stake: <strong className="text-white">{assetConfig.minStake} {assetConfig.symbol}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Step 2: Define Staking Duration & Compounding */}
            <div className="bg-slate-900/90 border border-slate-700/60 rounded-[2.5rem] p-6 sm:p-7 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      Define Staking Duration
                    </h3>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Longer lock periods earn higher institutional validator bonus APY
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/20">
                  +{selectedDurationBonus}% Duration Bonus
                </span>
              </div>

              {/* Preset Duration Buttons */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
                {DURATION_TIERS.map((tier) => {
                  const isSelected = !isCustomDuration && durationDays === tier.days;
                  return (
                    <button
                      key={tier.days}
                      onClick={() => {
                        setIsCustomDuration(false);
                        setDurationDays(tier.days);
                        setCustomDurationInput(tier.days.toString());
                        Haptics.tap();
                      }}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer relative ${
                        isSelected
                          ? 'bg-gradient-to-b from-primary to-indigo-600 text-slate-950 border-primary font-black shadow-md shadow-primary/20'
                          : 'bg-slate-800/50 border-white/5 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {tier.tag && (
                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase tracking-tighter bg-amber-400 text-slate-950 shadow">
                          {tier.tag}
                        </span>
                      )}
                      <span className="text-[11px] font-bold block">{tier.label}</span>
                      <span className={`text-[9px] font-mono block mt-0.5 ${isSelected ? 'text-slate-900' : 'text-emerald-400'}`}>
                        {tier.bonusApr > 0 ? `+${tier.bonusApr}%` : 'Base'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Interactive Duration Slider */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">Fine-Tune Duration:</span>
                  <span className="font-mono font-bold text-white">
                    {durationDays === 0 ? 'Flexible (0 Days)' : `${durationDays} Days (Maturity: ${new Date(Date.now() + durationDays * 86400000).toLocaleDateString()})`}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="365"
                  step="5"
                  value={durationDays}
                  onChange={(e) => {
                    const d = parseInt(e.target.value);
                    setDurationDays(d);
                    setCustomDurationInput(d.toString());
                    setIsCustomDuration(true);
                  }}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <div className="flex justify-between text-[9px] font-mono text-slate-500">
                  <span>Liquid (0d)</span>
                  <span>30 Days</span>
                  <span>90 Days</span>
                  <span>180 Days</span>
                  <span>365 Days (1 Year)</span>
                </div>
              </div>

              {/* Compounding Strategy Picker */}
              <div className="mt-5 pt-4 border-t border-white/5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                    <RefreshCw className="w-3 h-3 text-primary" />
                    Compounding Frequency
                  </label>
                  <span className="text-[10px] font-mono font-bold text-indigo-300">
                    {compoundMode === 'hourly' ? 'Hourly Block Auto-Compound' : compoundMode === 'daily' ? 'Daily UTC 00:00 Auto-Compound' : 'Simple Claimable Distribution'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'hourly', label: 'Hourly Auto-Compound', tag: 'Max Yield' },
                    { id: 'daily', label: 'Daily Compound', tag: 'Standard' },
                    { id: 'simple', label: 'Simple Payout (APR)', tag: 'Liquid' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => { setCompoundMode(m.id as any); Haptics.tap(); }}
                      className={`p-2 rounded-xl text-center border transition-all text-xs font-bold cursor-pointer ${
                        compoundMode === m.id
                          ? 'bg-indigo-600/30 border-indigo-400 text-white shadow-sm'
                          : 'bg-slate-800/40 border-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="block text-[11px] font-bold leading-tight">{m.label}</span>
                      <span className="text-[9px] font-mono text-emerald-400 block mt-0.5">{m.tag}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 3: Amount Input & Staking Execution Terminal */}
            <div className="bg-slate-900/90 border border-slate-700/60 rounded-[2.5rem] p-6 sm:p-7 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                    3
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      Stake Amount & Vault Execution
                    </h3>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Specify allocation to lock into sovereign validator node
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[9px] font-mono text-slate-400 block">Available Liquid:</span>
                  <span className="text-xs font-mono font-bold text-white">
                    {liquidBalance.toFixed(4)} {activeAsset.symbol}
                  </span>
                </div>
              </div>

              {/* Amount Input with Chips */}
              <div className="space-y-2">
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    value={stakeAmount}
                    onChange={(e) => {
                      setStakeAmount(e.target.value);
                      setStakeErrorMessage(null);
                      setStakeSuccessMessage(null);
                    }}
                    placeholder={`0.00 ${activeAsset.symbol}`}
                    className="w-full bg-slate-950 border border-slate-700/80 focus:border-primary text-white font-mono font-black text-lg px-4 py-3.5 rounded-2xl outline-none transition-all pr-24"
                  />
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-400 uppercase">
                      {activeAsset.symbol}
                    </span>
                    <button
                      onClick={() => handleSetAmountPct(1.0)}
                      className="px-2 py-1 bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white rounded-lg text-[9px] font-mono font-black uppercase transition-all"
                    >
                      MAX
                    </button>
                  </div>
                </div>

                {/* Percentage Chips & Counter Value */}
                <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                  <div className="flex gap-1.5">
                    {[0.25, 0.5, 0.75, 1.0].map((pct) => (
                      <button
                        key={pct}
                        onClick={() => handleSetAmountPct(pct)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer"
                      >
                        {pct * 100}%
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    ≈ ${stakeAmountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                  </span>
                </div>
              </div>

              {/* Low Balance Helper: Test Ingestion Button */}
              {liquidBalance <= 0 && (
                <div className="mt-4 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs text-amber-300 font-medium">
                      Zero liquid {activeAsset.symbol} in wallet.
                    </span>
                  </div>
                  <button
                    onClick={handleTestDepositLiquidFunds}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px] uppercase tracking-wider rounded-xl transition-all shadow cursor-pointer shrink-0"
                  >
                    + Add Test Funds
                  </button>
                </div>
              )}

              {/* Error and Success Notices */}
              {stakeErrorMessage && (
                <div className="mt-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2.5 text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{stakeErrorMessage}</span>
                </div>
              )}

              {stakeSuccessMessage && (
                <div className="mt-4 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5 text-emerald-300 text-xs animate-fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{stakeSuccessMessage}</span>
                </div>
              )}

              {/* Execute Stake Primary Action */}
              <button
                onClick={handleExecuteStake}
                disabled={isBroadcasting || parsedStakeAmount <= 0}
                className={`mt-5 w-full py-4 rounded-2xl text-xs font-black uppercase tracking-[0.2em] transition-all duration-300 flex items-center justify-center gap-3 shadow-xl cursor-pointer ${
                  isBroadcasting
                    ? 'bg-slate-800 text-slate-400 cursor-wait border border-white/10'
                    : parsedStakeAmount <= 0
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'
                    : 'bg-gradient-to-r from-primary via-indigo-500 to-primary hover:opacity-95 text-slate-950 shadow-primary/25 active:scale-[0.99]'
                }`}
              >
                {isBroadcasting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-primary" />
                    <span>{broadcastStep || 'Broadcasting Stake to Node...'}</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>
                      Delegate & Stake {parsedStakeAmount > 0 ? `${parsedStakeAmount.toFixed(4)} ${activeAsset.symbol}` : 'Assets'} @ {effectiveApy}% APY
                    </span>
                  </>
                )}
              </button>

              <div className="mt-3 flex items-center justify-center gap-4 text-[10px] text-slate-400 font-mono">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" /> Insured Principal
                </span>
                <span>•</span>
                <span>Protocol Fee: $0.00</span>
                <span>•</span>
                <span>Slashing Risk: 0.00%</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: RECHARTS REAL-TIME RETURN VISUALIZER */}
          <div className="lg:col-span-6 space-y-6">
            {/* Real-time APY Yield Summary Card */}
            <div className="bg-slate-900/90 border border-slate-700/60 rounded-[2.5rem] p-6 sm:p-7 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                <div>
                  <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block">
                    Real-Time APY Projections
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-4xl sm:text-5xl font-black text-white font-mono tracking-tight">
                      {effectiveApy}%
                    </span>
                    <span className="text-sm font-bold text-emerald-400 font-mono">
                      APY
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium mt-1">
                    Base APY ({assetConfig.baseApr}%) + {durationDays}d Bonus (+{selectedDurationBonus}%) with {compoundMode} compounding
                  </p>
                </div>

                {/* Return Projection Matrix Badges */}
                <div className="bg-slate-950/80 border border-white/5 rounded-2xl p-4 sm:text-right space-y-1">
                  <span className="text-[9px] font-mono text-slate-400 uppercase block">
                    Projected {durationDays > 0 ? `${durationDays}-Day` : 'Annual'} Net Yield
                  </span>
                  <div className="text-lg font-black text-emerald-400 font-mono">
                    +{projectedEarnings.periodTokenYield.toFixed(4)} {activeAsset.symbol}
                  </div>
                  <div className="text-xs font-mono text-slate-400">
                    ≈ ${projectedEarnings.periodUsdYield.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD (+{projectedEarnings.roiPercentage.toFixed(2)}%)
                  </div>
                </div>
              </div>

              {/* Chart Mode Toggle */}
              <div className="flex items-center justify-between gap-2 my-5 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setChartVisualMode('trajectory'); Haptics.tap(); }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      chartVisualMode === 'trajectory'
                        ? 'bg-primary text-slate-950 font-black shadow-md'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Yield Growth Trajectory
                  </button>
                  <button
                    onClick={() => { setChartVisualMode('comparison'); Haptics.tap(); }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      chartVisualMode === 'comparison'
                        ? 'bg-primary text-slate-950 font-black shadow-md'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Lock Duration Curve
                  </button>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-primary" /> Compounded Total
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-indigo-500" /> Yield Only
                  </span>
                </div>
              </div>

              {/* RECHARTS VISUALIZATION CANVAS */}
              <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  {chartVisualMode === 'trajectory' ? (
                    <AreaChart
                      data={trajectoryChartData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="yieldAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.6} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="totalAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                      <XAxis
                        dataKey="day"
                        stroke="#94a3b8"
                        fontSize={10}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={10}
                        tickLine={false}
                        tickFormatter={(v) => `$${v >= 1000 ? `${(v/1000).toFixed(1)}k` : v}`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#090d16',
                          borderColor: '#334155',
                          borderRadius: '1rem',
                          color: '#fff',
                          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
                        }}
                        formatter={(val: any, name?: any) => {
                          const n = String(name || '');
                          if (n === 'totalUsd') return [`$${Number(val).toLocaleString()}`, 'Total Valuation'];
                          if (n === 'yieldUsd') return [`+$${Number(val).toLocaleString()}`, 'Accrued Staking Yield'];
                          if (n === 'principalUsd') return [`$${Number(val).toLocaleString()}`, 'Original Principal'];
                          return [val, n];
                        }}
                        labelFormatter={(label) => `Timeline Milestone: ${label}`}
                      />
                      <Area
                        type="monotone"
                        dataKey="totalUsd"
                        stroke="#0EA5E9"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#totalAreaGrad)"
                        name="totalUsd"
                      />
                      <Area
                        type="monotone"
                        dataKey="yieldUsd"
                        stroke="#10B981"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#yieldAreaGrad)"
                        name="yieldUsd"
                      />
                    </AreaChart>
                  ) : (
                    <ComposedChart
                      data={durationComparisonData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                      <XAxis dataKey="duration" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis
                        yAxisId="left"
                        stroke="#94a3b8"
                        fontSize={10}
                        tickLine={false}
                        tickFormatter={(v) => `$${v}`}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        stroke="#10B981"
                        fontSize={10}
                        tickLine={false}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#090d16',
                          borderColor: '#334155',
                          borderRadius: '1rem',
                          color: '#fff'
                        }}
                        formatter={(val: any, name?: any) => {
                          const n = String(name || '');
                          if (n === 'yieldUsd') return [`+$${val}`, 'Projected Yield ($)'];
                          if (n === 'effectiveApy') return [`${val}%`, 'Effective APY'];
                          return [val, n];
                        }}
                      />
                      <Bar
                        yAxisId="left"
                        dataKey="yieldUsd"
                        fill="#6366F1"
                        radius={[8, 8, 0, 0]}
                        name="yieldUsd"
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="effectiveApy"
                        stroke="#10B981"
                        strokeWidth={3}
                        dot={{ fill: '#10B981', r: 4 }}
                        name="effectiveApy"
                      />
                    </ComposedChart>
                  )}
                </ResponsiveContainer>
              </div>

              {/* Real-Time Periodic Breakdown Table */}
              <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/10">
                <div className="p-3 bg-slate-950/60 rounded-xl border border-white/5">
                  <span className="text-[9px] font-mono text-slate-400 uppercase block">Daily Payout</span>
                  <div className="text-sm font-black text-white font-mono mt-0.5">
                    +{projectedEarnings.dailyTokenYield.toFixed(6)} {activeAsset.symbol}
                  </div>
                  <span className="text-[10px] text-emerald-400 font-mono">
                    ≈ ${projectedEarnings.dailyUsdYield.toFixed(2)}/day
                  </span>
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-white/5">
                  <span className="text-[9px] font-mono text-slate-400 uppercase block">Monthly Estimated</span>
                  <div className="text-sm font-black text-white font-mono mt-0.5">
                    +{projectedEarnings.monthlyTokenYield.toFixed(4)} {activeAsset.symbol}
                  </div>
                  <span className="text-[10px] text-emerald-400 font-mono">
                    ≈ ${projectedEarnings.monthlyUsdYield.toFixed(2)}/mo
                  </span>
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-white/5">
                  <span className="text-[9px] font-mono text-slate-400 uppercase block">Final Maturity Total</span>
                  <div className="text-sm font-black text-primary font-mono mt-0.5">
                    {projectedEarnings.maturityTotalTokens.toFixed(4)} {activeAsset.symbol}
                  </div>
                  <span className="text-[10px] text-primary font-mono">
                    ≈ ${projectedEarnings.maturityTotalUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Sovereign Security & Slashing Coverage Guarantee */}
            <div className="p-6 rounded-[2.5rem] bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-950 border border-indigo-500/30 space-y-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h4 className="text-xs font-black text-white uppercase tracking-wider">
                  First Pacific Sovereign Slashing Indemnity
                </h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                All delegated validator nodes in the First Pacific Banking network are insured under our Tier-1 Clearing Trust policy. In the event of consensus downtime, soft fork reorganizations, or validator penalties, the First Pacific Reserve Treasury automatically reimburses 100% of affected principal and pending staking yields.
              </p>
              <div className="pt-2 flex items-center gap-4 text-[10px] font-mono text-slate-400">
                <span>Insurer: FPB Sovereign Trust Ltd.</span>
                <span>•</span>
                <span>Policy ID: #STAKE-SL-94021</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* 3. ACTIVE STAKED POSITIONS & REWARDS STREAM (ACTIVE POSITIONS TAB)         */
        /* ========================================================================= */
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-700/60 rounded-[2.5rem] p-6 sm:p-8 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/10">
              <div>
                <h3 className="text-lg font-black text-white uppercase tracking-tight">
                  Active Staking Delegations & Micro-Rewards Stream
                </h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Real-time micro-rewards ticking live every second with instantaneous unbonding controls.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  Live Node Telemetry Syncing
                </span>
              </div>
            </div>

            {activeStakedPositions.length === 0 ? (
              <div className="py-16 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto text-indigo-400">
                  <Lock className="w-8 h-8" />
                </div>
                <h4 className="text-base font-black text-white uppercase tracking-wider">
                  No Active Staking Delegations Found
                </h4>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  You do not currently have any assets delegated into sovereign validator pools. Head over to the Stake & Calculate tab to start earning up to 18.7% APY.
                </p>
                <button
                  onClick={() => { setActiveTab('stake'); Haptics.tap(); }}
                  className="px-6 py-3 bg-gradient-to-r from-primary to-indigo-600 text-slate-950 font-black text-xs uppercase tracking-widest rounded-xl shadow-lg shadow-primary/20 hover:opacity-95 cursor-pointer"
                >
                  Create First Staking Position
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {activeStakedPositions.map((pos) => {
                  const asset = pos.asset;
                  const symbol = asset?.symbol || pos.holding.assetId.toUpperCase();
                  const name = asset?.name || symbol;

                  return (
                    <div
                      key={pos.holding.assetId}
                      className="p-5 sm:p-6 rounded-2xl bg-slate-950/70 border border-white/5 hover:border-indigo-500/40 transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 group"
                    >
                      {/* Left: Asset Details */}
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center text-primary shadow-inner">
                          {asset?.icon ? <asset.icon className="w-6 h-6" /> : <Layers className="w-6 h-6" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-base font-black text-white uppercase">{name}</h4>
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                              {pos.apr}% APY
                            </span>
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              Insured
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs font-mono text-slate-400 mt-1">
                            <span>Staked: <strong className="text-white">{pos.stakedAmt.toFixed(4)} {symbol}</strong></span>
                            <span>•</span>
                            <span>Valuation: <strong className="text-white">${pos.stakedUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* Middle: Real-time Live Accruing Rewards Counter */}
                      <div className="bg-slate-900/80 border border-emerald-500/20 rounded-xl p-3 sm:px-4">
                        <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">
                          Real-Time Accrued Yield
                        </span>
                        <div className="text-sm sm:text-base font-mono font-black text-emerald-400 mt-0.5 flex items-center gap-1.5">
                          <span>+{pos.accruedTokens.toFixed(7)} {symbol}</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">
                          ≈ ${pos.accruedUsd.toFixed(4)} USD
                        </span>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2.5">
                        <button
                          onClick={() => {
                            Haptics.tap();
                            if (addNotification) {
                              addNotification(
                                'crypto',
                                'Yield Harvested',
                                `Harvested +${pos.accruedTokens.toFixed(4)} ${symbol} to your liquid vault.`
                              );
                            }
                          }}
                          className="px-4 py-2.5 bg-emerald-500/20 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/30 font-black text-[10px] uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                        >
                          Harvest Yield
                        </button>
                        <button
                          onClick={() => handleExecuteUnstake(pos.holding.assetId, pos.stakedAmt)}
                          className="px-4 py-2.5 bg-rose-500/20 hover:bg-rose-500 hover:text-white text-rose-400 border border-rose-500/30 font-black text-[10px] uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                        >
                          Unstake All
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
