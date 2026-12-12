import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DEFAULT_BANNERS } from './DashboardBanners';
import { FIRST_PAGE_BACKGROUNDS } from './AdvancedFirstPage';
import { useBranding } from '../contexts/BrandingContext';
import financialSkylineBg from '../src/assets/images/fpb_headquarters_facade_1797031912169.jpg';
import privateBankVaultBg from '../src/assets/images/fpb_vault_door_emblem_1797031910943.jpg';
import treasuryMarbleBg from '../src/assets/images/fpb_marble_lobby_plaque_1797031909831.jpg';
import vaultBlurBg from '../src/assets/images/fpb_brass_plaque_seal_1797031912168.jpg';

export type BannerMotionMode = 'auto' | 'zoom-in' | 'zoom-out' | 'shift';

export interface BannerSlideItem {
  id: string;
  title: string;
  subTitle: string;
  badge: string;
  description: string;
  hexColor: string;
  bgImage: string;
}

const LOCAL_BANKING_SCENES: BannerSlideItem[] = [
  {
    id: 'local-skyline',
    title: 'First Pacific Bank, N.A.',
    subTitle: '45 Rockefeller Plaza · New York, NY 10111',
    badge: 'Headquarters',
    description: 'Institutional private wealth and depository operations at 45 Rockefeller Plaza, New York.',
    hexColor: '#10b981',
    bgImage: financialSkylineBg,
  },
  {
    id: 'local-vault',
    title: 'Private Bank Vault',
    subTitle: 'Tier-1 Physical Custody',
    badge: 'Sovereign Vault',
    description: 'Hardware-enforced multi-currency reserves and physical bullion safekeeping.',
    hexColor: '#D4AF37',
    bgImage: privateBankVaultBg,
  },
  {
    id: 'local-marble',
    title: 'Sovereign Treasury Marble',
    subTitle: 'Private Client Atrium',
    badge: 'Private Reserve',
    description: 'Bespoke portfolio architecture and direct private advisory desks.',
    hexColor: '#60a5fa',
    bgImage: treasuryMarbleBg,
  },
  {
    id: 'local-blur',
    title: 'Reserve Vault Architecture',
    subTitle: 'Zero-Trust Protection',
    badge: 'Cold Custody',
    description: 'End-to-end cryptographic session isolation and real-time ledger verification.',
    hexColor: '#a78bfa',
    bgImage: vaultBlurBg,
  },
  {
    id: 'local-fp',
    title: 'First Pacific Institutional',
    subTitle: 'Flagship Clearing Network',
    badge: 'Flagship Reserve',
    description: 'Instant global settlements backed by automated interbank clearing rails.',
    hexColor: '#10b981',
    bgImage: '/first_pacific_banner.png',
  },
  {
    id: 'local-dispatch',
    title: 'Standard Clearing Dispatch',
    subTitle: 'ISO-20022 Settlement',
    badge: 'Clearing Rail',
    description: 'Continuous real-time payment routing and automated settlement confirmations.',
    hexColor: '#38bdf8',
    bgImage: '/standard_dispatch_banner.png',
  },
  {
    id: 'local-cert',
    title: 'Certified Sovereign Ledger',
    subTitle: 'Audited Escrow Registry',
    badge: 'Certified',
    description: 'Verifiable cryptographic audit trails and institutional compliance assurance.',
    hexColor: '#D4AF37',
    bgImage: '/cert_ledger_banner.png',
  },
  {
    id: 'local-credit',
    title: 'Credit Facility Reserve',
    subTitle: 'Corporate Liquidity Lines',
    badge: 'Credit Line',
    description: 'Structured commercial credit and private Lombard liquidity facilities.',
    hexColor: '#34d399',
    bgImage: '/credit_ledger_banner.png',
  },
  {
    id: 'local-debit',
    title: 'Debit Liquidity Network',
    subTitle: 'Global Multi-Currency Access',
    badge: 'Liquidity',
    description: 'Zero-slippage multi-currency spending and instant treasury conversion.',
    hexColor: '#818cf8',
    bgImage: '/debit_ledger_banner.png',
  },
];

export function useAllBannerSlides() {
  const { bannerUrl, galleryBanners = [] } = useBranding();
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const slides = useMemo(() => {
    const customBrandSlide: BannerSlideItem[] =
      bannerUrl && !/\.mp4(\?|$)/i.test(bannerUrl)
        ? [
            {
              id: 'brand-primary',
              title: 'Primary Sovereign Showcase',
              subTitle: 'Official Bank Portal',
              badge: 'Flagship',
              description: 'Institutional private wealth, multi-currency liquidity, and real-time clearing.',
              hexColor: '#10b981',
              bgImage: bannerUrl,
            },
          ]
        : [];

    const firstPageSlides: BannerSlideItem[] = FIRST_PAGE_BACKGROUNDS.map((bg) => ({
      id: `fp-${bg.id}`,
      title: bg.title,
      subTitle: bg.location,
      badge: 'Global Hub',
      description: `${bg.location} · Direct institutional access and multi-currency custody.`,
      hexColor: '#D4AF37',
      bgImage: bg.primaryUrl,
    }));

    const rawPool = [
      ...(Array.isArray(galleryBanners) ? galleryBanners : []),
      ...customBrandSlide,
      ...DEFAULT_BANNERS,
      ...firstPageSlides,
      ...LOCAL_BANKING_SCENES,
    ];

    const seen = new Set<string>();
    const valid: BannerSlideItem[] = [];

    for (const item of rawPool) {
      const img = item?.bgImage;
      if (!img || typeof img !== 'string') continue;
      if (/\.mp4(\?|$)/i.test(img)) continue;
      if (failedUrls[img]) continue;
      if (seen.has(img)) continue;
      seen.add(img);
      valid.push({
        id: item.id || `slide-${valid.length}`,
        title: item.title || 'Sovereign Backdrop',
        subTitle: item.subTitle || 'Private Reserve',
        badge: item.badge || 'Private Banking',
        description:
          item.description ||
          'Institutional wealth custody, global settlement rails, and round-the-clock private client service.',
        hexColor: item.hexColor || '#10b981',
        bgImage: img,
      });
    }

    return valid.length > 0 ? valid : LOCAL_BANKING_SCENES.slice(0, 4);
  }, [galleryBanners, bannerUrl, failedUrls]);

  const markFailedUrl = (url: string) => {
    if (!url) return;
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  return { slides, markFailedUrl };
}

export function getKenBurnsMotion(
  index: number,
  motionMode: BannerMotionMode,
  isAutoPlay: boolean,
  prefersReducedMotion: boolean
) {
  if (prefersReducedMotion || !isAutoPlay) {
    return {
      label: isAutoPlay ? 'Static' : 'Paused',
      initial: { scale: 1.04, x: '0%', y: '0%', rotate: 0 },
      animate: { scale: 1.04, x: '0%', y: '0%', rotate: 0 },
    };
  }

  const patternSlot = index % 6;
  const resolvedMode =
    motionMode === 'auto'
      ? patternSlot
      : motionMode === 'zoom-in'
      ? index % 2 === 0
        ? 0
        : 2
      : motionMode === 'zoom-out'
      ? index % 2 === 0
        ? 1
        : 3
      : index % 2 === 0
      ? 4
      : 5;

  switch (resolvedMode) {
    case 0:
      return {
        label: 'Zoom In · Drift',
        initial: { scale: 1.01, x: '2.2%', y: '1.8%', rotate: 0.25 },
        animate: { scale: 1.18, x: '-2.4%', y: '-1.8%', rotate: -0.35 },
      };
    case 1:
      return {
        label: 'Zoom Out · Sweep',
        initial: { scale: 1.2, x: '-2.8%', y: '-1.2%', rotate: -0.3 },
        animate: { scale: 1.02, x: '2.4%', y: '1.6%', rotate: 0.2 },
      };
    case 2:
      return {
        label: 'Deep Zoom In',
        initial: { scale: 1.02, x: '-2.0%', y: '-2.0%', rotate: -0.25 },
        animate: { scale: 1.17, x: '2.5%', y: '1.8%', rotate: 0.3 },
      };
    case 3:
      return {
        label: 'Pull-Back Zoom Out',
        initial: { scale: 1.19, x: '2.2%', y: '2.4%', rotate: 0.3 },
        animate: { scale: 1.01, x: '-2.0%', y: '-2.0%', rotate: -0.25 },
      };
    case 4:
      return {
        label: 'Pulse Zoom & Shift',
        initial: { scale: 1.03, x: '-2.6%', y: '1.0%', rotate: 0 },
        animate: {
          scale: [1.03, 1.16, 1.04],
          x: ['-2.6%', '2.5%', '-1.2%'],
          y: ['1.0%', '-1.6%', '1.0%'],
          rotate: [0, 0.25, -0.15],
        },
      };
    default:
      return {
        label: 'Cinema Pan · Out',
        initial: { scale: 1.17, x: '3.0%', y: '-1.2%', rotate: 0.2 },
        animate: { scale: 1.03, x: '-2.8%', y: '1.4%', rotate: -0.2 },
      };
  }
}

export function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return prefersReducedMotion;
}

interface FullViewportBannerBackdropProps {
  slides: BannerSlideItem[];
  activeIndex: number;
  isAutoPlay: boolean;
  motionMode: BannerMotionMode;
  cycleDurationMs: number;
  prefersReducedMotion: boolean;
  onImageError: (url: string) => void;
  parallaxX?: any;
  parallaxY?: any;
  sheenGradient?: any;
  isDark?: boolean;
}

export const FullViewportBannerBackdrop: React.FC<FullViewportBannerBackdropProps> = ({
  slides,
  activeIndex,
  isAutoPlay,
  motionMode,
  cycleDurationMs,
  prefersReducedMotion,
  onImageError,
  parallaxX = 0,
  parallaxY = 0,
  sheenGradient,
  isDark = true,
}) => {
  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const currentSlide = slides[safeIndex];
  const kenBurns = useMemo(
    () => getKenBurnsMotion(safeIndex, motionMode, isAutoPlay, prefersReducedMotion),
    [safeIndex, motionMode, isAutoPlay, prefersReducedMotion]
  );

  // Preload the next banner slide silently for seamless cross-dissolve transitions
  useEffect(() => {
    if (slides.length <= 1) return;
    const nextUrl = slides[(safeIndex + 1) % slides.length]?.bgImage;
    if (nextUrl) {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = nextUrl;
    }
  }, [safeIndex, slides]);

  return (
    <div
      data-native-theme="true"
      className={`fixed inset-0 z-0 overflow-hidden pointer-events-none select-none transition-colors duration-500 ${
        isDark ? 'bg-[#060911]' : 'bg-[#F4F6FA]'
      }`}
      aria-hidden="true"
    >
      <motion.div
        className="absolute -inset-6"
        style={{
          x: parallaxX,
          y: parallaxY,
          willChange: 'transform',
        }}
      >
        <AnimatePresence mode="sync" initial={false}>
          {currentSlide && (
            <motion.div
              key={`${currentSlide.id}-${safeIndex}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 overflow-hidden"
            >
              <motion.img
                src={currentSlide.bgImage}
                alt={currentSlide.title}
                referrerPolicy="no-referrer"
                onError={() => onImageError(currentSlide.bgImage)}
                initial={kenBurns.initial}
                animate={kenBurns.animate}
                transition={{
                  duration: (cycleDurationMs + 1600) / 1000,
                  ease: 'easeInOut',
                }}
                className={`w-full h-full object-cover object-center transition-opacity duration-500 ${
                  isDark
                    ? 'opacity-85 filter saturate-[1.08] contrast-[1.04]'
                    : 'opacity-40 filter saturate-[0.9] contrast-[0.98]'
                }`}
                style={{ willChange: 'transform' }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Measured contrast scrims preserving photography luminance while ensuring crisp WCAG AA text in Light & Dark modes */}
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          isDark
            ? 'bg-gradient-to-r from-[#060911]/92 via-[#060911]/65 to-[#060911]/48'
            : 'bg-gradient-to-r from-[#F8FAFC]/95 via-[#F8FAFC]/84 to-[#EEF2F7]/72'
        }`}
      />
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          isDark
            ? 'bg-gradient-to-t from-[#05080F]/94 via-transparent to-[#05080F]/65'
            : 'bg-gradient-to-t from-[#F4F6FA]/96 via-white/35 to-[#F8FAFC]/85'
        }`}
      />

      {/* Subtle cursor specular reflection */}
      {sheenGradient && (
        <motion.div
          className={`absolute inset-0 ${isDark ? 'opacity-25' : 'opacity-10'}`}
          style={{ background: sheenGradient }}
        />
      )}
    </div>
  );
};
