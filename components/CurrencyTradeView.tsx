import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../services/database';
import { useCurrency } from '../contexts/CurrencyContext';
import { NotificationType, TransactionStatus } from '../types';
import { 
  ArrowsRightLeftIcon, 
  TrendingUpIcon, 
  BtcIcon, 
  EthIcon, 
  LockClosedIcon, 
  CheckCircleIcon, 
  XCircleIcon,
  WalletIcon, 
  BrandLogo, 
  ChevronDownIcon, 
  BankIcon, 
  ShieldCheckIcon, 
  ClockIcon, 
  PlusIcon, 
  MinusIcon, 
  SparklesIcon, 
  ArrowDownTrayIcon,
  AlertTriangleIcon,
  BellIcon
} from './Icons';

export type TradeDirection = 'BUY' | 'SELL';
export type TradeAssetType = 'BANK' | 'CRYPTO' | 'FIAT_APP';

export interface TradeAsset {
  id: string;
  name: string;
  symbol: string;
  type: TradeAssetType;
  balance: number;
  icon?: React.ComponentType<{ className?: string }>;
  domain?: string;
  color: string;
}

interface CurrencyTradeViewProps {
  balances?: { usd: number; btc: number };
  accounts?: any[];
  setAccounts?: React.Dispatch<React.SetStateAction<any[]>>;
  cryptoHoldings?: any[];
  setCryptoHoldings?: React.Dispatch<React.SetStateAction<any[]>>;
  onSwap?: (fromId: string, toId: string, fromAmount: number, toAmount: number, rate: number, symbol: string) => void;
  onClose?: () => void;
  addNotification?: (type: NotificationType, title: string, message: string, linkTo?: any, metadata?: any) => void;
  onSwitchToAlerts?: (from: string, to: string) => void;
  initialPair?: { from: string; to: string } | null;
}

export const CurrencyTradeView: React.FC<CurrencyTradeViewProps> = ({
  balances,
  accounts,
  setAccounts,
  cryptoHoldings,
  setCryptoHoldings,
  onSwap,
  onClose,
  addNotification,
  onSwitchToAlerts,
  initialPair
}) => {
  const { rates } = useCurrency();

  // Mode: BUY or SELL
  const [tradeMode, setTradeMode] = useState<TradeDirection>('BUY');

  // Simulated external apps
  const [externalBalances, setExternalBalances] = useState({
    paypal: 2450.50,
    cashapp: 850.00,
    zelle: 0.00
  });

  // Assets list
  const availableAssets = useMemo(() => {
    const list: TradeAsset[] = [];

    // Bank accounts
    if (accounts && accounts.length > 0) {
      accounts.forEach(acc => {
        list.push({
          id: acc.id,
          name: acc.nickname || acc.name || 'Account',
          symbol: 'USD',
          type: 'BANK',
          balance: acc.balance || 0,
          icon: BankIcon,
          color: 'text-white'
        });
      });
    } else {
      list.push({
        id: 'usd_main',
        name: 'Checking Account',
        symbol: 'USD',
        type: 'BANK',
        balance: balances?.usd || 15420.50,
        icon: BankIcon,
        color: 'text-white'
      });
    }

    // Real crypto holdings
    const btcAmount = cryptoHoldings?.find(h => h.assetId === 'btc')?.amount ?? (balances?.btc || 1.45);
    list.push({
      id: 'btc',
      name: 'Bitcoin',
      symbol: 'BTC',
      type: 'CRYPTO',
      balance: btcAmount,
      icon: BtcIcon,
      color: 'text-[#F7931A]'
    });

    const ethAmount = cryptoHoldings?.find(h => h.assetId === 'eth')?.amount ?? 12.50;
    list.push({
      id: 'eth',
      name: 'Ethereum',
      symbol: 'ETH',
      type: 'CRYPTO',
      balance: ethAmount,
      icon: EthIcon,
      color: 'text-[#627EEA]'
    });

    // Simulated external wallets
    list.push(
      { id: 'paypal', name: 'PayPal Balance', symbol: 'USD', type: 'FIAT_APP', balance: externalBalances.paypal, domain: 'paypal.com', color: 'text-[#003087]' },
      { id: 'cashapp', name: 'Cash App', symbol: 'USD', type: 'FIAT_APP', balance: externalBalances.cashapp, domain: 'cash.app', color: 'text-[#00D632]' },
      { id: 'zelle', name: 'Zelle Direct', symbol: 'USD', type: 'FIAT_APP', balance: externalBalances.zelle, domain: 'zellepay.com', color: 'text-[#6D1ED4]' }
    );

    return list;
  }, [accounts, cryptoHoldings, balances, externalBalances]);

  // Selections
  const [sourceAsset, setSourceAsset] = useState<TradeAsset | null>(null);
  const [targetAsset, setTargetAsset] = useState<TradeAsset | null>(null);
  const [amount, setAmount] = useState('100');
  const [isSelectorOpen, setIsSelectorOpen] = useState<'source' | 'target' | null>(null);

  // Execution Lifecycle State:
  // 'input' -> 'pin' -> 'waiting' (Waiting for approval) -> 'approved' -> 'success' (Pay Successfully) OR 'decline'
  const [step, setStep] = useState<'input' | 'pin' | 'waiting' | 'approved' | 'success' | 'decline'>('input');
  const [pin, setPin] = useState('');
  const [waitingProgress, setWaitingProgress] = useState(0);
  const [waitingStatusText, setWaitingStatusText] = useState('');
  const [settledTxId, setSettledTxId] = useState('');
  const [declineReason, setDeclineReason] = useState('');
  const [slippageTolerance, setSlippageTolerance] = useState<0.1 | 0.5 | 1.0>(0.5);
  const [simulateDeclineMode, setSimulateDeclineMode] = useState(false);

  // Initialize selections
  useEffect(() => {
    if (availableAssets.length >= 2 && (!sourceAsset || !targetAsset)) {
      if (initialPair) {
        const foundFrom = availableAssets.find(a => a.symbol.toLowerCase() === initialPair.from.toLowerCase() || a.id.toLowerCase() === initialPair.from.toLowerCase());
        const foundTo = availableAssets.find(a => a.symbol.toLowerCase() === initialPair.to.toLowerCase() || a.id.toLowerCase() === initialPair.to.toLowerCase());
        if (foundFrom && foundTo) {
          setSourceAsset(foundFrom);
          setTargetAsset(foundTo);
          return;
        }
      }
      const bank = availableAssets.find(a => a.type === 'BANK') || availableAssets[0];
      const crypto = availableAssets.find(a => a.type === 'CRYPTO') || availableAssets[1];
      setSourceAsset(bank);
      setTargetAsset(crypto);
    }
  }, [availableAssets, initialPair]);

  // Price calculations
  const getAssetPriceUSD = (asset: TradeAsset): number => {
    if (asset.symbol === 'BTC') {
      const r = rates['BTC'];
      return r && r > 0 ? 1 / r : 64230.50;
    }
    if (asset.symbol === 'ETH') {
      const r = rates['ETH'];
      return r && r > 0 ? 1 / r : 3450.25;
    }
    if (asset.symbol === 'SOL') {
      const r = rates['SOL'];
      return r && r > 0 ? 1 / r : 145.80;
    }
    const r = rates[asset.symbol];
    if (r && r > 0) return 1 / r;
    return 1; // 1 USD
  };

  const sourcePrice = sourceAsset ? getAssetPriceUSD(sourceAsset) : 1;
  const targetPrice = targetAsset ? getAssetPriceUSD(targetAsset) : 1;

  // Rate: 1 Source = X Target
  const exchangeRate = sourcePrice / targetPrice;
  const inverseRate = 1 / exchangeRate;

  const numericAmount = parseFloat(amount) || 0;
  const estimatedReceive = numericAmount * exchangeRate;

  // INCREASE AND DECREASE CONTROLS
  const handleIncrease = (increment: number) => {
    const current = parseFloat(amount) || 0;
    const next = Math.max(0, current + increment);
    const decimals = sourceAsset?.type === 'CRYPTO' ? 4 : 2;
    setAmount(next.toFixed(decimals));
  };

  const handleDecrease = (decrement: number) => {
    const current = parseFloat(amount) || 0;
    const next = Math.max(0, current - decrement);
    const decimals = sourceAsset?.type === 'CRYPTO' ? 4 : 2;
    setAmount(next.toFixed(decimals));
  };

  const handlePercentageSelect = (pct: number) => {
    if (!sourceAsset) return;
    const total = sourceAsset.balance * pct;
    const decimals = sourceAsset.type === 'CRYPTO' ? 4 : 2;
    setAmount(total.toFixed(decimals));
  };

  const handleToggleBuySell = () => {
    if (!sourceAsset || !targetAsset) return;
    const temp = sourceAsset;
    setSourceAsset(targetAsset);
    setTargetAsset(temp);
    setTradeMode(prev => prev === 'BUY' ? 'SELL' : 'BUY');
    setAmount('');
  };

  // Step 1: Click "Initiate Order"
  const handleReviewOrder = () => {
    if (!sourceAsset || !targetAsset) return;
    if (numericAmount <= 0) {
      alert('Please enter a valid amount to trade.');
      return;
    }
    if (numericAmount > sourceAsset.balance) {
      alert(`Insufficient funds. Your available ${sourceAsset.symbol} balance is ${sourceAsset.balance.toFixed(4)}.`);
      return;
    }
    setStep('pin');
  };

  // Step 2: PIN Submission & verify
  const handlePinSubmit = async () => {
    const email = db.getCurrentUserEmail();
    const isValid = await db.verifyPin(email, pin);
    if (!isValid) {
      alert('Invalid Security PIN. Please re-enter your 4-digit PIN.');
      setPin('');
      return;
    }
    setPin('');
    startOrderExecutionLifecycle();
  };

  // Step 3: Order Execution Lifecycle: Waiting -> Approved -> Pay Successfully OR Decline
  const startOrderExecutionLifecycle = () => {
    setStep('waiting');
    setWaitingProgress(15);
    setWaitingStatusText('Submitting order to First Pacific Institutional Matching Engine...');

    setTimeout(() => {
      setWaitingProgress(45);
      setWaitingStatusText('Querying Tier-1 Liquidity Providers (LPs) for best quote...');
    }, 1200);

    setTimeout(() => {
      setWaitingProgress(75);
      setWaitingStatusText('Verifying counterparty depth & regulatory clearance...');
    }, 2400);

    setTimeout(() => {
      // Check if decline simulation is triggered
      if (simulateDeclineMode) {
        setStep('decline');
        setDeclineReason('Slippage Exceeded: Market rate shifted by 1.48% during matching window, breaching your 0.50% limit. Zero funds debited.');
        if (addNotification) {
          addNotification(
            NotificationType.ALERT,
            "Trade Declined - Slippage Safeguard",
            `Your ${numericAmount} ${sourceAsset?.symbol} order was safely declined. No funds were debited from your account.`
          );
        }
        return;
      }

      // Transition to APPROVED
      setWaitingProgress(100);
      setWaitingStatusText('Order Approved! Rate guaranteed with zero slippage.');
      setStep('approved');

      // Proceed to settlement (Pay Successfully)
      setTimeout(() => {
        executeSettlement();
      }, 1600);
    }, 3600);
  };

  // Step 4: Pay Successfully and Settle
  const executeSettlement = async () => {
    if (!sourceAsset || !targetAsset) return;

    const generatedTxId = `FPB-FX-${Math.floor(100000 + Math.random() * 900000)}-${sourceAsset.symbol}${targetAsset.symbol}`;
    setSettledTxId(generatedTxId);

    // 1. External balances
    if (['paypal', 'cashapp', 'zelle'].includes(sourceAsset.id)) {
      setExternalBalances(prev => ({
        ...prev,
        [sourceAsset.id]: Math.max(0, prev[sourceAsset.id as keyof typeof prev] - numericAmount)
      }));
    }
    if (['paypal', 'cashapp', 'zelle'].includes(targetAsset.id)) {
      setExternalBalances(prev => ({
        ...prev,
        [targetAsset.id]: prev[targetAsset.id as keyof typeof prev] + estimatedReceive
      }));
    }

    // 2. onSwap callback to parent (updates accounts and cryptoHoldings)
    if (onSwap) {
      onSwap(sourceAsset.id, targetAsset.id, numericAmount, estimatedReceive, exchangeRate, targetAsset.symbol);
    }

    // 3. Move to Pay Successfully
    setStep('success');

    // 4. Dispatch Push Notification
    if (addNotification) {
      addNotification(
        NotificationType.TRANSACTION,
        "Trade Paid Successfully! ✅",
        `Exchanged ${numericAmount} ${sourceAsset.symbol} for ${estimatedReceive.toFixed(4)} ${targetAsset.symbol} at ${exchangeRate.toFixed(4)}. Reference: ${generatedTxId}`,
        'history' as any,
        {
          txId: generatedTxId,
          fromSymbol: sourceAsset.symbol,
          toSymbol: targetAsset.symbol,
          sendAmount: numericAmount,
          receiveAmount: estimatedReceive,
          timestamp: new Date()
        }
      );
    }
  };

  // Asset Selector Modal
  const AssetSelector = ({ type }: { type: 'source' | 'target' }) => (
    <div className="absolute inset-0 bg-[#0c121e]/95 backdrop-blur-md z-50 flex flex-col animate-fade-in p-4 rounded-3xl">
      <div className="p-4 border-b border-slate-800 flex justify-between items-center">
        <h3 className="font-bold text-white text-sm">
          Select {type === 'source' ? 'Source Asset (Selling)' : 'Target Asset (Receiving)'}
        </h3>
        <button 
          onClick={() => setIsSelectorOpen(null)} 
          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-full"
        >
          <ChevronDownIcon className="w-5 h-5 rotate-180" />
        </button>
      </div>

      <div className="p-2 space-y-2 overflow-y-auto flex-1 mt-2">
        {availableAssets.map(asset => {
          const isDisabled = type === 'target' && sourceAsset && asset.id === sourceAsset.id;
          if (isDisabled) return null;

          return (
            <button
              key={asset.id}
              onClick={() => {
                if (type === 'source') setSourceAsset(asset);
                else setTargetAsset(asset);
                setIsSelectorOpen(null);
              }}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 transition-all text-left group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                  {asset.domain ? (
                    <BrandLogo domain={asset.domain} name={asset.name} fallback={WalletIcon} className="w-5 h-5 object-contain" />
                  ) : (
                    asset.icon && <asset.icon className={`w-5 h-5 ${asset.color}`} />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">{asset.name}</p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider">{asset.type} • {asset.symbol}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-mono font-bold text-white">
                  {asset.balance.toLocaleString(undefined, { maximumFractionDigits: asset.type === 'CRYPTO' ? 4 : 2 })}
                </p>
                <p className="text-[10px] text-slate-400">Available</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  if (!sourceAsset || !targetAsset) {
    return (
      <div className="p-12 text-center text-slate-400 font-mono">
        <SparklesIcon className="w-8 h-8 mx-auto text-amber-400 animate-spin mb-2" />
        Connecting to Liquidity Router...
      </div>
    );
  }

  return (
    <div className="bg-[#0b101b] rounded-3xl border border-slate-800 shadow-2xl text-slate-100 overflow-hidden font-sans relative">
      {/* Overlays */}
      {isSelectorOpen && <AssetSelector type={isSelectorOpen} />}

      {/* HEADER WITH BUY / SELL MODE SWITCH */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-[#0f172a] to-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {/* BUY / SELL Switcher */}
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => {
                if (tradeMode !== 'BUY') handleToggleBuySell();
              }}
              className={`px-4 py-1.5 text-xs font-black uppercase tracking-wider rounded-lg transition-all ${
                tradeMode === 'BUY'
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Buy {targetAsset.symbol}
            </button>
            <button
              onClick={() => {
                if (tradeMode !== 'SELL') handleToggleBuySell();
              }}
              className={`px-4 py-1.5 text-xs font-black uppercase tracking-wider rounded-lg transition-all ${
                tradeMode === 'SELL'
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sell {sourceAsset.symbol}
            </button>
          </div>

          <span className="hidden sm:flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 px-2.5 py-1 rounded-xl">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Zero Spread Route
          </span>
        </div>

        {/* Live Bridge Rate */}
        <div className="flex items-center gap-2 text-right">
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Live Market Rate</span>
            <span className="text-xs font-mono font-bold text-white">
              1 {sourceAsset.symbol} = {exchangeRate.toLocaleString(undefined, { maximumFractionDigits: 6 })} {targetAsset.symbol}
            </span>
          </div>
        </div>
      </div>

      {/* BODY CONTENT BASED ON LIFECYCLE */}
      <div className="p-4 sm:p-5 space-y-4">
        {/* STEP 1: INPUT TRADE FORM */}
        {step === 'input' && (
          <div className="space-y-4">
            {/* SOURCE ASSET (PAY / SELL) */}
            <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 space-y-3 shadow-inner">
              <div className="flex justify-between items-center text-xs">
                <span className="font-extrabold uppercase tracking-wider text-slate-400">
                  {tradeMode === 'BUY' ? 'Pay With / Source' : 'Sell Asset'}
                </span>
                <span className="font-mono text-slate-400">
                  Balance: <strong className="text-white">{sourceAsset.balance.toLocaleString(undefined, { maximumFractionDigits: 4 })}</strong> {sourceAsset.symbol}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsSelectorOpen('source')}
                  className="flex items-center gap-2 bg-slate-800/90 hover:bg-slate-800 px-3 py-2.5 rounded-xl border border-slate-700 min-w-[140px] text-left transition-all"
                >
                  <div className="w-6 h-6 rounded-full flex items-center justify-center">
                    {sourceAsset.domain ? (
                      <BrandLogo domain={sourceAsset.domain} name={sourceAsset.name} fallback={WalletIcon} className="w-5 h-5 object-contain" />
                    ) : (
                      sourceAsset.icon && <sourceAsset.icon className={`w-5 h-5 ${sourceAsset.color}`} />
                    )}
                  </div>
                  <span className="text-sm font-bold text-white">{sourceAsset.symbol}</span>
                  <ChevronDownIcon className="w-4 h-4 text-slate-400 ml-auto" />
                </button>

                <div className="flex-1 relative">
                  <input
                    type="number"
                    step="any"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-transparent text-right text-3xl font-mono font-black text-white outline-none placeholder-slate-700"
                  />
                </div>
              </div>

              {/* INCREASE AND DECREASE CONTROLS */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                {/* Stepper Buttons (Decrease / Increase) */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase font-bold text-slate-500 mr-1">Adjust:</span>
                  <button
                    type="button"
                    onClick={() => handleDecrease(sourceAsset.type === 'CRYPTO' ? 0.01 : 10)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center gap-1 border border-slate-700 transition-all active:scale-95"
                    title={`Decrease by ${sourceAsset.type === 'CRYPTO' ? '0.01' : '$10'}`}
                  >
                    <MinusIcon className="w-3 h-3" />
                    {sourceAsset.type === 'CRYPTO' ? '0.01' : '10'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDecrease(sourceAsset.type === 'CRYPTO' ? 0.05 : 50)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center gap-1 border border-slate-700 transition-all active:scale-95"
                    title={`Decrease by ${sourceAsset.type === 'CRYPTO' ? '0.05' : '$50'}`}
                  >
                    <MinusIcon className="w-3 h-3" />
                    {sourceAsset.type === 'CRYPTO' ? '0.05' : '50'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleIncrease(sourceAsset.type === 'CRYPTO' ? 0.01 : 10)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-mono font-bold flex items-center gap-1 border border-slate-700 transition-all active:scale-95"
                    title={`Increase by ${sourceAsset.type === 'CRYPTO' ? '0.01' : '$10'}`}
                  >
                    <PlusIcon className="w-3 h-3" />
                    {sourceAsset.type === 'CRYPTO' ? '0.01' : '10'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleIncrease(sourceAsset.type === 'CRYPTO' ? 0.05 : 50)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-mono font-bold flex items-center gap-1 border border-slate-700 transition-all active:scale-95"
                    title={`Increase by ${sourceAsset.type === 'CRYPTO' ? '0.05' : '$50'}`}
                  >
                    <PlusIcon className="w-3 h-3" />
                    {sourceAsset.type === 'CRYPTO' ? '0.05' : '50'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleIncrease(sourceAsset.type === 'CRYPTO' ? 0.1 : 100)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-mono font-bold flex items-center gap-1 border border-slate-700 transition-all active:scale-95"
                    title={`Increase by ${sourceAsset.type === 'CRYPTO' ? '0.1' : '$100'}`}
                  >
                    <PlusIcon className="w-3 h-3" />
                    {sourceAsset.type === 'CRYPTO' ? '0.1' : '100'}
                  </button>
                </div>

                {/* Percentage distribution presets */}
                <div className="flex items-center gap-1">
                  {[0.25, 0.5, 0.75, 1.0].map(pct => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handlePercentageSelect(pct)}
                      className="px-2 py-1 text-[10px] font-bold bg-slate-800/80 hover:bg-amber-500/20 hover:text-amber-300 text-slate-300 rounded border border-slate-700/60 transition-colors"
                    >
                      {pct === 1.0 ? 'MAX' : `${pct * 100}%`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* FLIP ASSETS BUTTON */}
            <div className="flex justify-center -my-2 relative z-20">
              <button
                type="button"
                onClick={handleToggleBuySell}
                className="w-10 h-10 rounded-full bg-[#0b101b] border-2 border-slate-700 hover:border-amber-400 text-amber-400 flex items-center justify-center shadow-lg transition-all hover:rotate-180"
                title="Switch direction"
              >
                <ArrowsRightLeftIcon className="w-4 h-4 rotate-90" />
              </button>
            </div>

            {/* TARGET ASSET (RECEIVE / BUY) */}
            <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 space-y-3 shadow-inner">
              <div className="flex justify-between items-center text-xs">
                <span className="font-extrabold uppercase tracking-wider text-slate-400">
                  {tradeMode === 'BUY' ? 'You Receive (Target)' : 'Deposit To'}
                </span>
                <span className="font-mono text-slate-400">
                  Balance: <strong className="text-white">{targetAsset.balance.toLocaleString(undefined, { maximumFractionDigits: 4 })}</strong> {targetAsset.symbol}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsSelectorOpen('target')}
                  className="flex items-center gap-2 bg-slate-800/90 hover:bg-slate-800 px-3 py-2.5 rounded-xl border border-slate-700 min-w-[140px] text-left transition-all"
                >
                  <div className="w-6 h-6 rounded-full flex items-center justify-center">
                    {targetAsset.domain ? (
                      <BrandLogo domain={targetAsset.domain} name={targetAsset.name} fallback={WalletIcon} className="w-5 h-5 object-contain" />
                    ) : (
                      targetAsset.icon && <targetAsset.icon className={`w-5 h-5 ${targetAsset.color}`} />
                    )}
                  </div>
                  <span className="text-sm font-bold text-white">{targetAsset.symbol}</span>
                  <ChevronDownIcon className="w-4 h-4 text-slate-400 ml-auto" />
                </button>

                <div className="flex-1 text-right">
                  <p className="text-3xl font-mono font-black text-emerald-400">
                    {numericAmount > 0 
                      ? estimatedReceive.toLocaleString(undefined, { maximumFractionDigits: targetAsset.type === 'CRYPTO' ? 6 : 2 })
                      : '0.00'}
                  </p>
                </div>
              </div>
            </div>

            {/* EXECUTION DETAILS & SIMULATION OPTIONS */}
            <div className="bg-slate-950/70 rounded-2xl p-3.5 border border-slate-800/90 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Execution Route</span>
                <span className="text-white font-mono flex items-center gap-1">
                  <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-400" /> Tier-1 Direct Liquidity Match
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">Slippage Tolerance</span>
                <div className="flex gap-1.5">
                  {[0.1, 0.5, 1.0].map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSlippageTolerance(s as any)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all ${
                        slippageTolerance === s 
                          ? 'bg-amber-500 text-slate-950' 
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {s}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Simulation outcome toggle (allows testing both Pay Successfully and Decline) */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Simulation Outcome Test:</span>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer text-slate-300">
                    <input
                      type="radio"
                      name="sim_mode"
                      checked={!simulateDeclineMode}
                      onChange={() => setSimulateDeclineMode(false)}
                      className="text-emerald-500"
                    />
                    Pay Successfully
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer text-rose-300">
                    <input
                      type="radio"
                      name="sim_mode"
                      checked={simulateDeclineMode}
                      onChange={() => setSimulateDeclineMode(true)}
                      className="text-rose-500"
                    />
                    Decline (Volatility)
                  </label>
                </div>
              </div>
            </div>

            {/* ACTION BUTTON */}
            <button
              type="button"
              onClick={handleReviewOrder}
              disabled={numericAmount <= 0}
              className="w-full py-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm uppercase tracking-widest rounded-2xl shadow-xl shadow-amber-500/20 transition-all active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <ShieldCheckIcon className="w-5 h-5" />
              Authorize & Execute Trade
            </button>
          </div>
        )}

        {/* STEP 2: PIN AUTHORIZATION */}
        {step === 'pin' && (
          <div className="py-8 flex flex-col items-center justify-center space-y-6 animate-fade-in text-center">
            <div className="w-16 h-16 bg-slate-900 rounded-3xl border border-slate-800 flex items-center justify-center shadow-xl text-amber-400">
              <LockClosedIcon className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-black text-white">Authorize Trade Execution</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Enter your 4-digit Transaction PIN to lock the rate of 1 {sourceAsset.symbol} = {exchangeRate.toFixed(4)} {targetAsset.symbol}.
              </p>
            </div>

            <input
              type="password"
              value={pin}
              onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-2xl text-center text-4xl text-white tracking-[0.8em] py-3.5 px-6 w-60 outline-none font-mono shadow-inner"
              placeholder="••••"
              autoFocus
              maxLength={4}
            />

            <div className="flex gap-3 w-full max-w-xs">
              <button
                type="button"
                onClick={() => setStep('input')}
                className="flex-1 py-3 text-xs font-bold text-slate-400 hover:text-white bg-slate-900 rounded-xl border border-slate-800 transition-all"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handlePinSubmit}
                disabled={pin.length !== 4}
                className="flex-1 py-3 text-xs font-black uppercase tracking-wider bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl shadow-lg disabled:opacity-50 transition-all"
              >
                Confirm PIN
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: WAITING FOR APPROVAL */}
        {step === 'waiting' && (
          <div className="py-8 flex flex-col items-center justify-center space-y-6 animate-fade-in text-center">
            <div className="relative w-28 h-28">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="56" cy="56" r="48" stroke="currentColor" strokeWidth="6" fill="none" className="text-slate-800" />
                <circle
                  cx="56"
                  cy="56"
                  r="48"
                  stroke="currentColor"
                  strokeWidth="6"
                  fill="none"
                  className="text-amber-400 transition-all duration-300"
                  strokeDasharray={301.6}
                  strokeDashoffset={301.6 - (301.6 * waitingProgress) / 100}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <ClockIcon className="w-7 h-7 text-amber-400 animate-spin" />
                <span className="text-xs font-mono font-bold text-white mt-1">{waitingProgress}%</span>
              </div>
            </div>

            <div>
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                ⏳ WAITING FOR APPROVAL & LIQUIDITY LOCK
              </span>
              <h3 className="text-base font-black text-white mt-2">Routing Order to LP Pool...</h3>
              <p className="text-xs font-mono text-amber-300/90 mt-1 max-w-sm px-4">
                {waitingStatusText}
              </p>
            </div>

            <div className="w-full max-w-sm bg-slate-950/80 rounded-xl p-3 border border-slate-800 text-left font-mono text-[11px] text-slate-400 space-y-1">
              <p className="flex justify-between">
                <span>Pair:</span> <strong className="text-white">{sourceAsset.symbol} → {targetAsset.symbol}</strong>
              </p>
              <p className="flex justify-between">
                <span>Amount:</span> <strong className="text-white">{numericAmount} {sourceAsset.symbol}</strong>
              </p>
              <p className="flex justify-between">
                <span>Quote Locked:</span> <strong className="text-emerald-400">~{estimatedReceive.toFixed(4)} {targetAsset.symbol}</strong>
              </p>
            </div>
          </div>
        )}

        {/* STEP 4: APPROVED STATE */}
        {step === 'approved' && (
          <div className="py-8 flex flex-col items-center justify-center space-y-6 animate-fade-in text-center">
            <div className="w-20 h-20 bg-emerald-500/20 rounded-full border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-xl">
              <CheckCircleIcon className="w-10 h-10" />
            </div>

            <div>
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                ✓ ORDER APPROVED
              </span>
              <h3 className="text-xl font-black text-white mt-2">Execution Cleared</h3>
              <p className="text-xs text-slate-300 mt-1">
                Matching complete at 0.00% slippage. Finalizing settlement...
              </p>
            </div>
          </div>
        )}

        {/* STEP 5A: PAY SUCCESSFULLY */}
        {step === 'success' && (
          <div className="py-6 flex flex-col items-center justify-center space-y-5 animate-fade-in-up text-center">
            <div className="w-20 h-20 bg-emerald-500 rounded-3xl flex items-center justify-center text-slate-950 shadow-2xl shadow-emerald-500/30">
              <CheckCircleIcon className="w-12 h-12 stroke-[2.5]" />
            </div>

            <div>
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                PAID SUCCESSFULLY
              </span>
              <h3 className="text-2xl font-black text-white mt-2">Trade Settled</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Funds have been converted and credited directly to your destination asset.
              </p>
            </div>

            {/* Receipt Card */}
            <div className="w-full bg-slate-900/90 rounded-2xl p-4 border border-slate-800 text-left space-y-2.5 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <span className="text-slate-400">Total Paid</span>
                <span className="font-mono font-black text-white text-sm">
                  {numericAmount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {sourceAsset.symbol}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <span className="text-slate-400">Received (Net)</span>
                <span className="font-mono font-black text-emerald-400 text-sm">
                  +{estimatedReceive.toLocaleString(undefined, { maximumFractionDigits: 6 })} {targetAsset.symbol}
                </span>
              </div>

              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">Execution Rate</span>
                <span className="font-mono text-slate-300">
                  1 {sourceAsset.symbol} = {exchangeRate.toFixed(6)} {targetAsset.symbol}
                </span>
              </div>

              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">Reference ID</span>
                <span className="font-mono text-amber-300 font-bold">{settledTxId}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 w-full">
              <button
                type="button"
                onClick={() => {
                  setStep('input');
                  setAmount('');
                }}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-all"
              >
                New Trade
              </button>

              {onSwitchToAlerts && (
                <button
                  type="button"
                  onClick={() => onSwitchToAlerts(sourceAsset.symbol, targetAsset.symbol)}
                  className="flex-1 py-3 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5"
                >
                  <BellIcon className="w-3.5 h-3.5" />
                  Set Alert For This Pair
                </button>
              )}

              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="py-3 px-5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl transition-all"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 5B: DECLINE STATE */}
        {step === 'decline' && (
          <div className="py-6 flex flex-col items-center justify-center space-y-5 animate-fade-in-up text-center">
            <div className="w-20 h-20 bg-rose-500/20 border border-rose-500/50 rounded-3xl flex items-center justify-center text-rose-400 shadow-xl">
              <XCircleIcon className="w-12 h-12 stroke-[2.5]" />
            </div>

            <div>
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-400 border border-rose-500/30">
                TRADE DECLINED
              </span>
              <h3 className="text-2xl font-black text-white mt-2">Order Not Executed</h3>
              <p className="text-xs text-rose-300 mt-1 max-w-sm">
                {declineReason}
              </p>
            </div>

            {/* Reassurance Card */}
            <div className="w-full bg-slate-900/90 rounded-2xl p-4 border border-slate-800 text-left space-y-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <ShieldCheckIcon className="w-4 h-4" /> Funds Protected
              </div>
              <p className="text-slate-400 text-[11px]">
                Zero funds were deducted. Your balance of <strong className="text-white">{sourceAsset.balance.toFixed(4)} {sourceAsset.symbol}</strong> remains safely in your account.
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={() => {
                  setSimulateDeclineMode(false);
                  setStep('input');
                }}
                className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl transition-all"
              >
                Retry Trade (Fresh Rate)
              </button>
              <button
                type="button"
                onClick={() => setStep('input')}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all"
              >
                Back to Order
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
