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
import boardroomBg from '../src/assets/images/fpb_boardroom_panoramic_1797989323233.jpg';
import paymentsDeskBg from '../src/assets/images/fpb_global_payments_desk_1797989323133.jpg';
import wealthLoungeBg from '../src/assets/images/fpb_private_wealth_lounge_1797989323993.jpg';
import atriumBg from '../src/assets/images/fpb_concierge_atrium_1797989324021.jpg';
import metalCardBg from '../src/assets/images/fpb_metal_card_macro_1797989325072.jpg';
import travelLoungeBg from '../src/assets/images/fpb_aviation_travel_lounge_1797989325524.jpg';

interface BackgroundManagerProps {
  section: AppSection;
  overlayType?: 'subtle' | 'medium' | 'deep' | 'gradient' | 'glass';
  rotationIntervalMs?: number;
}

const GUARANTEED_LOCAL_BACKGROUNDS: Record<AppSection, string[]> = {
  WelcomePage: [
    boardroomBg,
    atriumBg,
    wealthLoungeBg,
    travelLoungeBg,
    paymentsDeskBg,
    metalCardBg,
    financialSkylineBg,
  ],
  Auth: [
    metalCardBg,
    boardroomBg,
    privateBankVaultBg,
    atriumBg,
    treasuryMarbleBg,
  ],
  BannerSystem: [
    boardroomBg,
    paymentsDeskBg,
    wealthLoungeBg,
    atriumBg,
    metalCardBg,
    travelLoungeBg,
    financialSkylineBg,
  ],
  Headers: [
    boardroomBg,
    atriumBg,
    treasuryMarbleBg,
    financialSkylineBg,
  ],
  Dashboard: [
    boardroomBg,
    atriumBg,
    wealthLoungeBg,
    paymentsDeskBg,
    financialSkylineBg,
    treasuryMarbleBg,
    privateBankVaultBg,
  ],
  Accounts: [
    boardroomBg,
    privateBankVaultBg,
    treasuryMarbleBg,
    financialSkylineBg,
    OFFICIAL_BANKING_MEDIA.abundantVaultCash.path,
  ],
  Transactions: [
    paymentsDeskBg,
    treasuryMarbleBg,
    vaultBlurBg,
    boardroomBg,
    financialSkylineBg,
  ],
  Transfers: [
    paymentsDeskBg,
    travelLoungeBg,
    boardroomBg,
    OFFICIAL_BANKING_MEDIA.mobileCashDesk.path,
    treasuryMarbleBg,
  ],
  Payments: [
    paymentsDeskBg,
    metalCardBg,
    OFFICIAL_BANKING_MEDIA.mobileCashDesk.path,
    boardroomBg,
    treasuryMarbleBg,
  ],
  Cards: [
    metalCardBg,
    paymentsDeskBg,
    wealthLoungeBg,
    privateBankVaultBg,
    vaultBlurBg,
  ],
  Statements: [
    atriumBg,
    wealthLoungeBg,
    vaultBlurBg,
    treasuryMarbleBg,
    financialSkylineBg,
  ],
  Profile: [
    wealthLoungeBg,
    atriumBg,
    boardroomBg,
    treasuryMarbleBg,
  ],
  Settings: [
    atriumBg,
    metalCardBg,
    treasuryMarbleBg,
    financialSkylineBg,
  ],
  Security: [
    metalCardBg,
    privateBankVaultBg,
    vaultBlurBg,
    boardroomBg,
    financialSkylineBg,
  ],
  Support: [
    atriumBg,
    wealthLoungeBg,
    boardroomBg,
    treasuryMarbleBg,
  ],
  AtmLocator: [
    travelLoungeBg,
    atriumBg,
    financialSkylineBg,
    vaultBlurBg,
  ],
  Investments: [
    wealthLoungeBg,
    boardroomBg,
    travelLoungeBg,
    financialSkylineBg,
    treasuryMarbleBg,
  ],
  Corporate: [
    boardroomBg,
    atriumBg,
    wealthLoungeBg,
    treasuryMarbleBg,
    financialSkylineBg,
  ],
  Vault: [
    privateBankVaultBg,
    metalCardBg,
    vaultBlurBg,
    boardroomBg,
    OFFICIAL_BANKING_MEDIA.abundantVaultCash.path,
  ],
};

const DEFAULT_FALLBACK_POOL: string[] = [
  boardroomBg,
  atriumBg,
  wealthLoungeBg,
  paymentsDeskBg,
  metalCardBg,
  travelLoungeBg,
  financialSkylineBg,
  privateBankVaultBg,
  treasuryMarbleBg,
  vaultBlurBg,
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
      ? 'bg-gradient-to-br from-[#060911]/72 via-[#060911]/58 to-[#0A1120]/70'
      : overlayType === 'deep'
      ? 'bg-gradient-to-br from-[#060911]/88 via-[#060911]/78 to-[#05080F]/88'
      : 'bg-gradient-to-br from-[#060911]/80 via-[#060911]/66 to-[#0A1120]/78';

  const lightScrim =
    overlayType === 'subtle'
      ? 'bg-gradient-to-br from-[#F4F6FA]/78 via-[#F8FAFC]/66 to-[#EEF2F7]/76'
      : overlayType === 'deep'
      ? 'bg-gradient-to-br from-[#F4F6FA]/90 via-[#F8FAFC]/82 to-[#EEF2F7]/88'
      : 'bg-gradient-to-br from-[#F4F6FA]/84 via-[#F8FAFC]/74 to-[#EEF2F7]/82';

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
            animate={prefersReducedMotion ? { scale: 1.02 } : { scale: 1.09, x: '-1.2%', y: '-0.8%' }}
            transition={{
              duration: (rotationIntervalMs + 1600) / 1000,
              ease: 'easeInOut',
            }}
            className={`w-full h-full object-cover object-center transition-opacity duration-500 ${
              isDark
                ? 'opacity-60 filter saturate-[1.08] contrast-[1.05]'
                : 'opacity-42 filter saturate-[0.96] contrast-[1.02]'
            }`}
            style={{ willChange: 'transform' }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Mode-calibrated architectural scrims preserving photography richness and WCAG AA legibility */}
      <div className={`absolute inset-0 transition-colors duration-500 ${isDark ? darkScrim : lightScrim}`} />
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          isDark
            ? 'bg-gradient-to-t from-[#05080F]/88 via-transparent to-[#05080F]/46'
            : 'bg-gradient-to-t from-[#F4F6FA]/88 via-white/20 to-[#F8FAFC]/72'
        }`}
      />
    </div>
  );
};
