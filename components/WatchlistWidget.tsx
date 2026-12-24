import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Pin, 
  PinOff, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Search, 
  Sparkles, 
  ArrowUpRight, 
  ExternalLink, 
  SlidersHorizontal, 
  Check, 
  X, 
  Star,
  RefreshCw
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { CryptoAsset } from '../types';
import { RealisticCryptoCoin } from './RealisticCryptoCoin';
import { getFlagUrl } from '../utils/flags';

export interface WatchlistItem {
  id: string;
  symbol: string;
  name: string;
  type: 'CRYPTO' | 'FOREX';
  price: number;
  change24h: number;
  high24h?: number;
  low24h?: number;
  volume?: string;
  baseCurrency?: string;
  quoteCurrency?: string;
  flagCountryCode?: string;
  sparkline: number[];
}

const DEFAULT_WATCHLIST: WatchlistItem[] = [
  {
    id: 'crypto-btc',
    symbol: 'BTC/USD',
    name: 'Bitcoin',
    type: 'CRYPTO',
    price: 91420.50,
    change24h: 3.82,
    volume: '$42.8B',
    sparkline: [88200, 88900, 89500, 89100, 90300, 91100, 91420.50]
  },
  {
    id: 'crypto-eth',
    symbol: 'ETH/USD',
    name: 'Ethereum',
    type: 'CRYPTO',
    price: 3410.25,
    change24h: 4.15,
    volume: '$21.4B',
    sparkline: [3250, 3290, 3320, 3300, 3370, 3400, 3410.25]
  },
  {
    id: 'forex-eur-usd',
    symbol: 'EUR/USD',
    name: 'Euro / US Dollar',
    type: 'FOREX',
    price: 1.0842,
    change24h: 0.35,
    flagCountryCode: 'EU',
    volume: '$140.2B',
    sparkline: [1.0810, 1.0820, 1.0815, 1.0830, 1.0838, 1.0842]
  },
  {
    id: 'crypto-sol',
    symbol: 'SOL/USD',
    name: 'Solana',
    type: 'CRYPTO',
    price: 184.60,
    change24h: 7.92,
    volume: '$8.6B',
    sparkline: [168, 172, 175, 179, 181, 184.60]
  },
  {
    id: 'forex-gbp-usd',
    symbol: 'GBP/USD',
    name: 'British Pound / US Dollar',
    type: 'FOREX',
    price: 1.2985,
    change24h: -0.18,
    flagCountryCode: 'GB',
    volume: '$98.5B',
    sparkline: [1.3010, 1.3005, 1.2995, 1.2990, 1.2982, 1.2985]
  },
  {
    id: 'forex-usd-jpy',
    symbol: 'USD/JPY',
    name: 'US Dollar / Japanese Yen',
    type: 'FOREX',
    price: 152.45,
    change24h: 0.42,
    flagCountryCode: 'JP',
    volume: '$112.4B',
    sparkline: [151.80, 152.00, 152.15, 152.30, 152.40, 152.45]
  },
  {
    id: 'crypto-bnb',
    symbol: 'BNB/USD',
    name: 'BNB Chain',
    type: 'CRYPTO',
    price: 612.40,
    change24h: 2.10,
    volume: '$3.2B',
    sparkline: [598, 602, 606, 609, 611, 612.40]
  },
  {
    id: 'forex-aud-usd',
    symbol: 'AUD/USD',
    name: 'Australian Dollar / USD',
    type: 'FOREX',
    price: 0.6540,
    change24h: -0.45,
    flagCountryCode: 'AU',
    volume: '$54.1B',
    sparkline: [0.6575, 0.6568, 0.6555, 0.6548, 0.6540]
  }
];

const PINNED_STORAGE_KEY = 'fpb_dashboard_pinned_watchlist_v2';
const DEFAULT_PINNED_IDS = ['crypto-btc', 'crypto-eth', 'forex-eur-usd', 'crypto-sol'];

interface WatchlistWidgetProps {
  cryptoAssets?: CryptoAsset[];
  onOpenTradingTerminal?: (symbol?: string) => void;
  onOpenCurrencyConverter?: (from?: string, to?: string) => void;
}

export const WatchlistWidget: React.FC<WatchlistWidgetProps> = ({
  cryptoAssets = [],
  onOpenTradingTerminal,
  onOpenCurrencyConverter
}) => {
  const navigate = useNavigate();
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(PINNED_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // fallback
    }
    return DEFAULT_PINNED_IDS;
  });

  const [activeTab, setActiveTab] = useState<'PINNED' | 'ALL' | 'CRYPTO' | 'FOREX'>('PINNED');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [liveItems, setLiveItems] = useState<WatchlistItem[]>(DEFAULT_WATCHLIST);
  const [tickFlash, setTickFlash] = useState<{ [id: string]: 'UP' | 'DOWN' }>({});

  // Sync cryptoAssets prices into liveItems
  useEffect(() => {
    if (!cryptoAssets || cryptoAssets.length === 0) return;
    setLiveItems(prev => prev.map(item => {
      if (item.type === 'CRYPTO') {
        const cleanSym = item.symbol.split('/')[0].toUpperCase();
        const match = cryptoAssets.find(a => a.symbol.toUpperCase() === cleanSym);
        if (match) {
          const newPrice = match.price;
          const oldPrice = item.price;
          if (newPrice !== oldPrice) {
            setTickFlash(f => ({ ...f, [item.id]: newPrice > oldPrice ? 'UP' : 'DOWN' }));
            setTimeout(() => {
              setTickFlash(f => {
                const next = { ...f };
                delete next[item.id];
                return next;
              });
            }, 800);
          }
          return {
            ...item,
            price: match.price,
            change24h: match.change24h,
            sparkline: [...item.sparkline.slice(1), match.price]
          };
        }
      }
      return item;
    }));
  }, [cryptoAssets]);

  // Real-time subtle ticker pulse for FX & Crypto to emulate live institutional oracle feed
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveItems(prev => {
        // Pick one random item to tick subtly
        const randIdx = Math.floor(Math.random() * prev.length);
        return prev.map((item, idx) => {
          if (idx === randIdx) {
            const jitterPct = (Math.random() - 0.49) * 0.002;
            const newPrice = Number((item.price * (1 + jitterPct)).toFixed(item.type === 'FOREX' ? 4 : 2));
            const isUp = newPrice >= item.price;
            setTickFlash(f => ({ ...f, [item.id]: isUp ? 'UP' : 'DOWN' }));
            setTimeout(() => {
              setTickFlash(f => {
                const next = { ...f };
                delete next[item.id];
                return next;
              });
            }, 800);
            return {
              ...item,
              price: newPrice,
              sparkline: [...item.sparkline.slice(1), newPrice]
            };
          }
          return item;
        });
      });
    }, 2800);

    return () => clearInterval(interval);
  }, []);

  // Save pinned items to localStorage
  const togglePin = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setPinnedIds(prev => {
      let next: string[];
      if (prev.includes(id)) {
        next = prev.filter(item => item !== id);
      } else {
        next = [...prev, id];
      }
      localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const filteredItems = useMemo(() => {
    return liveItems.filter(item => {
      // Search query filter
      const matchesSearch = item.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            item.name.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      // Tab filter
      if (activeTab === 'PINNED') {
        return pinnedIds.includes(item.id);
      }
      if (activeTab === 'CRYPTO') {
        return item.type === 'CRYPTO';
      }
      if (activeTab === 'FOREX') {
        return item.type === 'FOREX';
      }
      return true; // 'ALL'
    });
  }, [liveItems, activeTab, pinnedIds, searchQuery]);

  const pinnedCount = pinnedIds.length;

  return (
    <div className="bank-widget-card bg-surface-card border border-stroke-DEFAULT rounded-[2.5rem] p-6 sm:p-8 h-full flex flex-col hover:border-stroke-medium transition-all duration-300 shadow-widget hover:shadow-widget-hover relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 relative z-10">
        <div>
          <div className="flex items-center gap-2 mb-1 text-xs font-mono text-emerald-700 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live Price Feed</span>
            <span aria-hidden="true" className="text-content-dim">·</span>
            <span className="text-content-muted">Real-Time Oracle</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-content-primary tracking-tight flex items-baseline gap-2.5">
            <span>Watchlist</span>
            <span className="text-xs font-mono font-medium text-content-muted">
              · {pinnedCount} Pinned
            </span>
          </h3>
        </div>

        {/* Filter Navigation Tabs */}
        <div className="bank-widget-panel flex items-center gap-1.5 p-1 bg-surface-panel rounded-xl border border-stroke-DEFAULT overflow-x-auto scrollbar-hide">
          <button
            onClick={() => setActiveTab('PINNED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              activeTab === 'PINNED'
                ? 'bg-emerald-500 text-slate-950 shadow-sm font-bold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <Pin className="w-3 h-3" />
            <span>Pinned ({pinnedCount})</span>
          </button>
          <button
            onClick={() => setActiveTab('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'ALL'
                ? 'bg-emerald-500 text-slate-950 shadow-sm font-bold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveTab('CRYPTO')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'CRYPTO'
                ? 'bg-emerald-500 text-slate-950 shadow-sm font-bold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Crypto
          </button>
          <button
            onClick={() => setActiveTab('FOREX')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'FOREX'
                ? 'bg-emerald-500 text-slate-950 shadow-sm font-bold'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            Forex Pairs
          </button>
        </div>
      </div>

      {/* Quick Search & Add Action */}
      <div className="flex items-center gap-2 mb-4 relative z-10">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-content-muted" />
          <input
            type="text"
            placeholder="Search crypto or forex pair (BTC, EUR/USD)..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="bank-widget-panel w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-surface-panel border border-stroke-DEFAULT text-content-primary placeholder-content-muted focus:outline-none focus:border-emerald-500 transition-all font-mono"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-content-muted hover:text-content-primary cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="bank-widget-panel px-3.5 py-2 bg-surface-panel hover:bg-surface-hover text-content-secondary hover:text-content-primary rounded-xl text-xs font-semibold border border-stroke-DEFAULT flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
          title="Manage & Pin Favorite Pairs"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-500" />
          <span className="hidden sm:inline">Add / Pin</span>
        </button>
      </div>

      {/* Watchlist Cards List */}
      <div className="space-y-2.5 flex-grow overflow-y-auto custom-scrollbar pr-1 relative z-10 min-h-[220px]">
        <AnimatePresence mode="popLayout">
          {filteredItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bank-widget-panel p-8 text-center rounded-2xl bg-surface-panel border border-dashed border-stroke-DEFAULT flex flex-col items-center justify-center space-y-3"
            >
              <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-500">
                <Pin className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-content-primary">
                  {activeTab === 'PINNED' ? 'No Pinned Pairs Yet' : 'No Matching Pairs Found'}
                </p>
                <p className="text-xs text-content-muted mt-1 max-w-xs">
                  {activeTab === 'PINNED'
                    ? 'Click the pin icon on any crypto or currency pair below to keep it prominently on your Dashboard.'
                    : 'Try clearing your search query or selecting a different tab.'}
                </p>
              </div>
              {activeTab === 'PINNED' && (
                <button
                  onClick={() => setActiveTab('ALL')}
                  className="px-4 py-2 bg-emerald-500 text-slate-950 text-xs font-bold rounded-xl shadow transition-all hover:bg-emerald-400 cursor-pointer"
                >
                  Browse All Assets
                </button>
              )}
            </motion.div>
          ) : (
            filteredItems.map((item, index) => {
              const isPinned = pinnedIds.includes(item.id);
              const flash = tickFlash[item.id];
              const isPositive = item.change24h >= 0;

              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.25, delay: index * 0.03 }}
                  whileHover={{ y: -2, scale: 1.008 }}
                  className={`group p-3.5 rounded-2xl border transition-all duration-300 flex items-center justify-between gap-3 relative overflow-hidden ${
                    flash === 'UP'
                      ? 'bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : flash === 'DOWN'
                      ? 'bg-rose-500/10 border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.2)]'
                      : isPinned
                      ? 'bank-widget-panel bg-surface-panel border-emerald-500/35 hover:border-emerald-500 shadow-panel'
                      : 'bank-watchlist-row bg-surface-card border-stroke-DEFAULT hover:border-stroke-medium'
                  }`}
                >
                  {/* Left: Asset Emblem & Info */}
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={(e) => togglePin(item.id, e)}
                      className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                        isPinned
                          ? 'text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20'
                          : 'text-content-muted hover:text-content-primary opacity-60 group-hover:opacity-100'
                      }`}
                      title={isPinned ? 'Unpin from Dashboard' : 'Pin to Dashboard for faster monitoring'}
                    >
                      <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-emerald-500 rotate-45' : ''}`} />
                    </button>

                    <div className="relative shrink-0">
                      {item.type === 'CRYPTO' ? (
                        <RealisticCryptoCoin symbol={item.symbol.split('/')[0]} size="sm" />
                      ) : (
                        <div className="w-8 h-8 rounded-xl bg-surface-panel border border-stroke-DEFAULT flex items-center justify-center font-mono font-bold text-[10px] text-content-secondary overflow-hidden shadow-inner">
                          {item.flagCountryCode ? (
                            <img
                              src={getFlagUrl(item.flagCountryCode)}
                              alt={item.symbol}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            item.symbol.slice(0, 3)
                          )}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-sm text-content-primary tracking-tight">
                          {item.symbol}
                        </span>
                        <span aria-hidden="true" className="text-content-dim text-xs">·</span>
                        <span className={`text-[10px] font-mono font-semibold ${
                          item.type === 'CRYPTO' ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
                        }`}>
                          {item.type}
                        </span>
                      </div>
                      <p className="text-[11px] text-content-muted truncate">
                        {item.name}
                      </p>
                    </div>
                  </div>

                  {/* Middle: Mini SVG Sparkline */}
                  <div className="hidden sm:block w-20 h-6 shrink-0 opacity-75 group-hover:opacity-100 transition-opacity">
                    <svg viewBox="0 0 100 30" className="w-full h-full overflow-visible" preserveAspectRatio="none">
                      {(() => {
                        const min = Math.min(...item.sparkline);
                        const max = Math.max(...item.sparkline);
                        const range = max - min || 1;
                        const points = item.sparkline
                          .map((val, idx) => {
                            const x = (idx / (item.sparkline.length - 1)) * 100;
                            const y = 30 - ((val - min) / range) * 26;
                            return `${x},${y}`;
                          })
                          .join(' ');
                        return (
                          <polyline
                            points={points}
                            fill="none"
                            stroke={isPositive ? '#10b981' : '#f43f5e'}
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        );
                      })()}
                    </svg>
                  </div>

                  {/* Right: Live Price, 24h Change & Action */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="font-mono font-bold text-sm text-content-primary tracking-tight tabular-nums">
                        {item.type === 'FOREX' ? (
                          item.price.toFixed(4)
                        ) : (
                          `$${item.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        )}
                      </div>
                      <div className={`text-[10px] font-mono font-bold flex items-center justify-end gap-0.5 tabular-nums ${
                        isPositive ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                      }`}>
                        {isPositive ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                        <span>{isPositive ? '+' : ''}{item.change24h.toFixed(2)}%</span>
                      </div>
                    </div>

                    {/* Quick Trade / Convert Action */}
                    {item.type === 'CRYPTO' ? (
                      <Link
                        to="/crypto"
                        className="bank-widget-panel p-2 rounded-xl bg-surface-panel text-content-secondary hover:text-emerald-500 hover:bg-emerald-500/10 border border-stroke-DEFAULT transition-colors"
                        title={`Trade ${item.symbol}`}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <button
                        onClick={() => {
                          if (onOpenCurrencyConverter) {
                            const [base, quote] = item.symbol.split('/');
                            onOpenCurrencyConverter(base, quote);
                          } else {
                            navigate('/transfers');
                          }
                        }}
                        className="bank-widget-panel p-2 rounded-xl bg-surface-panel text-content-secondary hover:text-emerald-500 hover:bg-emerald-500/10 border border-stroke-DEFAULT transition-colors cursor-pointer"
                        title={`Convert ${item.symbol}`}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Footer Navigation Link */}
      <div className="mt-4 pt-3 border-t border-stroke-DEFAULT flex items-center justify-between text-xs font-mono text-content-muted relative z-10">
        <span>Click pin icon to pin/unpin anytime</span>
        <Link
          to="/crypto"
          className="text-emerald-700 dark:text-emerald-400 hover:underline font-bold flex items-center gap-1 text-[11px]"
        >
          <span>All Trading Pairs</span>
          <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Add / Pin Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="bank-widget-card bg-surface-card border border-stroke-DEFAULT rounded-3xl p-6 max-w-lg w-full shadow-widget space-y-5">
            <div className="flex justify-between items-center pb-3 border-b border-stroke-DEFAULT">
              <div>
                <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold">Watchlist Customization</span>
                <h4 className="text-lg font-bold text-content-primary tracking-tight">
                  Pin Favorites to Dashboard
                </h4>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="bank-widget-panel p-2 rounded-xl bg-surface-panel text-content-muted hover:text-content-primary border border-stroke-DEFAULT cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-content-muted">
              Toggle any pair to pin or unpin from your top Dashboard monitoring panel:
            </p>

            <div className="max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {liveItems.map(item => {
                const isPinned = pinnedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => togglePin(item.id)}
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      isPinned
                        ? 'bg-emerald-500/10 border-emerald-500 shadow-sm'
                        : 'bank-widget-panel bg-surface-panel border-stroke-DEFAULT hover:border-stroke-medium'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isPinned ? 'bg-emerald-500 text-slate-950' : 'bg-surface-card border border-stroke-DEFAULT text-content-muted'}`}>
                        <Pin className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-content-primary">{item.symbol}</span>
                          <span aria-hidden="true" className="text-content-dim text-xs">·</span>
                          <span className="text-[10px] font-mono text-content-muted">
                            {item.type}
                          </span>
                        </div>
                        <p className="text-xs text-content-muted">{item.name}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono font-bold text-content-primary tabular-nums">
                        {item.type === 'FOREX' ? item.price.toFixed(4) : `$${item.price.toLocaleString()}`}
                      </span>
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono ${
                        isPinned
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-surface-card border border-stroke-DEFAULT text-content-secondary'
                      }`}>
                        {isPinned ? 'Pinned' : 'Pin'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-stroke-DEFAULT flex justify-end">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
