import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppSection, CATEGORIZED_BACKGROUNDS, DEFAULT_ROTATION_INTERVAL_MS } from '../config/backgroundConfig';
import { useTheme } from '../contexts/ThemeContext';
import { useBranding } from '../contexts/BrandingContext';
import { usePrefersReducedMotion } from './BannerBackdropEngine';
import { OFFICIAL_BANKING_MEDIA } from './bankingImageAssets';
import financialSkylineBg from '../src/assets/images/fpb_headquarters_facade_1797031912169.jpg';
import privateBankVaultBg from '../src/assets/images/fpb_vault_door_emblem_1797031910943.jpg';
import treasuryMarbleBg from '../src/assets/images/fpb_marble_lobby_plaque_1797031909831.jpg';
import vaultBlurBg from '../src/assets/images/fpb_brass_plaque_seal_1797031912168.jpg';

interface BackgroundManagerProps {
  section: AppSection;
  overlayType?: 'subtle' | 'medium' | 'deep' | 'gradient' | 'glass';
  rotationIntervalMs?: number;
}

const GUARANTEED_LOCAL_BACKGROUNDS: Partial<Record<AppSection, string[]>> = {
  Dashboard: [
    financialSkylineBg,
    treasuryMarbleBg,
    privateBankVaultBg,
    '/first_pacific_banner.png',
    OFFICIAL_BANKING_MEDIA.treasuryCashStacks.path,
  ],
  Accounts: [
    privateBankVaultBg,
    financialSkylineBg,
    treasuryMarbleBg,
    OFFICIAL_BANKING_MEDIA.abundantVaultCash.path,
  ],
  Transactions: [
    treasuryMarbleBg,
    vaultBlurBg,
    '/standard_dispatch_banner.png',
    financialSkylineBg,
  ],
  Transfers: [
    '/standard_dispatch_banner.png',
    financialSkylineBg,
    OFFICIAL_BANKING_MEDIA.mobileCashDesk.path,
    treasuryMarbleBg,
  ],
  Payments: [
    OFFICIAL_BANKING_MEDIA.mobileCashDesk.path,
    financialSkylineBg,
    '/credit_ledger_banner.png',
    treasuryMarbleBg,
  ],
  Cards: [
    '/debit_ledger_banner.png',
    privateBankVaultBg,
    vaultBlurBg,
    treasuryMarbleBg,
  ],
  Statements: [
    '/cert_ledger_banner.png',
    treasuryMarbleBg,
    financialSkylineBg,
    privateBankVaultBg,
  ],
  Security: [
    vaultBlurBg,
    privateBankVaultBg,
    financialSkylineBg,
    treasuryMarbleBg,
  ],
  Investments: [
    financialSkylineBg,
    treasuryMarbleBg,
    OFFICIAL_BANKING_MEDIA.abundantVaultCash.path,
    privateBankVaultBg,
  ],
  Vault: [
    privateBankVaultBg,
    vaultBlurBg,
    OFFICIAL_BANKING_MEDIA.abundantVaultCash.path,
    treasuryMarbleBg,
  ],
};

const DEFAULT_FALLBACK_POOL: string[] = [
  financialSkylineBg,
  privateBankVaultBg,
  treasuryMarbleBg,
  vaultBlurBg,
  '/first_pacific_banner.png',
];

export const BackgroundManager: React.FC<BackgroundManagerProps> = ({
  section,
  overlayType = 'medium',
  rotationIntervalMs = DEFAULT_ROTATION_INTERVAL_MS,
}) => {
  const { isDark } = useTheme();
  const { bannerUrl } = useBranding();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const imagePool = useMemo(() => {
    const customBrand =
      bannerUrl && typeof bannerUrl === 'string' && !/\.mp4(\?|$)/i.test(bannerUrl)
        ? [bannerUrl]
        : [];
    const localSection = GUARANTEED_LOCAL_BACKGROUNDS[section] || [];
    const categorized = CATEGORIZED_BACKGROUNDS[section] || [];

    const merged = [
      ...customBrand,
      ...localSection,
      ...categorized,
      ...DEFAULT_FALLBACK_POOL,
    ];

    const seen = new Set<string>();
    const valid: string[] = [];
    for (const url of merged) {
      if (!url || typeof url !== 'string') continue;
      if (/\.mp4(\?|$)/i.test(url)) continue;
      if (failedUrls[url]) continue;
      if (seen.has(url)) continue;
      seen.add(url);
      valid.push(url);
    }

    return valid.length > 0 ? valid : DEFAULT_FALLBACK_POOL;
  }, [section, bannerUrl, failedUrls]);

  useEffect(() => {
    setActiveIndex(0);
  }, [section]);

  useEffect(() => {
    if (prefersReducedMotion || imagePool.length <= 1) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % imagePool.length);
    }, rotationIntervalMs);
    return () => clearInterval(interval);
  }, [prefersReducedMotion, imagePool.length, rotationIntervalMs]);

  const safeIndex = imagePool.length > 0 ? activeIndex % imagePool.length : 0;
  const activeUrl = imagePool[safeIndex] || financialSkylineBg;

  useEffect(() => {
    if (imagePool.length <= 1) return;
    const nextUrl = imagePool[(safeIndex + 1) % imagePool.length];
    if (nextUrl) {
      const preload = new Image();
      preload.referrerPolicy = 'no-referrer';
      preload.src = nextUrl;
    }
  }, [safeIndex, imagePool]);

  const darkScrim =
    overlayType === 'subtle'
      ? 'bg-gradient-to-br from-[#060911]/80 via-[#060911]/68 to-[#0A1120]/78'
      : overlayType === 'deep'
      ? 'bg-gradient-to-br from-[#060911]/92 via-[#060911]/84 to-[#05080F]/92'
      : 'bg-gradient-to-br from-[#060911]/86 via-[#060911]/74 to-[#0A1120]/84';

  const lightScrim =
    overlayType === 'subtle'
      ? 'bg-gradient-to-br from-[#F4F6FA]/86 via-[#F8FAFC]/76 to-[#EEF2F7]/84'
      : overlayType === 'deep'
      ? 'bg-gradient-to-br from-[#F4F6FA]/94 via-[#F8FAFC]/88 to-[#EEF2F7]/92'
      : 'bg-gradient-to-br from-[#F4F6FA]/90 via-[#F8FAFC]/82 to-[#EEF2F7]/88';

  return (
    <div
      data-native-theme="true"
      className={`fixed inset-0 pointer-events-none z-0 overflow-hidden select-none transition-colors duration-500 ${
        isDark ? 'bg-[#060911]' : 'bg-[#F4F6FA]'
      }`}
      aria-hidden="true"
    >
      <AnimatePresence mode="sync" initial={false}>
        <motion.div
          key={`${section}-${safeIndex}-${activeUrl}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 overflow-hidden"
        >
          <motion.img
            src={activeUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => {
              setFailedUrls((prev) => (prev[activeUrl] ? prev : { ...prev, [activeUrl]: true }));
            }}
            initial={prefersReducedMotion ? { scale: 1.02 } : { scale: 1.02, x: '0%', y: '0%' }}
            animate={prefersReducedMotion ? { scale: 1.02 } : { scale: 1.1, x: '-1.5%', y: '-1%' }}
            transition={{
              duration: (rotationIntervalMs + 1600) / 1000,
              ease: 'easeInOut',
            }}
            className={`w-full h-full object-cover object-center transition-opacity duration-500 ${
              isDark
                ? 'opacity-45 filter saturate-[1.06] contrast-[1.04]'
                : 'opacity-28 filter saturate-[0.9] contrast-[0.98]'
            }`}
            style={{ willChange: 'transform' }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Mode-calibrated architectural scrims preserving photography texture and WCAG AA legibility */}
      <div className={`absolute inset-0 transition-colors duration-500 ${isDark ? darkScrim : lightScrim}`} />
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          isDark
            ? 'bg-gradient-to-t from-[#05080F]/92 via-transparent to-[#05080F]/55'
            : 'bg-gradient-to-t from-[#F4F6FA]/94 via-white/30 to-[#F8FAFC]/80'
        }`}
      />
    </div>
  );
};
