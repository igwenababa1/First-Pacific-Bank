import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { formatCoinPrice } from '../utils/cryptoMarkets';

interface WealthCoinSpec {
  symbol: string;
  name: string;
  color: string;
  glyph: string;
  category: string;
  thesis: string;
}

const WEALTH_COINS: WealthCoinSpec[] = [
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    color: '#F7931A',
    glyph: '₿',
    category: 'Store of value',
    thesis: 'Fixed 21M supply cap and deep global institutional liquidity make it a core digital reserve hedge.',
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    color: '#627EEA',
    glyph: 'Ξ',
    category: 'Smart contracts',
    thesis: 'Settles the majority of tokenized real-world assets, stablecoins, and institutional DeFi applications.',
  },
  {
    symbol: 'SOL',
    name: 'Solana',
    color: '#14B8A6',
    glyph: 'S',
    category: 'High throughput',
    thesis: 'Sub-second finality and low fees support high-volume consumer apps and instant payment rails.',
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    color: '#2775CA',
    glyph: '$',
    category: 'Reserve cash',
    thesis: 'Reserved 1:1 with cash and short-term U.S. Treasuries for transparent 24/7 dollar settlement.',
  },
  {
    symbol: 'XRP',
    name: 'XRP',
    color: '#334155',
    glyph: '✕',
    category: 'Cross-border',
    thesis: 'Engineered for rapid, low-cost international liquidity bridges between banking corridors.',
  },
  {
    symbol: 'BNB',
    name: 'BNB',
    color: '#EAB308',
    glyph: 'B',
    category: 'Ecosystem utility',
    thesis: 'Powers one of the highest-volume digital asset networks with programmatic quarterly supply burns.',
  },
  {
    symbol: 'LINK',
    name: 'Chainlink',
    color: '#375BD2',
    glyph: '⬡',
    category: 'Market oracles',
    thesis: 'Connects banks and smart contracts with verified off-chain pricing and cross-chain messaging.',
  },
  {
    symbol: 'ADA',
    name: 'Cardano',
    color: '#0033AD',
    glyph: 'A',
    category: 'Proof of stake',
    thesis: 'Peer-reviewed protocol emphasizing formal verification, energy efficiency, and long-term governance.',
  },
  {
    symbol: 'AVAX',
    name: 'Avalanche',
    color: '#E84142',
    glyph: '▲',
    category: 'Subnets',
    thesis: 'Fast consensus enabling dedicated, compliance-ready blockchain networks for financial institutions.',
  },
  {
    symbol: 'DOT',
    name: 'Polkadot',
    color: '#E6007A',
    glyph: '●',
    category: 'Interoperability',
    thesis: 'Unites specialized blockchains under shared security for seamless multi-chain data transfers.',
  },
  {
    symbol: 'TON',
    name: 'Toncoin',
    color: '#0098EA',
    glyph: 'T',
    category: 'Consumer scale',
    thesis: 'Sharded architecture built for low-fee payments integrated across massive global messaging platforms.',
  },
  {
    symbol: 'LTC',
    name: 'Litecoin',
    color: '#345D9D',
    glyph: 'Ł',
    category: 'Payments',
    thesis: 'Long-running, reliable payment network offering faster settlement and low transfer costs.',
  },
];

interface LiveCoinQuote {
  price: number;
  change24h: number;
  image?: string;
}

interface WealthCryptoOrbitShowcaseProps {
  isDark: boolean;
  onNavigate: () => void;
}

const CoinMedallion: React.FC<{
  coin: WealthCoinSpec;
  imageUrl?: string;
  sizeClass: string;
  isDark: boolean;
  isActive?: boolean;
}> = ({ coin, imageUrl, sizeClass, isDark, isActive = false }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const showImg = Boolean(imageUrl) && !imgFailed;

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center relative select-none overflow-hidden transition-shadow ${
        isActive
          ? isDark
            ? 'ring-2 ring-[#d4af37]/80 shadow-[0_0_24px_rgba(212,175,55,0.28)]'
            : 'ring-2 ring-amber-500/80 shadow-[0_8px_24px_rgba(217,119,6,0.22)]'
          : isDark
            ? 'ring-1 ring-white/20 shadow-[0_8px_20px_rgba(0,0,0,0.45)]'
            : 'ring-1 ring-slate-200 shadow-[0_6px_16px_rgba(15,23,42,0.12)]'
      }`}
      style={{
        background: showImg
          ? isDark
            ? '#111827'
            : '#FFFFFF'
          : `radial-gradient(circle at 30% 28%, ${coin.color}ee, ${coin.color}bb 58%, #0f172a 125%)`,
      }}
    >
      {showImg ? (
        <img
          src={imageUrl}
          alt={coin.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-white font-bold leading-none drop-shadow-sm">
          {coin.glyph}
        </span>
      )}
    </div>
  );
};

export const WealthCryptoOrbitShowcase: React.FC<WealthCryptoOrbitShowcaseProps> = ({
  isDark,
  onNavigate,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [orbitPhase, setOrbitPhase] = useState(0);
  const [quotes, setQuotes] = useState<Record<string, LiveCoinQuote>>({});
  const [reducedMotion, setReducedMotion] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  // Respect user prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Hydrate real live prices & authentic coin logos from the server proxy
  useEffect(() => {
    let cancelled = false;
    fetch('/api/markets/crypto?page=1&per_page=35')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const list: any[] = Array.isArray(data?.coins)
          ? data.coins
          : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data)
              ? data
              : [];
        const map: Record<string, LiveCoinQuote> = {};
        for (const c of list) {
          const sym = String(c?.symbol || '').toUpperCase();
          if (!sym) continue;
          const price = Number(c?.price ?? c?.current_price);
          const change24h = Number(c?.change24h ?? c?.price_change_percentage_24h ?? 0);
          if (Number.isFinite(price) && price > 0) {
            map[sym] = {
              price,
              change24h: Number.isFinite(change24h) ? change24h : 0,
              image: typeof c?.image === 'string' && c.image.startsWith('http') ? c.image : undefined,
            };
          }
        }
        if (Object.keys(map).length > 0) {
          setQuotes(map);
        }
      })
      .catch(() => {
        // Silent fallback: authentic vector emblems + thesis remain crisp
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Smooth continuous orbital rotation (compositor-only transforms + opacity)
  useEffect(() => {
    if (reducedMotion || isPaused) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTimeRef.current === null) lastTimeRef.current = now;
      const dt = Math.min(now - lastTimeRef.current, 64);
      lastTimeRef.current = now;
      // Full subtle cycle ~22 seconds
      setOrbitPhase((prev) => (prev + (dt * Math.PI * 2) / 22000) % (Math.PI * 2));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
    };
  }, [isPaused, reducedMotion]);

  // Cycle spotlight coin with disappearing/reappearing transition every 3.8s
  useEffect(() => {
    if (isPaused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % WEALTH_COINS.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion]);

  const activeCoin = WEALTH_COINS[activeIndex];
  const activeQuote = quotes[activeCoin.symbol];

  // Pick 8 satellite coins orbiting smoothly around the active center coin
  const orbitingCoins = useMemo(() => {
    const others = WEALTH_COINS.filter((_, i) => i !== activeIndex);
    return others.slice(0, 8).map((coin, slotIdx) => {
      const originalIndex = WEALTH_COINS.findIndex((c) => c.symbol === coin.symbol);
      const baseAngle = (slotIdx / 8) * Math.PI * 2;
      const angle = baseAngle + orbitPhase;
      const rx = 98;
      const ry = 34;
      const x = Math.cos(angle) * rx;
      const y = Math.sin(angle) * ry;
      // Depth factor: -1 (far back, fades/disappears softly) -> +1 (front, crisp)
      const depth = (Math.sin(angle) + 1) / 2;
      const scale = 0.64 + depth * 0.34;
      // Soft disappearing eclipse effect as coins pass behind the focal spotlight
      const opacity = depth < 0.16 ? depth * 1.4 : 0.28 + depth * 0.72;
      const blurPx = depth < 0.28 ? (0.28 - depth) * 7 : 0;
      return {
        coin,
        originalIndex,
        x,
        y,
        scale,
        opacity,
        blurPx,
        zIndex: Math.round(depth * 20),
      };
    });
  }, [activeIndex, orbitPhase]);

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onNavigate();
    }
  };

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={onNavigate}
      onKeyDown={handleCardKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      aria-label="Open Wealth Management digital asset desk"
      className={`pt-5 pb-2 cursor-pointer group relative border-t transition-colors focus:outline-none focus-visible:ring-1 rounded-sm ${
        isDark
          ? 'border-white/15 focus-visible:ring-white/40'
          : 'border-slate-300/80 focus-visible:ring-slate-400'
      }`}
    >
      {/* Minimal Header Line (no boxed card or icon tile) */}
      <div className="flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          <h3
            className={`text-sm font-semibold tracking-wide ${
              isDark ? 'text-white' : 'text-slate-950'
            }`}
          >
            Wealth Management
          </h3>
          <p
            className={`text-xs mt-0.5 ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            {WEALTH_COINS.length} liquid digital assets · Select a coin to view thesis
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            isDark
              ? 'text-slate-300 group-hover:text-white'
              : 'text-slate-600 group-hover:text-slate-950'
          }`}
        >
          <span>Explore desk</span>
          <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>

      {/* Frameless Orbiting Crypto Stage + Minimal Popped-Out Note */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-[232px_1fr] items-center gap-5">
        {/* 3D Depth Orbit Stage */}
        <div className="relative h-[112px] w-full max-w-[232px] mx-auto flex items-center justify-center shrink-0">
          {/* Whisper-thin elliptical orbital path */}
          <div
            aria-hidden="true"
            className={`absolute w-[196px] h-[68px] rounded-[50%] border pointer-events-none ${
              isDark ? 'border-white/10' : 'border-slate-300/60'
            }`}
          />

          {/* Orbiting satellite coins */}
          {orbitingCoins.map(({ coin, originalIndex, x, y, scale, opacity, blurPx, zIndex }) => (
            <button
              key={coin.symbol}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex(originalIndex);
              }}
              aria-label={`Inspect ${coin.name} (${coin.symbol})`}
              title={`${coin.name} (${coin.symbol})`}
              className="absolute left-1/2 top-1/2 -ml-4 -mt-4 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              style={{
                transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                opacity: Number(opacity.toFixed(3)),
                filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none',
                zIndex,
                transition: reducedMotion ? 'opacity 0.2s ease' : undefined,
              }}
            >
              <CoinMedallion
                coin={coin}
                imageUrl={quotes[coin.symbol]?.image}
                sizeClass="w-8 h-8 text-xs"
                isDark={isDark}
              />
            </button>
          ))}

          {/* Focal disappearing / reappearing center coin */}
          <div className="relative z-30">
            <AnimatePresence mode="wait">
              <motion.button
                key={activeCoin.symbol}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex((prev) => (prev + 1) % WEALTH_COINS.length);
                }}
                aria-label={`${activeCoin.name} spotlight — click for next coin`}
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.65, rotate: -14, filter: 'blur(5px)' }
                }
                animate={{ opacity: 1, scale: 1, rotate: 0, filter: 'blur(0px)' }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.62, rotate: 14, filter: 'blur(5px)' }
                }
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-full focus:outline-none cursor-pointer"
              >
                <CoinMedallion
                  coin={activeCoin}
                  imageUrl={activeQuote?.image}
                  sizeClass="w-14 h-14 text-xl"
                  isDark={isDark}
                  isActive
                />
              </motion.button>
            </AnimatePresence>
          </div>
        </div>

        {/* Tiny Floating Chat Note */}
        <div className="min-w-0 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCoin.symbol}
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 5, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -4, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={`relative rounded-xl border px-3.5 py-2.5 text-left backdrop-blur-sm ${
                isDark
                  ? 'bg-white/[0.04] border-white/10 text-slate-100'
                  : 'bg-white/75 border-slate-200/90 text-slate-900 shadow-sm'
              }`}
            >
              {/* Subtle pointer connecting note to active coin */}
              <span
                aria-hidden="true"
                className={`hidden md:block absolute -left-[5px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 border-l border-b ${
                  isDark
                    ? 'bg-[#0b101b] border-white/10'
                    : 'bg-white border-slate-200/90'
                }`}
              />

              <div className="flex items-baseline justify-between gap-2">
                <div className="text-xs font-semibold truncate">
                  <span>{activeCoin.name}</span>
                  <span
                    className={`ml-1.5 font-mono text-[10px] font-normal ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {activeCoin.symbol}
                  </span>
                </div>
                {activeQuote && (
                  <div className="flex items-baseline gap-1.5 font-mono tabular-nums text-[11px] shrink-0">
                    <span className={isDark ? 'text-white' : 'text-slate-900'}>
                      {formatCoinPrice(activeQuote.price)}
                    </span>
                    <span
                      className={
                        activeQuote.change24h >= 0
                          ? isDark
                            ? 'text-emerald-400'
                            : 'text-emerald-700'
                          : isDark
                            ? 'text-rose-400'
                            : 'text-rose-700'
                      }
                    >
                      {activeQuote.change24h >= 0 ? '+' : ''}
                      {activeQuote.change24h.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>

              <p
                className={`text-[11px] leading-relaxed mt-1 ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {activeCoin.thesis}
              </p>

              <p
                className={`mt-1.5 text-[10px] ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {activeCoin.category}
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">
                  {activeIndex + 1}/{WEALTH_COINS.length}
                </span>
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Minimal Underline Coin Strip (zero filled pills) */}
      <div className="mt-4 flex items-center gap-3.5 overflow-x-auto no-scrollbar">
        {WEALTH_COINS.map((c, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={c.symbol}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex(idx);
              }}
              className={`pb-1 font-mono text-[10px] whitespace-nowrap shrink-0 border-b transition-colors ${
                active
                  ? isDark
                    ? 'border-[#d4af37] text-white font-semibold'
                    : 'border-slate-900 text-slate-950 font-semibold'
                  : isDark
                    ? 'border-transparent text-slate-400 hover:text-slate-200'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {c.symbol}
            </button>
          );
        })}
      </div>
    </div>
  );
};
