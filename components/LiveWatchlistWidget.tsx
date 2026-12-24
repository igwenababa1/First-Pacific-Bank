import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Download,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { CryptoAsset } from '../types';
import {
  CoinCategory,
  fetchLiveCoinDetail,
  fetchLiveCryptoMarkets,
  formatCoinPrice,
  formatCompactUsd,
  formatSupply,
  getOfficialWebsiteFallback,
  LiveCoinDetail,
  LiveMarketCoin,
  readPinnedSymbols,
  seedCoinsFromAssets,
  writePinnedSymbols,
} from '../utils/cryptoMarkets';

export interface LiveWatchlistWidgetProps {
  cryptoAssets: CryptoAsset[];
  onCoinsSynced?: (coins: LiveMarketCoin[]) => void;
}

type WatchlistTab = 'all' | 'pinned' | 'layer1' | 'layer2' | 'defi' | 'stablecoin' | 'gainers' | 'losers';
type SortField = 'rank' | 'price' | 'change24h' | 'change7d' | 'volume24h' | 'marketCap';

const TABS: { id: WatchlistTab; label: string }[] = [
  { id: 'all', label: 'All Coins' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'layer1', label: 'Layer 1' },
  { id: 'layer2', label: 'Layer 2' },
  { id: 'defi', label: 'DeFi' },
  { id: 'stablecoin', label: 'Stablecoins' },
  { id: 'gainers', label: 'Gainers' },
  { id: 'losers', label: 'Losers' },
];

const DEFAULT_VISIBLE = 12;

const CoinAvatar: React.FC<{
  symbol: string;
  name: string;
  image?: string;
  size?: 'sm' | 'lg';
}> = ({ symbol, name, image, size = 'sm' }) => {
  const [failed, setFailed] = useState(false);
  const dim = size === 'lg' ? 'w-11 h-11 text-xs' : 'w-8 h-8 text-[10px]';

  useEffect(() => {
    setFailed(false);
  }, [image]);

  if (image && !failed) {
    return (
      <img
        src={image}
        alt={`${name} (${symbol}) logo`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`${dim} rounded-full object-contain bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 p-0.5 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dim} rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center font-mono font-semibold text-slate-700 dark:text-slate-200 shrink-0`}
      aria-hidden="true"
    >
      {symbol.slice(0, 3).toUpperCase()}
    </div>
  );
};

const Sparkline: React.FC<{ data: number[]; positive: boolean; height?: number; width?: number }> = ({
  data,
  positive,
  height = 28,
  width = 88,
}) => {
  if (!data || data.length < 2) {
    return (
      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
        —
      </span>
    );
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pad = 2;
  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPoints = `0,${height} ${points} ${width},${height}`;
  const stroke = positive ? '#059669' : '#e11d48';
  const fill = positive ? 'rgba(5,150,105,0.08)' : 'rgba(225,29,72,0.08)';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-full overflow-visible"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polygon points={areaPoints} fill={fill} />
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

function matchesCategory(coin: LiveMarketCoin, tab: WatchlistTab, pinnedSet: Set<string>): boolean {
  switch (tab) {
    case 'pinned':
      return pinnedSet.has(coin.symbol.toUpperCase());
    case 'layer1':
      return coin.category === 'Layer 1';
    case 'layer2':
      return coin.category === 'Layer 2';
    case 'defi':
      return coin.category === 'DeFi';
    case 'stablecoin':
      return coin.category === 'Stablecoin';
    case 'gainers':
      return coin.change24h > 0;
    case 'losers':
      return coin.change24h < 0;
    case 'all':
    default:
      return true;
  }
}

function getHostname(url?: string): string {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function csvEscape(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const LiveWatchlistWidget: React.FC<LiveWatchlistWidgetProps> = ({
  cryptoAssets,
  onCoinsSynced,
}) => {
  const navigate = useNavigate();
  const [coins, setCoins] = useState<LiveMarketCoin[]>(() => seedCoinsFromAssets(cryptoAssets));
  const [pinnedSymbols, setPinnedSymbols] = useState<string[]>(() => readPinnedSymbols());
  const [activeTab, setActiveTab] = useState<WatchlistTab>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('rank');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [visibleCount, setVisibleCount] = useState(DEFAULT_VISIBLE);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [source, setSource] = useState<string>('coingecko');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [selectedCoin, setSelectedCoin] = useState<LiveMarketCoin | null>(null);
  const [coinDetail, setCoinDetail] = useState<LiveCoinDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const mountedRef = useRef(true);
  const detailCacheRef = useRef<Map<string, LiveCoinDetail>>(new Map());
  const onCoinsSyncedRef = useRef(onCoinsSynced);

  useEffect(() => {
    onCoinsSyncedRef.current = onCoinsSynced;
  }, [onCoinsSynced]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadMarkets = useCallback(async (opts?: { isManual?: boolean; page?: number; append?: boolean }) => {
    const targetPage = opts?.page ?? 1;
    if (opts?.append) setIsLoadingMore(true);
    else if (opts?.isManual) setIsRefreshing(true);

    try {
      const result = await fetchLiveCryptoMarkets(targetPage, 100);
      if (!mountedRef.current) return;

      setCoins((prev) => {
        if (opts?.append) {
          const existing = new Map<string, LiveMarketCoin>();
          prev.forEach((c) => existing.set(c.id || c.symbol, c));
          result.coins.forEach((c) => existing.set(c.id || c.symbol, c));
          return Array.from(existing.values());
        }
        return result.coins;
      });
      setSource(result.source);
      setUpdatedAt(new Date(result.updatedAt));
      setCurrentPage(targetPage);
      setHasMorePages(result.hasMore);
      setErrorMessage(null);
      if (!opts?.append && onCoinsSyncedRef.current) {
        onCoinsSyncedRef.current(result.coins);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setErrorMessage(
        err instanceof Error
          ? 'Live market feed is temporarily unavailable. Showing last known prices.'
          : 'Unable to reach live market feed.'
      );
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    loadMarkets();
    const interval = window.setInterval(() => {
      loadMarkets();
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [loadMarkets]);

  // Fetch official project metadata (homepage, whitepaper, explorer, summary) when inspecting a coin
  useEffect(() => {
    if (!selectedCoin) {
      setCoinDetail(null);
      return;
    }
    const cached = detailCacheRef.current.get(selectedCoin.id);
    if (cached) {
      setCoinDetail(cached);
      return;
    }
    let active = true;
    setIsLoadingDetail(true);
    fetchLiveCoinDetail(selectedCoin.id)
      .then((detail) => {
        if (!active) return;
        if (detail) {
          detailCacheRef.current.set(selectedCoin.id, detail);
          setCoinDetail(detail);
        } else {
          setCoinDetail(null);
        }
      })
      .finally(() => {
        if (active) setIsLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCoin]);

  useEffect(() => {
    if (!selectedCoin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCoin(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCoin]);

  const pinnedSet = useMemo(() => new Set(pinnedSymbols.map((s) => s.toUpperCase())), [pinnedSymbols]);

  const togglePin = (symbol: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const upper = symbol.toUpperCase();
    setPinnedSymbols((prev) => {
      const next = prev.includes(upper) ? prev.filter((s) => s !== upper) : [...prev, upper];
      writePinnedSymbols(next);
      return next;
    });
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'rank' ? 'asc' : 'desc');
    }
  };

  const filteredCoins = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = coins.filter((coin) => {
      if (!matchesCategory(coin, activeTab, pinnedSet)) return false;
      if (!q) return true;
      return (
        coin.name.toLowerCase().includes(q) ||
        coin.symbol.toLowerCase().includes(q) ||
        String(coin.rank ?? '').includes(q) ||
        (coin.category ?? '').toLowerCase().includes(q)
      );
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const val = (item: LiveMarketCoin): number => {
        switch (sortField) {
          case 'price':
            return item.price ?? 0;
          case 'change24h':
            return item.change24h ?? 0;
          case 'change7d':
            return item.change7d ?? -9999;
          case 'volume24h':
            return item.volume24h ?? 0;
          case 'marketCap':
            return item.marketCap ?? 0;
          case 'rank':
          default:
            return item.rank ?? 9999;
        }
      };
      return (val(a) - val(b)) * dir;
    });
  }, [coins, activeTab, pinnedSet, searchTerm, sortField, sortDir]);

  const displayedCoins = useMemo(
    () => filteredCoins.slice(0, visibleCount),
    [filteredCoins, visibleCount]
  );

  const marketStats = useMemo(() => {
    const totalMarketCap = coins.reduce((sum, c) => sum + (c.marketCap || 0), 0);
    const totalVolume = coins.reduce((sum, c) => sum + (c.volume24h || 0), 0);
    const gainersCount = coins.filter((c) => c.change24h > 0).length;
    return { totalMarketCap, totalVolume, gainersCount, totalCount: coins.length };
  }, [coins]);

  const handleExportCsv = () => {
    const headers = [
      'Rank',
      'Symbol',
      'Name',
      'Category',
      'Price (USD)',
      '24h Change (%)',
      '7d Change (%)',
      'Market Cap (USD)',
      '24h Volume (USD)',
      'Official Website',
    ];
    const rows = filteredCoins.map((c) => [
      csvEscape(c.rank),
      csvEscape(c.symbol),
      csvEscape(c.name),
      csvEscape(c.category as CoinCategory),
      csvEscape(c.price),
      csvEscape(c.change24h?.toFixed(2)),
      csvEscape(typeof c.change7d === 'number' ? c.change7d.toFixed(2) : ''),
      csvEscape(c.marketCap),
      csvEscape(c.volume24h),
      csvEscape(getOfficialWebsiteFallback(c)),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `first-pacific-watchlist-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLoadMoreFromApi = async () => {
    if (visibleCount < filteredCoins.length) {
      setVisibleCount((prev) => Math.min(prev + 25, filteredCoins.length));
      return;
    }
    if (hasMorePages && !isLoadingMore) {
      const nextPage = currentPage + 1;
      await loadMarkets({ page: nextPage, append: true });
      setVisibleCount((prev) => prev + 50);
    }
  };

  const updatedLabel = updatedAt
    ? updatedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : null;

  const sourceLabel = source === 'binance' ? 'Binance Spot' : 'CoinGecko Official';

  const modalWebsite = selectedCoin
    ? coinDetail?.website || getOfficialWebsiteFallback(selectedCoin)
    : '';
  const modalExplorer = selectedCoin ? coinDetail?.explorer || selectedCoin.explorer : undefined;

  return (
    <section
      id="dashboard-live-watchlist"
      className="bg-white dark:bg-[#0F141E] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-7 text-slate-900 dark:text-slate-100 shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Live Watchlist
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Showing {displayedCoins.length} of {filteredCoins.length} live asset
            {filteredCoins.length === 1 ? '' : 's'}
            {' · '}
            {sourceLabel}
            {updatedLabel ? ` · Updated ${updatedLabel}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => loadMarkets({ isManual: true })}
            disabled={isRefreshing}
            aria-label="Refresh live prices"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredCoins.length === 0}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <Link
            to="/crypto"
            className="px-3.5 py-2 rounded-lg bg-[#0B192C] hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Trade Crypto
          </Link>
        </div>
      </div>

      {/* Category Tabs & Search/Sort */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 py-3 border-b border-slate-100 dark:border-slate-800">
        <div
          role="tablist"
          aria-label="Filter cryptocurrencies"
          className="flex items-center gap-5 overflow-x-auto scrollbar-hide"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            const label =
              tab.id === 'pinned' ? `${tab.label} (${pinnedSymbols.length})` : tab.label;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setVisibleCount(DEFAULT_VISIBLE);
                }}
                className={`py-1.5 text-xs border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#0B192C] dark:border-white text-slate-900 dark:text-white font-semibold'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setVisibleCount(DEFAULT_VISIBLE);
              }}
              placeholder="Search coin, ticker, or rank..."
              aria-label="Search coins"
              className="w-full pl-8 pr-8 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-700"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label="Sort coins"
            value={`${sortField}:${sortDir}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(':') as [SortField, 'asc' | 'desc'];
              setSortField(field);
              setSortDir(dir);
            }}
            className="py-1.5 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-700 cursor-pointer shrink-0"
          >
            <option value="rank:asc">Rank (Low–High)</option>
            <option value="marketCap:desc">Market Cap</option>
            <option value="price:desc">Price (High–Low)</option>
            <option value="price:asc">Price (Low–High)</option>
            <option value="change24h:desc">Top Gainers 24h</option>
            <option value="change24h:asc">Top Losers 24h</option>
            <option value="change7d:desc">Best 7d</option>
            <option value="volume24h:desc">Highest Volume</option>
          </select>
        </div>
      </div>

      {/* Compact Market Summary Strip */}
      <div className="grid grid-cols-3 gap-3 py-3 border-b border-slate-100 dark:border-slate-800 text-xs tabular-nums">
        <div>
          <span className="block text-[10px] text-slate-500 dark:text-slate-400">
            Tracked Market Cap
          </span>
          <span className="font-semibold text-slate-900 dark:text-white">
            {formatCompactUsd(marketStats.totalMarketCap)}
          </span>
        </div>
        <div>
          <span className="block text-[10px] text-slate-500 dark:text-slate-400">
            24h Volume
          </span>
          <span className="font-semibold text-slate-900 dark:text-white">
            {formatCompactUsd(marketStats.totalVolume)}
          </span>
        </div>
        <div className="text-right">
          <span className="block text-[10px] text-slate-500 dark:text-slate-400">
            Advancing (24h)
          </span>
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
            {marketStats.gainersCount} of {marketStats.totalCount}
          </span>
        </div>
      </div>

      {errorMessage && (
        <div className="mt-3 px-3.5 py-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => loadMarkets({ isManual: true })}
            className="font-semibold underline hover:no-underline cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Market Table */}
      {isLoading && coins.length === 0 ? (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800" />
                <div className="space-y-1.5">
                  <div className="w-24 h-3 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="w-14 h-2.5 rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
              <div className="w-20 h-3 rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : displayedCoins.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {activeTab === 'pinned' ? 'No pinned coins yet' : 'No matching coins found'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {activeTab === 'pinned'
              ? 'Select the star icon beside any coin to keep it pinned in your watchlist.'
              : 'Try clearing your search or switching to another category tab.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab('all');
              setSearchTerm('');
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-[#0B192C] dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
          >
            View All Coins
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-1 pr-2 text-left w-10"></th>
                <th className="py-2.5 px-2 text-left w-10">
                  <button
                    type="button"
                    onClick={() => handleSort('rank')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    #
                  </button>
                </th>
                <th className="py-2.5 px-2 text-left">Asset</th>
                <th className="py-2.5 px-2 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('price')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Price
                  </button>
                </th>
                <th className="py-2.5 px-2 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('change24h')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    24h
                  </button>
                </th>
                <th className="py-2.5 px-2 text-right hidden md:table-cell">
                  <button
                    type="button"
                    onClick={() => handleSort('change7d')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    7d
                  </button>
                </th>
                <th className="py-2.5 px-2 text-right hidden lg:table-cell">
                  <button
                    type="button"
                    onClick={() => handleSort('marketCap')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Market Cap
                  </button>
                </th>
                <th className="py-2.5 px-2 text-right hidden xl:table-cell">
                  <button
                    type="button"
                    onClick={() => handleSort('volume24h')}
                    className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    24h Volume
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center hidden sm:table-cell w-28">
                  7d Trend
                </th>
                <th className="py-2.5 pl-2 pr-1 text-right w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {displayedCoins.map((coin) => {
                const isPinned = pinnedSet.has(coin.symbol.toUpperCase());
                const isPos24 = (coin.change24h ?? 0) >= 0;
                const has7d = typeof coin.change7d === 'number' && Number.isFinite(coin.change7d);
                const isPos7d = (coin.change7d ?? 0) >= 0;
                const officialUrl = getOfficialWebsiteFallback(coin);

                return (
                  <tr
                    key={`${coin.id}-${coin.symbol}`}
                    onClick={() => setSelectedCoin(coin)}
                    className="group hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 pl-1 pr-2">
                      <button
                        type="button"
                        onClick={(e) => togglePin(coin.symbol, e)}
                        aria-label={isPinned ? `Unpin ${coin.name}` : `Pin ${coin.name}`}
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          isPinned
                            ? 'text-amber-500 hover:text-amber-600'
                            : 'text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-300'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-500' : ''}`} />
                      </button>
                    </td>

                    <td className="py-2.5 px-2 text-xs font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                      {coin.rank ?? '—'}
                    </td>

                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <CoinAvatar symbol={coin.symbol} name={coin.name} image={coin.image} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {coin.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <span className="font-mono">{coin.symbol}</span>
                            {coin.category && coin.category !== 'Other' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{coin.category}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-2 text-right font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                      {formatCoinPrice(coin.price)}
                    </td>

                    <td className="py-2.5 px-2 text-right tabular-nums whitespace-nowrap">
                      <span
                        className={`inline-flex items-center justify-end gap-0.5 text-xs font-semibold font-mono ${
                          isPos24
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {isPos24 ? (
                          <ArrowUpRight className="w-3 h-3" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3" />
                        )}
                        {isPos24 ? '+' : ''}
                        {(coin.change24h ?? 0).toFixed(2)}%
                      </span>
                    </td>

                    <td className="py-2.5 px-2 text-right tabular-nums whitespace-nowrap hidden md:table-cell">
                      {has7d ? (
                        <span
                          className={`text-xs font-medium font-mono ${
                            isPos7d
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {isPos7d ? '+' : ''}
                          {coin.change7d!.toFixed(2)}%
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 font-mono">—</span>
                      )}
                    </td>

                    <td className="py-2.5 px-2 text-right text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap hidden lg:table-cell">
                      {formatCompactUsd(coin.marketCap)}
                    </td>

                    <td className="py-2.5 px-2 text-right text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap hidden xl:table-cell">
                      {formatCompactUsd(coin.volume24h)}
                    </td>

                    <td className="py-2.5 px-3 hidden sm:table-cell">
                      <div className="w-24 h-7 ml-auto flex items-center justify-end">
                        <Sparkline
                          data={coin.sparkline}
                          positive={has7d ? isPos7d : isPos24}
                        />
                      </div>
                    </td>

                    <td className="py-2.5 pl-2 pr-1 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <a
                          href={officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title={`Official site: ${getHostname(officialUrl)}`}
                          aria-label={`Visit ${coin.name} official website`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/crypto?symbol=${encodeURIComponent(coin.symbol)}`);
                          }}
                          title={`Trade ${coin.symbol}`}
                          className="px-2 py-1 rounded-md text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-900 hover:text-white dark:hover:bg-white dark:hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Trade
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer Pagination / Expand */}
      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          Live market quotes sourced via {sourceLabel}. Click any row for official links and supply data.
        </span>

        <div className="flex items-center gap-2">
          {visibleCount > DEFAULT_VISIBLE && (
            <button
              type="button"
              onClick={() => setVisibleCount(DEFAULT_VISIBLE)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Show Compact
            </button>
          )}
          {(visibleCount < filteredCoins.length || hasMorePages) && (
            <button
              type="button"
              onClick={handleLoadMoreFromApi}
              disabled={isLoadingMore}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isLoadingMore
                ? 'Loading more...'
                : visibleCount < filteredCoins.length
                ? `Show More (${filteredCoins.length - visibleCount} remaining)`
                : 'Load Next 100 Coins'}
            </button>
          )}
        </div>
      </div>

      {/* Coin Detail Modal */}
      {selectedCoin && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedCoin(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedCoin.name} market details`}
            className="w-full max-w-lg bg-white dark:bg-[#0F141E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <CoinAvatar
                  symbol={selectedCoin.symbol}
                  name={selectedCoin.name}
                  image={selectedCoin.image}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                      {selectedCoin.name}
                    </h4>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {selectedCoin.symbol}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    Rank #{selectedCoin.rank ?? '—'} · {selectedCoin.category || 'Digital Asset'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => togglePin(selectedCoin.symbol)}
                  aria-label={pinnedSet.has(selectedCoin.symbol) ? 'Unpin coin' : 'Pin coin'}
                  className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                    pinnedSet.has(selectedCoin.symbol)
                      ? 'border-amber-300 dark:border-amber-700 text-amber-500 bg-amber-50 dark:bg-amber-950/30'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${pinnedSet.has(selectedCoin.symbol) ? 'fill-amber-500' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCoin(null)}
                  aria-label="Close coin details"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Price & Delta */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    Current Price (USD)
                  </span>
                  <div className="text-3xl font-bold tracking-tight font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {formatCoinPrice(selectedCoin.price)}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs tabular-nums font-mono">
                  {typeof selectedCoin.change1h === 'number' && (
                    <div className="text-right">
                      <span className="block text-[10px] font-sans text-slate-500 dark:text-slate-400">
                        1h
                      </span>
                      <span
                        className={
                          selectedCoin.change1h >= 0
                            ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                            : 'font-semibold text-rose-700 dark:text-rose-400'
                        }
                      >
                        {selectedCoin.change1h >= 0 ? '+' : ''}
                        {selectedCoin.change1h.toFixed(2)}%
                      </span>
                    </div>
                  )}
                  <div className="text-right">
                    <span className="block text-[10px] font-sans text-slate-500 dark:text-slate-400">
                      24h
                    </span>
                    <span
                      className={
                        selectedCoin.change24h >= 0
                          ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                          : 'font-semibold text-rose-700 dark:text-rose-400'
                      }
                    >
                      {selectedCoin.change24h >= 0 ? '+' : ''}
                      {selectedCoin.change24h.toFixed(2)}%
                    </span>
                  </div>
                  {typeof selectedCoin.change7d === 'number' && (
                    <div className="text-right">
                      <span className="block text-[10px] font-sans text-slate-500 dark:text-slate-400">
                        7d
                      </span>
                      <span
                        className={
                          selectedCoin.change7d >= 0
                            ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                            : 'font-semibold text-rose-700 dark:text-rose-400'
                        }
                      >
                        {selectedCoin.change7d >= 0 ? '+' : ''}
                        {selectedCoin.change7d.toFixed(2)}%
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 7d Chart */}
              {selectedCoin.sparkline.length >= 2 && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5 font-mono tabular-nums">
                    <span>7-Day Low: {formatCoinPrice(Math.min(...selectedCoin.sparkline))}</span>
                    <span>High: {formatCoinPrice(Math.max(...selectedCoin.sparkline))}</span>
                  </div>
                  <div className="h-24 w-full border-y border-slate-100 dark:border-slate-800 py-2">
                    <Sparkline
                      data={selectedCoin.sparkline}
                      positive={(selectedCoin.change7d ?? selectedCoin.change24h) >= 0}
                      width={420}
                      height={76}
                    />
                  </div>
                </div>
              )}

              {/* 24h Range Bar */}
              {typeof selectedCoin.low24h === 'number' && typeof selectedCoin.high24h === 'number' && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5 font-mono tabular-nums">
                    <span>24h Low {formatCoinPrice(selectedCoin.low24h)}</span>
                    <span>24h High {formatCoinPrice(selectedCoin.high24h)}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#0B192C] dark:bg-white rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            4,
                            ((selectedCoin.price - selectedCoin.low24h) /
                              (selectedCoin.high24h - selectedCoin.low24h || 1)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Key Market Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-slate-100 dark:border-slate-800 text-xs tabular-nums">
                <div>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    Market Cap
                  </span>
                  <span className="font-semibold font-mono text-slate-900 dark:text-white">
                    {formatCompactUsd(selectedCoin.marketCap)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    24h Volume
                  </span>
                  <span className="font-semibold font-mono text-slate-900 dark:text-white">
                    {formatCompactUsd(selectedCoin.volume24h)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    Circulating
                  </span>
                  <span className="font-semibold font-mono text-slate-900 dark:text-white">
                    {formatSupply(selectedCoin.circulatingSupply, selectedCoin.symbol)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    All-Time High
                  </span>
                  <span className="font-semibold font-mono text-slate-900 dark:text-white">
                    {typeof selectedCoin.ath === 'number' ? formatCoinPrice(selectedCoin.ath) : '—'}
                  </span>
                </div>
              </div>

              {/* Official Description */}
              {(isLoadingDetail || coinDetail?.description) && (
                <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {isLoadingDetail ? (
                    <span className="text-slate-400">Loading official project summary...</span>
                  ) : (
                    <>
                      {coinDetail?.description}
                      {(coinDetail?.description?.length ?? 0) >= 320 ? '…' : ''}
                    </>
                  )}
                </div>
              )}

              {/* Official Links */}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={modalWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{getHostname(modalWebsite) || 'Official Website'}</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
                {modalExplorer && (
                  <a
                    href={modalExplorer}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <span>Explorer</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                )}
                {coinDetail?.whitepaper && (
                  <a
                    href={coinDetail.whitepaper}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Whitepaper</span>
                  </a>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedCoin(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const sym = selectedCoin.symbol;
                  setSelectedCoin(null);
                  navigate(`/crypto?symbol=${encodeURIComponent(sym)}`);
                }}
                className="px-4 py-2 rounded-lg bg-[#0B192C] hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
              >
                Trade {selectedCoin.symbol}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
