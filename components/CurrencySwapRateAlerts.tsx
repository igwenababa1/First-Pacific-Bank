import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useCurrency } from '../contexts/CurrencyContext';
import { EXCHANGE_RATES, CURRENCIES_LIST } from './constants';
import { NotificationType } from '../types';
import { getFlagUrl } from '../utils/flags';
import { priceTrackerService, PriceTrackingAlert } from '../services/priceTrackerService';
import { 
  BellIcon, 
  PlusIcon, 
  TrashIcon, 
  ArrowPathIcon, 
  TrendingUpIcon, 
  AlertTriangleIcon, 
  CheckCircleIcon, 
  ClockIcon, 
  ShieldCheckIcon, 
  ArrowsRightLeftIcon,
  SparklesIcon
} from './Icons';

export type RateAlert = PriceTrackingAlert;

interface CurrencySwapRateAlertsProps {
  onSelectPairForTrade?: (from: string, to: string) => void;
  addNotification?: (type: NotificationType, title: string, message: string, linkTo?: any, metadata?: any) => void;
  initialPair?: { from: string; to: string } | null;
}

const STORAGE_KEY = 'fpb_currency_swap_rate_alerts';

const POPULAR_PAIRS = [
  { from: 'EUR', to: 'USD', name: 'Euro / US Dollar', flagFrom: 'eu', flagTo: 'us' },
  { from: 'GBP', to: 'USD', name: 'British Pound / US Dollar', flagFrom: 'gb', flagTo: 'us' },
  { from: 'USD', to: 'JPY', name: 'US Dollar / Japanese Yen', flagFrom: 'us', flagTo: 'jp' },
  { from: 'USD', to: 'CAD', name: 'US Dollar / Canadian Dollar', flagFrom: 'us', flagTo: 'ca' },
  { from: 'USD', to: 'CHF', name: 'US Dollar / Swiss Franc', flagFrom: 'us', flagTo: 'ch' },
  { from: 'BTC', to: 'USD', name: 'Bitcoin / US Dollar', flagFrom: 'btc', flagTo: 'us' },
  { from: 'ETH', to: 'USD', name: 'Ethereum / US Dollar', flagFrom: 'eth', flagTo: 'us' },
  { from: 'SOL', to: 'USD', name: 'Solana / US Dollar', flagFrom: 'sol', flagTo: 'us' },
];

export const CurrencySwapRateAlerts: React.FC<CurrencySwapRateAlertsProps> = ({ 
  onSelectPairForTrade,
  addNotification,
  initialPair
}) => {
  const { rates } = useCurrency();

  // Simulated live market jitter to simulate real ticking Forex feed
  const [liveTicks, setLiveTicks] = useState<Record<string, number>>({});
  const [lastTickTime, setLastTickTime] = useState<Date>(new Date());
  const [browserPermission, setBrowserPermission] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );

  // Available currencies list
  const availableCurrencies = useMemo(() => {
    const list = CURRENCIES_LIST || [];
    const priority = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'CHF', 'AUD', 'NZD', 'SGD', 'HKD', 'CNY', 'INR', 'AED', 'SAR', 'ZAR', 'BRL', 'MXN', 'BTC', 'ETH', 'SOL', 'XRP', 'USDT'];
    const seen = new Set<string>();
    const sorted: { code: string; name: string }[] = [];

    priority.forEach(code => {
      const found = list.find(c => c.code === code);
      if (found && !seen.has(code)) {
        seen.add(code);
        sorted.push({ code: found.code, name: found.name });
      }
    });

    list.forEach(c => {
      if (!seen.has(c.code)) {
        seen.add(c.code);
        sorted.push({ code: c.code, name: c.name });
      }
    });

    return sorted;
  }, []);

  // Form State
  const [selectedFrom, setSelectedFrom] = useState(initialPair?.from || 'EUR');
  const [selectedTo, setSelectedTo] = useState(initialPair?.to || 'USD');
  const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [targetRateInput, setTargetRateInput] = useState('');
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [notifyBrowser, setNotifyBrowser] = useState(true);
  const [notifySound, setNotifySound] = useState(true);

  // Synchronize initial pair if provided from Converter or Trade view
  useEffect(() => {
    if (initialPair?.from && initialPair?.to) {
      setSelectedFrom(initialPair.from);
      setSelectedTo(initialPair.to);
    }
  }, [initialPair]);

  // Alert State from centralized service
  const [alerts, setAlerts] = useState<RateAlert[]>(() => {
    return priceTrackerService.getAlerts();
  });

  // Subscribe to service updates
  useEffect(() => {
    const unsubscribe = priceTrackerService.subscribe(updated => {
      setAlerts(updated);
    });
    return unsubscribe;
  }, []);

  // Persist alerts
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
    } catch (e) {
      console.warn('Failed to save alerts to storage:', e);
    }
  }, [alerts]);

  // Audio chime generator
  const playAlertChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const playNote = (freq: number, start: number, dur: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + start);
          gain.gain.setValueAtTime(0, now + start);
          gain.gain.linearRampToValueAtTime(0.25, now + start + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + start);
          osc.stop(now + start + dur);
        };
        // Harmonic alert chime
        playNote(880, 0, 0.4);      // A5
        playNote(1108.73, 0.12, 0.4); // C#6
        playNote(1318.51, 0.24, 0.6); // E6
      }
    } catch (err) {
      console.warn('Audio chime error:', err);
    }
  }, []);

  // Native Web Push Notification sender
  const dispatchBrowserPush = useCallback((title: string, body: string) => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          new Notification(title, {
            body,
            icon: 'https://assets.coincap.io/assets/icons/btc@2x.png',
            tag: `rate-alert-${Date.now()}`
          });
        } catch (e) {
          console.warn('Browser push error:', e);
        }
      }
    }
  }, []);

  // Calculate live market rate for any pair
  const getLiveRate = useCallback((from: string, to: string) => {
    const pairKey = `${from}_${to}`;
    const jitter = liveTicks[pairKey] || 0;

    let baseUSDFrom = 1;
    let baseUSDTo = 1;

    // Crypto handling
    if (from === 'BTC') baseUSDFrom = 1 / (rates['BTC'] || 0.000015);
    else if (from === 'ETH') baseUSDFrom = 1 / (rates['ETH'] || 0.00029);
    else if (from === 'SOL') baseUSDFrom = 145.80;
    else {
      const r = rates[from] || EXCHANGE_RATES[from] || 1;
      baseUSDFrom = 1 / r;
    }

    if (to === 'BTC') baseUSDTo = 1 / (rates['BTC'] || 0.000015);
    else if (to === 'ETH') baseUSDTo = 1 / (rates['ETH'] || 0.00029);
    else if (to === 'SOL') baseUSDTo = 145.80;
    else {
      const r = rates[to] || EXCHANGE_RATES[to] || 1;
      baseUSDTo = 1 / r;
    }

    const calculated = baseUSDFrom / baseUSDTo;
    const finalRate = calculated * (1 + jitter);
    return Math.max(0.000001, finalRate);
  }, [rates, liveTicks]);

  // Current rate for the selected form pair
  const currentFormRate = useMemo(() => {
    return getLiveRate(selectedFrom, selectedTo);
  }, [getLiveRate, selectedFrom, selectedTo]);

  // Set default target rate when pair changes
  useEffect(() => {
    const rate = getLiveRate(selectedFrom, selectedTo);
    const multiplier = condition === 'ABOVE' ? 1.015 : 0.985;
    const initialTarget = rate * multiplier;
    const decimals = rate > 100 ? 2 : rate > 1 ? 4 : 6;
    setTargetRateInput(initialTarget.toFixed(decimals));
  }, [selectedFrom, selectedTo, condition, getLiveRate]);

  // Request browser notification permission
  const handleRequestPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const res = await Notification.requestPermission();
        setBrowserPermission(res);
        if (res === 'granted') {
          dispatchBrowserPush(
            "🔔 Push Notifications Activated!",
            "First Pacific Bank will alert you instantly when exchange rates hit your threshold."
          );
        }
      } catch (err) {
        console.warn('Permission request error:', err);
      }
    }
  };

  // Real-time market tick generator
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveTicks(prev => {
        const next: Record<string, number> = { ...prev };
        POPULAR_PAIRS.forEach(p => {
          const key = `${p.from}_${p.to}`;
          // Micro fluctuations (-0.08% to +0.08%)
          const delta = (Math.random() - 0.5) * 0.0016;
          next[key] = (next[key] || 0) + delta;
          // Boundary damping
          if (Math.abs(next[key]) > 0.02) {
            next[key] *= 0.5;
          }
        });
        return next;
      });
      setLastTickTime(new Date());
    }, 3500);

    return () => clearInterval(interval);
  }, []);

  // Continuous Alert Monitor: Check if live rate meets threshold
  useEffect(() => {
    alerts.forEach(alert => {
      if (!alert.isActive || alert.isTriggered) return;

      const current = getLiveRate(alert.fromCurrency, alert.toCurrency);
      const isBreached = 
        alert.condition === 'ABOVE' 
          ? current >= alert.targetRate 
          : current <= alert.targetRate;

      if (isBreached) {
        triggerAlertNotification(alert, current);
      }
    });
  }, [alerts, getLiveRate]);

  // Trigger alert execution & notifications
  const triggerAlertNotification = (alert: RateAlert, currentPrice: number) => {
    // 1. Mark as triggered in state
    setAlerts(prev => prev.map(a => 
      a.id === alert.id 
        ? { ...a, isTriggered: true, triggeredAt: new Date().toISOString() } 
        : a
    ));

    const decimals = currentPrice > 100 ? 2 : 4;
    const formattedCurrent = currentPrice.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const formattedTarget = alert.targetRate.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    
    const title = `🎯 Currency Swap Rate Alert: ${alert.fromCurrency}/${alert.toCurrency}`;
    const message = `Exchange rate reached ${formattedCurrent} (Threshold: ${alert.condition === 'ABOVE' ? '≥' : '≤'} ${formattedTarget}). Ready for execution.`;

    // 2. Sound
    if (alert.notifySound) {
      playAlertChime();
    }

    // 3. Browser Push
    if (alert.notifyBrowser) {
      dispatchBrowserPush(title, message);
    }

    // 4. In-App Push Notification
    if (alert.notifyInApp && addNotification) {
      addNotification(
        NotificationType.ALERT,
        title,
        message,
        'crypto' as any,
        {
          isRateAlert: true,
          fromCurrency: alert.fromCurrency,
          toCurrency: alert.toCurrency,
          rate: currentPrice,
          timestamp: new Date()
        }
      );
    }
  };

  // Immediate manual test trigger simulation
  const handleSimulateTrigger = (alertId: string) => {
    priceTrackerService.simulateAlertTrigger(alertId, (alert, currentPrice) => {
      triggerAlertNotification(alert, currentPrice);
    });
  };

  // Create alert handler
  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTarget = parseFloat(targetRateInput);
    if (!parsedTarget || parsedTarget <= 0) return;

    const newAlert = priceTrackerService.addAlert({
      fromCurrency: selectedFrom,
      toCurrency: selectedTo,
      targetRate: parsedTarget,
      condition,
      createdRate: currentFormRate,
      notifyInApp,
      notifyBrowser,
      notifySound,
      notes: `Target rate for ${selectedFrom}/${selectedTo}`
    });

    // Send confirmation toast
    if (addNotification) {
      addNotification(
        NotificationType.ALERT,
        "Price Tracking Active",
        `Monitoring ${selectedFrom}/${selectedTo} for target exchange rate ${condition === 'ABOVE' ? '≥' : '≤'} ${parsedTarget.toFixed(4)}. You will be notified instantly when reached.`
      );
    }
  };

  const handleToggleActive = (id: string) => {
    priceTrackerService.toggleAlert(id);
  };

  const handleDeleteAlert = (id: string) => {
    priceTrackerService.deleteAlert(id);
  };

  // Quick Preset Helper
  const applyPresetDelta = (pct: number) => {
    const newTarget = currentFormRate * (1 + pct / 100);
    const decimals = currentFormRate > 100 ? 2 : currentFormRate > 1 ? 4 : 6;
    setTargetRateInput(newTarget.toFixed(decimals));
    if (pct > 0) setCondition('ABOVE');
    else setCondition('BELOW');
  };

  return (
    <div className="bg-[#0b101b] rounded-3xl border border-slate-800 shadow-2xl text-slate-100 overflow-hidden font-sans">
      {/* Top Banner & Live Status */}
      <div className="p-5 bg-gradient-to-r from-slate-900 via-[#0f172a] to-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
            <BellIcon className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black tracking-tight text-white">Currency Swap Rate Alert</h3>
              <span className="px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span> Live Real-time Engine
              </span>
            </div>
            <p className="text-xs text-slate-400">Push Notification triggered instantly when target threshold is reached</p>
          </div>
        </div>

        {/* Web Push Notification Permission Indicator */}
        <div className="flex items-center gap-2">
          {browserPermission !== 'granted' ? (
            <button
              onClick={handleRequestPermission}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-sm"
              title="Enable native desktop / mobile push notifications"
            >
              <BellIcon className="w-3.5 h-3.5" />
              Enable System Push
            </button>
          ) : (
            <span className="px-2.5 py-1 bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 text-[11px] font-semibold rounded-xl flex items-center gap-1">
              <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-400" /> System Push Ready
            </span>
          )}
        </div>
      </div>

      <div className="p-5 space-y-6">
        {/* CREATE ALERT CARD */}
        <form onSubmit={handleCreateAlert} className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800/90 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold tracking-wider uppercase text-slate-300 flex items-center gap-2">
              <SparklesIcon className="w-3.5 h-3.5 text-amber-400" /> Set Exchange Rate Trigger
            </span>
            <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
              <ClockIcon className="w-3 h-3 text-slate-500" />
              Tick: {lastTickTime.toLocaleTimeString()}
            </span>
          </div>

          {/* Quick Popular Pair Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {POPULAR_PAIRS.slice(0, 4).map(p => {
              const isSelected = selectedFrom === p.from && selectedTo === p.to;
              const liveRate = getLiveRate(p.from, p.to);
              const decimals = liveRate > 100 ? 2 : 4;

              return (
                <button
                  key={`${p.from}-${p.to}`}
                  type="button"
                  onClick={() => {
                    setSelectedFrom(p.from);
                    setSelectedTo(p.to);
                  }}
                  className={`p-2 rounded-xl text-left border transition-all ${
                    isSelected 
                      ? 'bg-amber-500/15 border-amber-500/50 shadow-md shadow-amber-500/10' 
                      : 'bg-slate-800/50 border-slate-700/60 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">{p.from}/{p.to}</span>
                    <div className="flex -space-x-1">
                      <img src={getFlagUrl(p.flagFrom)} alt={p.from} className="w-3.5 h-3.5 rounded-full object-cover border border-slate-900" />
                      <img src={getFlagUrl(p.flagTo)} alt={p.to} className="w-3.5 h-3.5 rounded-full object-cover border border-slate-900" />
                    </div>
                  </div>
                  <p className="text-[11px] font-mono font-bold text-slate-300">
                    {liveRate.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Custom Pair & Condition Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Base Currency</label>
              <select
                value={selectedFrom}
                onChange={e => setSelectedFrom(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none focus:border-amber-400"
              >
                {availableCurrencies.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Quote Currency</label>
              <select
                value={selectedTo}
                onChange={e => setSelectedTo(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none focus:border-amber-400"
              >
                {availableCurrencies.filter(c => c.code !== selectedFrom).map(c => (
                  <option key={c.code} value={c.code}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Trigger Condition</label>
              <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => setCondition('ABOVE')}
                  className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all ${
                    condition === 'ABOVE' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ≥ Above
                </button>
                <button
                  type="button"
                  onClick={() => setCondition('BELOW')}
                  className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all ${
                    condition === 'BELOW' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ≤ Below
                </button>
              </div>
            </div>
          </div>

          {/* Current Live Rate & Target Rate Input */}
          <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Live Market Rate</span>
              <div className="flex items-center gap-2">
                <span className="text-lg font-mono font-black text-white">
                  1 {selectedFrom} = {currentFormRate.toLocaleString(undefined, { minimumFractionDigits: currentFormRate > 100 ? 2 : 4, maximumFractionDigits: 6 })} {selectedTo}
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              </div>
            </div>

            <div className="w-full sm:w-56">
              <label className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                Target Threshold ({condition === 'ABOVE' ? '≥' : '≤'})
              </label>
              <input
                type="number"
                step="any"
                value={targetRateInput}
                onChange={e => setTargetRateInput(e.target.value)}
                placeholder="0.00"
                className="w-full bg-slate-800/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-base font-mono font-bold text-amber-300 outline-none"
              />
            </div>
          </div>

          {/* Quick Delta Presets */}
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">Quick Presets From Live Rate:</span>
            <div className="flex flex-wrap gap-1.5">
              {[+0.5, +1.0, +2.0, +5.0].map(pct => (
                <button
                  key={`plus-${pct}`}
                  type="button"
                  onClick={() => applyPresetDelta(pct)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-800/60 text-emerald-300 text-xs font-mono font-bold transition-all"
                >
                  +{pct}% (High)
                </button>
              ))}
              {[-0.5, -1.0, -2.0, -5.0].map(pct => (
                <button
                  key={`minus-${pct}`}
                  type="button"
                  onClick={() => applyPresetDelta(pct)}
                  className="px-2.5 py-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 text-xs font-mono font-bold transition-all"
                >
                  {pct}% (Low)
                </button>
              ))}
            </div>
          </div>

          {/* Notification Channel Toggles */}
          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer select-none text-slate-300">
                <input
                  type="checkbox"
                  checked={notifyInApp}
                  onChange={e => setNotifyInApp(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-amber-500 focus:ring-0 bg-slate-800 border-slate-700"
                />
                In-App Toast
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer select-none text-slate-300">
                <input
                  type="checkbox"
                  checked={notifyBrowser}
                  onChange={e => setNotifyBrowser(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-amber-500 focus:ring-0 bg-slate-800 border-slate-700"
                />
                Push Notification
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer select-none text-slate-300">
                <input
                  type="checkbox"
                  checked={notifySound}
                  onChange={e => setNotifySound(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-amber-500 focus:ring-0 bg-slate-800 border-slate-700"
                />
                Audio Chime
              </label>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/20 transition-all active:scale-95 flex items-center gap-1.5"
            >
              <PlusIcon className="w-4 h-4" /> Save Rate Alert
            </button>
          </div>
        </form>

        {/* ACTIVE ALERTS LIST */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ShieldCheckIcon className="w-4 h-4 text-emerald-400" />
              Active Swap Monitors ({alerts.filter(a => a.isActive && !a.isTriggered).length})
            </h4>
            <span className="text-[11px] text-slate-400">Total configured: {alerts.length}</span>
          </div>

          {alerts.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/40 rounded-2xl border border-slate-800/80">
              <BellIcon className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-400">No active swap rate alerts</p>
              <p className="text-xs text-slate-400 mt-1">Configure your first threshold above to receive push alerts.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {alerts.map(alert => {
                const currentRate = getLiveRate(alert.fromCurrency, alert.toCurrency);
                const isHit = alert.condition === 'ABOVE' ? currentRate >= alert.targetRate : currentRate <= alert.targetRate;
                const distancePct = ((alert.targetRate - currentRate) / currentRate) * 100;
                const decimals = currentRate > 100 ? 2 : 4;

                return (
                  <div
                    key={alert.id}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      alert.isTriggered 
                        ? 'bg-amber-950/20 border-amber-500/50 shadow-lg shadow-amber-500/10'
                        : alert.isActive
                        ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                        : 'bg-slate-900/40 border-slate-800/50 opacity-60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {/* Pair & Status Info */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs">
                          {alert.fromCurrency}/{alert.toCurrency}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-white">
                              {alert.condition === 'ABOVE' ? '≥ Reach Above' : '≤ Drop Below'} {alert.targetRate.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
                            </span>
                            {alert.isTriggered ? (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500 text-slate-950 flex items-center gap-1">
                                <CheckCircleIcon className="w-3 h-3" /> Triggered
                              </span>
                            ) : alert.isActive ? (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Active
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-slate-800 text-slate-400">
                                Paused
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-mono text-slate-400 mt-0.5 flex items-center gap-2">
                            <span>Current: <strong className="text-slate-200">{currentRate.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</strong></span>
                            <span className="text-slate-600">•</span>
                            <span className={distancePct > 0 ? 'text-amber-400' : 'text-emerald-400'}>
                              Distance: {distancePct > 0 ? `+${distancePct.toFixed(2)}%` : `${distancePct.toFixed(2)}%`}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {/* Test Trigger Button */}
                        <button
                          type="button"
                          onClick={() => handleSimulateTrigger(alert.id)}
                          className="px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                          title="Simulate rate threshold breach and test real push notification"
                        >
                          <SparklesIcon className="w-3.5 h-3.5 text-amber-400" />
                          Test Push
                        </button>

                        {/* Trade Pair Button */}
                        {onSelectPairForTrade && (
                          <button
                            type="button"
                            onClick={() => onSelectPairForTrade(alert.fromCurrency, alert.toCurrency)}
                            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                            title="Open Trade with this pair preloaded"
                          >
                            <ArrowsRightLeftIcon className="w-3.5 h-3.5" />
                            Trade
                          </button>
                        )}

                        {/* Pause / Resume */}
                        <button
                          type="button"
                          onClick={() => handleToggleActive(alert.id)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all"
                          title={alert.isActive ? "Pause alert" : "Resume alert"}
                        >
                          <ArrowPathIcon className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => handleDeleteAlert(alert.id)}
                          className="p-1.5 bg-slate-800 hover:bg-rose-950/60 hover:text-rose-400 text-slate-400 rounded-xl transition-all"
                          title="Delete alert"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
