import React, { useState, useEffect } from 'react';
import { 
  X, 
  Globe2, 
  Clock, 
  Activity, 
  ShieldCheck, 
  TrendingUp, 
  Radio, 
  Server, 
  CheckCircle2, 
  ArrowUpRight,
  Zap
} from 'lucide-react';

interface MarketStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MarketSession {
  name: string;
  region: string;
  openUtcHour: number;
  closeUtcHour: number;
  timezone: string;
  status: 'OPEN' | 'CLOSED' | 'PRE-MARKET';
  currentVolume: string;
  localTime: string;
}

export const MarketStatusModal: React.FC<MarketStatusModalProps> = ({ isOpen, onClose }) => {
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [cryptoLatency, setCryptoLatency] = useState<number>(14);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      // Subtle realistic jitter in FIX engine ping
      setCryptoLatency(12 + Math.floor(Math.random() * 5));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!isOpen) return null;

  // Calculate realistic financial market statuses based on UTC
  const utcHour = currentTime.getUTCHours();
  const utcDay = currentTime.getUTCDay(); // 0 is Sun, 6 is Sat
  const isWeekend = utcDay === 0 || utcDay === 6;

  const nyseStatus: 'OPEN' | 'CLOSED' | 'PRE-MARKET' = isWeekend
    ? 'CLOSED'
    : utcHour >= 13 && utcHour < 14
    ? 'PRE-MARKET'
    : utcHour >= 14 && utcHour < 21
    ? 'OPEN'
    : 'CLOSED';

  const lseStatus: 'OPEN' | 'CLOSED' | 'PRE-MARKET' = isWeekend
    ? 'CLOSED'
    : utcHour >= 8 && utcHour < 16.5
    ? 'OPEN'
    : 'CLOSED';

  const tseStatus: 'OPEN' | 'CLOSED' | 'PRE-MARKET' = isWeekend
    ? 'CLOSED'
    : utcHour >= 0 && utcHour < 6
    ? 'OPEN'
    : 'CLOSED';

  const markets: MarketSession[] = [
    {
      name: 'New York (NYSE / NASDAQ)',
      region: 'North America',
      openUtcHour: 14.5,
      closeUtcHour: 21,
      timezone: 'EST / UTC-5',
      status: nyseStatus,
      currentVolume: '$42.8B USD',
      localTime: currentTime.toLocaleTimeString('en-US', { timeZone: 'America/New_York' }),
    },
    {
      name: 'London Stock Exchange (LSE)',
      region: 'Europe / UK',
      openUtcHour: 8,
      closeUtcHour: 16.5,
      timezone: 'GMT / UTC+0',
      status: lseStatus,
      currentVolume: '£18.4B GBP',
      localTime: currentTime.toLocaleTimeString('en-GB', { timeZone: 'Europe/London' }),
    },
    {
      name: 'Tokyo Stock Exchange (TSE)',
      region: 'Asia Pacific',
      openUtcHour: 0,
      closeUtcHour: 6,
      timezone: 'JST / UTC+9',
      status: tseStatus,
      currentVolume: '¥2.9T JPY',
      localTime: currentTime.toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo' }),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div 
        className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 text-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-zinc-800/80 flex items-center justify-between bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-zinc-800 rounded-xl border border-zinc-700/60">
              <Globe2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                Global Financial & Crypto Markets
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                Institutional market connectivity, clearing sessions & FIX 4.4 Engine status
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
          {/* 24/7 Global Crypto Infrastructure Banner */}
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span className="text-sm font-bold text-white">24/7 Crypto Settlement Engine</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">FIX Protocol 4.4</span>
              </div>
              <p className="text-xs text-zinc-400">
                Continuous order routing via Binance, Coinbase Institutional & Kraken Dark Pool.
              </p>
            </div>
            <div className="flex items-center gap-4 text-right shrink-0">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">Latency</p>
                <p className="text-sm font-mono font-bold text-emerald-400">{cryptoLatency}ms</p>
              </div>
              <div className="h-7 w-[1px] bg-zinc-800" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">Gas Base</p>
                <p className="text-sm font-mono font-bold text-white">14 Gwei</p>
              </div>
              <div className="h-7 w-[1px] bg-zinc-800" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">Uptime</p>
                <p className="text-sm font-mono font-bold text-emerald-400">99.998%</p>
              </div>
            </div>
          </div>

          {/* TradFi Stock Exchanges Status */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Traditional Financial Exchanges (Sovereign Equities & FX)
            </h3>
            <div className="space-y-2">
              {markets.map((m) => (
                <div 
                  key={m.name}
                  className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between hover:border-zinc-700 transition-colors"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{m.name}</span>
                      <span className="text-[11px] text-zinc-500">{m.region}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
                      <Clock className="w-3.5 h-3.5 text-zinc-500" />
                      <span>Local: {m.localTime}</span>
                      <span className="text-zinc-600">•</span>
                      <span>{m.timezone}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block">
                      <p className="text-[11px] text-zinc-500">24h Volume</p>
                      <p className="text-xs font-mono font-medium text-zinc-300">{m.currentVolume}</p>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono uppercase tracking-wider ${
                      m.status === 'OPEN'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : m.status === 'PRE-MARKET'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                    }`}>
                      {m.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Institutional Clearing Security Notice */}
          <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/60 flex items-center gap-3 text-xs text-zinc-400">
            <ShieldCheck className="w-5 h-5 text-zinc-300 shrink-0" />
            <span>
              All transactions cleared through First Pacific Institutional Depository are governed by strict ISO-20022 protocols and Fedwire / SWIFT RTGS compliance standards.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/30 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold rounded-xl transition-colors"
          >
            Close Window
          </button>
        </div>
      </div>
    </div>
  );
};
