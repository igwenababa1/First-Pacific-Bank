import React, { useState, useEffect, useMemo } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight, 
  Shield, 
  Zap, 
  ExternalLink, 
  Layers, 
  RefreshCw, 
  Filter, 
  ChevronRight, 
  AlertCircle,
  Play,
  Check
} from 'lucide-react';
import { RealisticCryptoCoin } from './RealisticCryptoCoin';
import { NotificationType } from '../types';

export type TradeStepId = 'received' | 'routing' | 'executed' | 'settled';

export interface TradeOrderStep {
  id: TradeStepId;
  name: string;
  description: string;
  timestamp: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  txDetails?: string;
}

export interface CryptoTradeOrder {
  id: string;
  symbol: string;
  coinName: string;
  side: 'BUY' | 'SELL';
  amountCrypto: number;
  amountUsd: number;
  executionPrice: number;
  createdAt: string;
  settledAt?: string;
  overallStatus: 'SETTLED' | 'IN_PROGRESS' | 'FAILED';
  currentStepIndex: number; // 0 = received, 1 = routing, 2 = executed, 3 = settled
  steps: TradeOrderStep[];
  routingVenue: string;
  txHash: string;
}

const STORAGE_KEY = 'fpb_crypto_trade_status_history';

// Default realistic sample orders for immediate high-fidelity experience
const INITIAL_ORDERS: CryptoTradeOrder[] = [
  {
    id: 'ORD-9842-BTC',
    symbol: 'BTC',
    coinName: 'Bitcoin',
    side: 'BUY',
    amountCrypto: 0.145,
    amountUsd: 9570.00,
    executionPrice: 66000.00,
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    settledAt: new Date(Date.now() - 17 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    overallStatus: 'SETTLED',
    currentStepIndex: 3,
    routingVenue: 'FPB Institutional DEX Router (Tier-1 LP Pool)',
    txHash: '0x8f2d93e7b1a04c5...492b',
    steps: [
      {
        id: 'received',
        name: 'Order Received',
        description: 'Client intent authenticated via Ed25519 signature.',
        timestamp: '18 min ago',
        status: 'COMPLETED',
        txDetails: 'Nonce: #48192 • Gas Cap: 18 Gwei'
      },
      {
        id: 'routing',
        name: 'Routing to Exchange',
        description: 'Order matched through multi-venue smart liquidity router.',
        timestamp: '18 min ago',
        status: 'COMPLETED',
        txDetails: 'Matched with Coinbase Prime & Kraken OTC'
      },
      {
        id: 'executed',
        name: 'Trade Executed',
        description: 'Block lock filled at $66,000.00 with 0.00% slippage.',
        timestamp: '17 min ago',
        status: 'COMPLETED',
        txDetails: 'Fill ID: FL-739218 • Fee: $4.78 (0.05%)'
      },
      {
        id: 'settled',
        name: 'Funds Settled',
        description: '0.145 BTC credited to cold-storage MPC vault ledger.',
        timestamp: '17 min ago',
        status: 'COMPLETED',
        txDetails: 'Block: #892,104 • Finality: Confirmed'
      }
    ]
  },
  {
    id: 'ORD-7215-ETH',
    symbol: 'ETH',
    coinName: 'Ethereum',
    side: 'SELL',
    amountCrypto: 1.85,
    amountUsd: 6475.00,
    executionPrice: 3500.00,
    createdAt: new Date(Date.now() - 42 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    settledAt: new Date(Date.now() - 41 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    overallStatus: 'SETTLED',
    currentStepIndex: 3,
    routingVenue: 'Uniswap v3 High-Depth Pool + OTC Desk',
    txHash: '0x3c91e4a7d8821fa...771e',
    steps: [
      {
        id: 'received',
        name: 'Order Received',
        description: 'Sell liquidation order validated with 4-digit PIN.',
        timestamp: '42 min ago',
        status: 'COMPLETED',
        txDetails: 'Authorization: OK'
      },
      {
        id: 'routing',
        name: 'Routing to Exchange',
        description: 'Split routed across Uniswap v3 & Wintermute Liquidity.',
        timestamp: '42 min ago',
        status: 'COMPLETED',
        txDetails: 'Route: 60% Uniswap / 40% OTC'
      },
      {
        id: 'executed',
        name: 'Trade Executed',
        description: 'Executed at benchmark VWAP price of $3,500.00.',
        timestamp: '41 min ago',
        status: 'COMPLETED',
        txDetails: 'Fill ID: FL-641092'
      },
      {
        id: 'settled',
        name: 'Funds Settled',
        description: '$6,475.00 credited to Checking Account in USD.',
        timestamp: '41 min ago',
        status: 'COMPLETED',
        txDetails: 'Ledger Ref: FPB-USD-SETTLE-992'
      }
    ]
  },
  {
    id: 'ORD-5401-SOL',
    symbol: 'SOL',
    coinName: 'Solana',
    side: 'BUY',
    amountCrypto: 12.00,
    amountUsd: 1740.00,
    executionPrice: 145.00,
    createdAt: new Date(Date.now() - 2 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    overallStatus: 'IN_PROGRESS',
    currentStepIndex: 1, // Currently routing
    routingVenue: 'Solana High-Throughput Raydium/Orca Aggregator',
    txHash: '0x1b44d2c889f01ab...336d',
    steps: [
      {
        id: 'received',
        name: 'Order Received',
        description: 'Order queued in institutional memory pool.',
        timestamp: '2 min ago',
        status: 'COMPLETED',
        txDetails: 'Nonce: #50124'
      },
      {
        id: 'routing',
        name: 'Routing to Exchange',
        description: 'Locking deep liquidity across Solana Validator clusters.',
        timestamp: 'Just now',
        status: 'IN_PROGRESS',
        txDetails: 'Validating zero slippage threshold (0.10%)'
      },
      {
        id: 'executed',
        name: 'Trade Executed',
        description: 'Awaiting block builder sequence confirmation.',
        timestamp: 'Pending',
        status: 'PENDING'
      },
      {
        id: 'settled',
        name: 'Funds Settled',
        description: 'Crediting destination wallet vault.',
        timestamp: 'Pending',
        status: 'PENDING'
      }
    ]
  }
];

export const recordNewCryptoTradeOrder = (newOrder: Partial<CryptoTradeOrder>): CryptoTradeOrder => {
  const existingStr = localStorage.getItem(STORAGE_KEY);
  let orders: CryptoTradeOrder[] = [];
  try {
    orders = existingStr ? JSON.parse(existingStr) : INITIAL_ORDERS;
  } catch (e) {
    orders = INITIAL_ORDERS;
  }

  const orderId = newOrder.id || `ORD-${Math.floor(1000 + Math.random() * 9000)}-${newOrder.symbol || 'CRYPTO'}`;
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const order: CryptoTradeOrder = {
    id: orderId,
    symbol: newOrder.symbol || 'BTC',
    coinName: newOrder.coinName || 'Digital Asset',
    side: newOrder.side || 'BUY',
    amountCrypto: newOrder.amountCrypto || 1,
    amountUsd: newOrder.amountUsd || 1000,
    executionPrice: newOrder.executionPrice || 1000,
    createdAt: nowStr,
    overallStatus: 'IN_PROGRESS',
    currentStepIndex: 0,
    routingVenue: newOrder.routingVenue || 'First Pacific High-Speed Matching Engine',
    txHash: `0x${Math.random().toString(16).substring(2, 10)}...${Math.random().toString(16).substring(2, 6)}`,
    steps: [
      {
        id: 'received',
        name: 'Order Received',
        description: 'Order validated and signed by client account.',
        timestamp: 'Just now',
        status: 'COMPLETED',
        txDetails: 'Authenticated & Authorized'
      },
      {
        id: 'routing',
        name: 'Routing to Exchange',
        description: 'Routing order through optimal liquidity providers...',
        timestamp: 'In progress',
        status: 'IN_PROGRESS'
      },
      {
        id: 'executed',
        name: 'Trade Executed',
        description: 'Locking price and executing swap block.',
        timestamp: 'Pending',
        status: 'PENDING'
      },
      {
        id: 'settled',
        name: 'Funds Settled',
        description: 'Vault balance update and ledger consensus confirmation.',
        timestamp: 'Pending',
        status: 'PENDING'
      }
    ]
  };

  const updated = [order, ...orders];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('fpb_crypto_orders_updated'));

  // Kick off automatic simulated settlement pipeline
  const advanceStep = (targetOrderId: string, currentStep: number) => {
    setTimeout(() => {
      const existing = localStorage.getItem(STORAGE_KEY);
      if (!existing) return;
      try {
        let currentOrders: CryptoTradeOrder[] = JSON.parse(existing);
        const idx = currentOrders.findIndex(o => o.id === targetOrderId);
        if (idx === -1) return;

        let o = { ...currentOrders[idx] };
        if (o.overallStatus === 'SETTLED') return;

        const steps = [...o.steps];

        if (currentStep < 3) {
          // Complete current step
          steps[currentStep].status = 'COMPLETED';
          steps[currentStep].timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          
          // Start next step
          const nextStep = currentStep + 1;
          steps[nextStep].status = 'IN_PROGRESS';
          steps[nextStep].timestamp = 'In progress...';
          
          o.currentStepIndex = nextStep;
          o.steps = steps;
          currentOrders[idx] = o;
          
          localStorage.setItem(STORAGE_KEY, JSON.stringify(currentOrders));
          window.dispatchEvent(new CustomEvent('fpb_crypto_orders_updated'));
          
          advanceStep(targetOrderId, nextStep);
        } else {
          // Final settlement
          steps[3].status = 'COMPLETED';
          const finalTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          steps[3].timestamp = finalTime;
          
          o.currentStepIndex = 3;
          o.overallStatus = 'SETTLED';
          o.settledAt = finalTime;
          o.steps = steps;
          currentOrders[idx] = o;
          
          localStorage.setItem(STORAGE_KEY, JSON.stringify(currentOrders));
          window.dispatchEvent(new CustomEvent('fpb_crypto_orders_updated'));
        }
      } catch (e) {}
    }, 1500); // 1.5 seconds per step
  };

  advanceStep(orderId, 1);

  return order;
};

interface TradeStatusHistoryProps {
  addNotification?: (type: NotificationType, title: string, message: string) => void;
  className?: string;
  onOpenTrade?: (symbol: string) => void;
}

export const TradeStatusHistory: React.FC<TradeStatusHistoryProps> = ({
  addNotification,
  className = '',
  onOpenTrade
}) => {
  const [orders, setOrders] = useState<CryptoTradeOrder[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return INITIAL_ORDERS; }
    }
    return INITIAL_ORDERS;
  });

  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || '');
  const [filter, setFilter] = useState<'ALL' | 'IN_PROGRESS' | 'SETTLED' | 'BUY' | 'SELL'>('ALL');
  const [isSimulatingLive, setIsSimulatingLive] = useState(false);

  // Sync with localStorage updates across components
  useEffect(() => {
    const handleUpdate = () => {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setOrders(parsed);
          if (!selectedOrderId && parsed.length > 0) {
            setSelectedOrderId(parsed[0].id);
          }
        } catch (e) {}
      }
    };

    window.addEventListener('fpb_crypto_orders_updated', handleUpdate);
    return () => window.removeEventListener('fpb_crypto_orders_updated', handleUpdate);
  }, [selectedOrderId]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (filter === 'IN_PROGRESS') return o.overallStatus === 'IN_PROGRESS';
      if (filter === 'SETTLED') return o.overallStatus === 'SETTLED';
      if (filter === 'BUY') return o.side === 'BUY';
      if (filter === 'SELL') return o.side === 'SELL';
      return true;
    });
  }, [orders, filter]);

  const selectedOrder = useMemo(() => {
    return orders.find(o => o.id === selectedOrderId) || filteredOrders[0] || orders[0];
  }, [orders, selectedOrderId, filteredOrders]);

  // LIVE SIMULATION RUNNER: Simulates a real order flowing through all 4 steps in real-time
  const triggerLiveSimulatedTrade = () => {
    if (isSimulatingLive) return;
    setIsSimulatingLive(true);

    const symbols = ['BTC', 'ETH', 'SOL', 'AVAX', 'NEAR'];
    const chosenSymbol = symbols[Math.floor(Math.random() * symbols.length)];
    const isBuy = Math.random() > 0.4;
    const priceMap: Record<string, number> = { BTC: 66200, ETH: 3520, SOL: 146, AVAX: 28, NEAR: 5.2 };
    const price = priceMap[chosenSymbol] || 100;
    const usdAmount = Math.floor(500 + Math.random() * 4500);
    const cryptoAmount = Number((usdAmount / price).toFixed(4));

    const newOrder = recordNewCryptoTradeOrder({
      symbol: chosenSymbol,
      coinName: chosenSymbol === 'BTC' ? 'Bitcoin' : chosenSymbol === 'ETH' ? 'Ethereum' : chosenSymbol === 'SOL' ? 'Solana' : chosenSymbol,
      side: isBuy ? 'BUY' : 'SELL',
      amountCrypto: cryptoAmount,
      amountUsd: usdAmount,
      executionPrice: price
    });

    setSelectedOrderId(newOrder.id);

    if (addNotification) {
      addNotification(
        NotificationType.CRYPTO,
        `Crypto Order Received: ${newOrder.side} ${newOrder.symbol}`,
        `Step 1/4 initialized. Order ID: ${newOrder.id} for $${usdAmount.toLocaleString()}.`
      );
    }

    setTimeout(() => setIsSimulatingLive(false), 5600);
  };

  return (
    <div className={`bg-[#0c121e] rounded-3xl border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden font-sans text-white ${className}`}>
      
      {/* Top Header Banner */}
      <div className="p-6 border-b border-white/10 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-primary/20 text-primary border border-primary/30">
              Institutional Order Routing
            </span>
            <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Real-Time L1/L2 Tape
            </span>
          </div>
          <h3 className="text-xl font-black uppercase tracking-tight text-white mt-1.5 flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary" />
            Trade Status History
          </h3>
          <p className="text-xs text-slate-400 font-light mt-0.5">
            Full cryptographic verification pipeline tracking each buy & sell order from intake to on-chain ledger settlement.
          </p>
        </div>

        {/* Live Simulation Trigger Button */}
        <div className="flex items-center gap-3">
          <button
            onClick={triggerLiveSimulatedTrade}
            disabled={isSimulatingLive}
            className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg ${
              isSimulatingLive
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-wait'
                : 'bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-slate-950 shadow-primary/20 cursor-pointer active:scale-95'
            }`}
            title="Trigger a real-time order to watch each execution step live"
          >
            {isSimulatingLive ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                <span>Simulating Live Pipeline...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Simulate Live Order Step</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filter Tabs Strip */}
      <div className="px-6 py-3 bg-slate-950/60 border-b border-white/5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
          {(['ALL', 'IN_PROGRESS', 'SETTLED', 'BUY', 'SELL'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                filter === tab
                  ? 'bg-primary text-slate-950 font-black shadow'
                  : 'bg-slate-900/60 text-slate-400 hover:text-white border border-white/5'
              }`}
            >
              {tab === 'ALL' ? 'All Orders' : tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        <span className="text-[10px] font-mono text-slate-400">
          Tracking <strong className="text-white">{filteredOrders.length}</strong> execution tickets
        </span>
      </div>

      {/* Main Split Body: Order List on Left / Detailed Multi-Step Progress on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
        
        {/* Left Column: Orders List (4 cols) */}
        <div className="lg:col-span-5 p-4 space-y-2.5 max-h-[520px] overflow-y-auto custom-scrollbar">
          {filteredOrders.length === 0 ? (
            <div className="p-10 text-center text-slate-500 font-mono text-xs">
              No orders found matching this filter.
            </div>
          ) : (
            filteredOrders.map(order => {
              const isSelected = selectedOrder?.id === order.id;
              const isBuy = order.side === 'BUY';
              const isComplete = order.overallStatus === 'SETTLED';

              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrderId(order.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer text-left group ${
                    isSelected
                      ? 'bg-slate-900/90 border-primary shadow-[0_0_20px_rgba(14,197,242,0.15)] ring-1 ring-primary/40'
                      : 'bg-slate-950/60 border-white/5 hover:border-white/15 hover:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <RealisticCryptoCoin symbol={order.symbol} size="sm" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                            isBuy ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                          }`}>
                            {order.side}
                          </span>
                          <span className="text-xs font-black text-white">{order.coinName}</span>
                          <span className="text-[10px] font-mono text-slate-400">({order.symbol})</span>
                        </div>
                        <span className="text-[9px] font-mono text-slate-500">{order.id}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider ${
                        isComplete
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                      }`}>
                        {isComplete ? (
                          <>
                            <Check className="w-2.5 h-2.5" />
                            Settled
                          </>
                        ) : (
                          <>
                            <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                            Step {order.currentStepIndex + 1}/4
                          </>
                        )}
                      </span>
                      <p className="text-[9px] font-mono text-slate-400 mt-1">{order.createdAt}</p>
                    </div>
                  </div>

                  {/* Order Financials */}
                  <div className="flex justify-between items-end pt-2 border-t border-white/5 text-[11px] font-mono">
                    <div>
                      <span className="text-slate-500 text-[9px] uppercase block">Volume</span>
                      <strong className="text-white">
                        {order.amountCrypto} {order.symbol}
                      </strong>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 text-[9px] uppercase block">Total Value</span>
                      <strong className="text-primary font-black">
                        ${order.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                  </div>

                  {/* Micro Progress Bar */}
                  <div className="mt-2.5 w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-700 ${
                        isComplete ? 'bg-emerald-400' : 'bg-primary'
                      }`}
                      style={{ width: `${((order.currentStepIndex + 1) / 4) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Active Order Real-Time Multi-Step Lifecycle View (7 cols) */}
        <div className="lg:col-span-7 p-6 flex flex-col justify-between space-y-6 bg-slate-950/40">
          {selectedOrder ? (
            <div className="space-y-6">
              {/* Selected Order Overview Card */}
              <div className="p-5 rounded-2xl bg-slate-900/80 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <RealisticCryptoCoin symbol={selectedOrder.symbol} size="md" animated />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-black text-white uppercase tracking-tight">
                        {selectedOrder.side} {selectedOrder.amountCrypto} {selectedOrder.symbol}
                      </h4>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                        selectedOrder.side === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                      }`}>
                        ${selectedOrder.amountUsd.toLocaleString()} USD
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-400 mt-0.5">
                      Execution Benchmark: <strong className="text-slate-200">${selectedOrder.executionPrice.toLocaleString()}</strong> per {selectedOrder.symbol}
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right font-mono text-xs">
                  <span className="text-[10px] text-slate-500 uppercase block">Ticket Identifier</span>
                  <span className="text-amber-400 font-bold">{selectedOrder.id}</span>
                  <p className="text-[9px] text-slate-400 mt-0.5">Hash: {selectedOrder.txHash}</p>
                </div>
              </div>

              {/* Real-time Multi-Step Progress Tracker */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-primary" />
                    Individual Execution Milestones
                  </h5>
                  <span className="text-[10px] font-mono text-slate-400">
                    {selectedOrder.currentStepIndex + 1} of 4 Milestones Cleared
                  </span>
                </div>

                {/* Vertical Step Nodes with Real-Time Progress Icons */}
                <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-800">
                  {selectedOrder.steps.map((step, idx) => {
                    const isCompleted = step.status === 'COMPLETED';
                    const isInProgress = step.status === 'IN_PROGRESS';
                    const isPending = step.status === 'PENDING';

                    return (
                      <div key={step.id} className="relative group">
                        {/* Status Icon */}
                        <div className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-md ${
                          isCompleted
                            ? 'bg-emerald-500 text-slate-950 ring-4 ring-emerald-500/20'
                            : isInProgress
                            ? 'bg-amber-400 text-slate-950 ring-4 ring-amber-400/30 animate-pulse'
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                        }`}>
                          {isCompleted ? (
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          ) : isInProgress ? (
                            <RefreshCw className="w-3 h-3 animate-spin stroke-[2.5]" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                        </div>

                        {/* Step Card */}
                        <div className={`p-4 rounded-2xl border transition-all ${
                          isInProgress
                            ? 'bg-amber-500/10 border-amber-500/30 ring-1 ring-amber-500/20'
                            : isCompleted
                            ? 'bg-slate-900/70 border-white/10'
                            : 'bg-slate-950/40 border-white/5 opacity-60'
                        }`}>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <h6 className="text-sm font-bold text-white tracking-tight">
                                {idx + 1}. {step.name}
                              </h6>
                              <span className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase ${
                                isCompleted
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : isInProgress
                                  ? 'bg-amber-500/20 text-amber-300 animate-pulse'
                                  : 'bg-slate-800 text-slate-500'
                              }`}>
                                {step.status}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-slate-400">
                              {step.timestamp}
                            </span>
                          </div>

                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                            {step.description}
                          </p>

                          {step.txDetails && (
                            <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-400">
                              <span>Technical Trace:</span>
                              <strong className="text-slate-200">{step.txDetails}</strong>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Execution Venue & Proof Details */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-white/5 space-y-2 text-[11px] font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">Liquidity Venue:</span>
                  <span className="text-slate-300 text-right">{selectedOrder.routingVenue}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">MPC Custody Hash:</span>
                  <span className="text-primary hover:underline cursor-pointer flex items-center gap-1">
                    {selectedOrder.txHash} <ExternalLink className="w-3 h-3" />
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Settlement Finality:</span>
                  <span className="text-emerald-400 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5" /> 100% Guaranteed Zero-Loss
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-slate-500 font-mono text-sm">
              Select an order from the left to view real-time execution steps.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
