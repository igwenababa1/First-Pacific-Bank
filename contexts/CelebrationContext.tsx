import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  HolidayId,
  CelebrationMode,
  CelebrationConfig,
  CelebrationWishContent,
  HolidayPreset,
  resolveCelebrationHolidayId,
  getCelebrationPreset,
  buildCuratedWish,
  setGlobalCelebrationLogoHoliday,
  detectHolidayForDate,
} from '../utils/celebrations';
import { socket } from '../services/socket';
import { fetchApiWithRetry } from '../services/authSession';

interface CelebrationContextValue {
  config: CelebrationConfig;
  activeHoliday: HolidayId;
  preset: HolidayPreset | null;
  activeWish: CelebrationWishContent | null;
  isLoading: boolean;
  isDismissed: boolean;
  dismissBanner: () => void;
  restoreBanner: () => void;
  refreshCelebration: () => Promise<void>;
  setLocalPreviewMode: (mode: CelebrationMode | null) => void;
  localPreviewMode: CelebrationMode | null;
}

const DEFAULT_CONFIG: CelebrationConfig = {
  mode: 'auto',
  autoSendEmail: true,
  autoSendSms: true,
  autoCreateNotice: true,
  showAmbientEffects: true,
};

const CelebrationContext = createContext<CelebrationContextValue | undefined>(undefined);

export const CelebrationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<CelebrationConfig>(DEFAULT_CONFIG);
  const [serverWish, setServerWish] = useState<CelebrationWishContent | null>(null);
  const [localPreviewMode, setLocalPreviewMode] = useState<CelebrationMode | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dismissedKey, setDismissedKey] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('fpb_celebration_dismissed');
    } catch {
      return null;
    }
  });

  const effectiveMode: CelebrationMode = localPreviewMode || config.mode || 'auto';
  const activeHoliday: HolidayId = useMemo(
    () => resolveCelebrationHolidayId(effectiveMode, new Date()),
    [effectiveMode]
  );

  const preset = useMemo(() => getCelebrationPreset(activeHoliday), [activeHoliday]);

  const activeWish = useMemo(() => {
    if (activeHoliday === 'none') return null;
    if (serverWish && serverWish.holidayId === activeHoliday) {
      return serverWish;
    }
    return buildCuratedWish(activeHoliday);
  }, [activeHoliday, serverWish]);

  // Keep FirstPacificLogo / PremiumReservedBankLogo globally synced
  useEffect(() => {
    setGlobalCelebrationLogoHoliday(activeHoliday);
  }, [activeHoliday]);

  const refreshCelebration = useCallback(async () => {
    try {
      const res = await fetchApiWithRetry('/api/celebrations/current', { method: 'GET' }, 1);
      if (res.ok) {
        const data = await res.json();
        if (data?.config) {
          setConfig((prev) => ({ ...prev, ...data.config }));
        }
        if (data?.wish) {
          setServerWish(data.wish);
        }
        const resolvedId = resolveCelebrationHolidayId(data?.config?.mode || 'auto', new Date());
        setGlobalCelebrationLogoHoliday(resolvedId);
      }
    } catch {
      const fallback = detectHolidayForDate(new Date());
      setGlobalCelebrationLogoHoliday(fallback);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCelebration();
  }, [refreshCelebration]);

  // Real-time Socket.IO celebration synchronization across all clients & admins
  useEffect(() => {
    const handleConfigUpdate = (payload: any) => {
      if (payload?.config) {
        setConfig((prev) => ({ ...prev, ...payload.config }));
      }
      if (payload?.wish) {
        setServerWish(payload.wish);
      }
      setLocalPreviewMode(null);
      try {
        sessionStorage.removeItem('fpb_celebration_dismissed');
        setDismissedKey(null);
      } catch {}
    };

    const handleWishDispatched = (payload: any) => {
      if (payload?.wish) {
        setServerWish(payload.wish);
      }
      if (payload?.config) {
        setConfig((prev) => ({ ...prev, ...payload.config }));
      }
    };

    socket.on('celebration:config_updated', handleConfigUpdate);
    socket.on('celebration:wish_dispatched', handleWishDispatched);

    return () => {
      socket.off('celebration:config_updated', handleConfigUpdate);
      socket.off('celebration:wish_dispatched', handleWishDispatched);
    };
  }, []);

  const periodKey = `${new Date().getFullYear()}-${activeHoliday}`;
  const isDismissed = Boolean(dismissedKey && dismissedKey === periodKey && !localPreviewMode);

  const dismissBanner = useCallback(() => {
    setDismissedKey(periodKey);
    try {
      sessionStorage.setItem('fpb_celebration_dismissed', periodKey);
    } catch {}
  }, [periodKey]);

  const restoreBanner = useCallback(() => {
    setDismissedKey(null);
    try {
      sessionStorage.removeItem('fpb_celebration_dismissed');
    } catch {}
  }, []);

  const value = useMemo(
    () => ({
      config,
      activeHoliday,
      preset,
      activeWish,
      isLoading,
      isDismissed,
      dismissBanner,
      restoreBanner,
      refreshCelebration,
      setLocalPreviewMode,
      localPreviewMode,
    }),
    [
      config,
      activeHoliday,
      preset,
      activeWish,
      isLoading,
      isDismissed,
      dismissBanner,
      restoreBanner,
      refreshCelebration,
      localPreviewMode,
    ]
  );

  return <CelebrationContext.Provider value={value}>{children}</CelebrationContext.Provider>;
};

export const useCelebration = (): CelebrationContextValue => {
  const ctx = useContext(CelebrationContext);
  if (!ctx) {
    const fallbackHoliday = detectHolidayForDate(new Date());
    return {
      config: DEFAULT_CONFIG,
      activeHoliday: fallbackHoliday,
      preset: getCelebrationPreset(fallbackHoliday),
      activeWish: buildCuratedWish(fallbackHoliday),
      isLoading: false,
      isDismissed: false,
      dismissBanner: () => {},
      restoreBanner: () => {},
      refreshCelebration: async () => {},
      setLocalPreviewMode: () => {},
      localPreviewMode: null,
    };
  }
  return ctx;
};
