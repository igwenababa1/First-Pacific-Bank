import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  HolidayId,
  CelebrationMode,
  CelebrationConfig,
  CelebrationWishContent,
  HolidayPreset,
  SeasonalPromo,
  PromoEnrollmentRecord,
  resolveCelebrationHolidayId,
  getCelebrationPreset,
  buildCuratedWish,
  getDefaultPromosForHoliday,
  getFeaturedPromoForHoliday,
  setGlobalCelebrationLogoHoliday,
  detectHolidayForDate,
} from '../utils/celebrations';
import { socket } from '../services/socket';
import { authFetch, fetchApiWithRetry } from '../services/authSession';

interface EnrollPromoResult {
  success: boolean;
  alreadyEnrolled?: boolean;
  enrollment?: PromoEnrollmentRecord;
  error?: string;
}

interface CelebrationContextValue {
  config: CelebrationConfig;
  activeHoliday: HolidayId;
  preset: HolidayPreset | null;
  activeWish: CelebrationWishContent | null;
  promos: SeasonalPromo[];
  featuredPromo: SeasonalPromo | null;
  enrollmentsByPromoId: Record<string, PromoEnrollmentRecord>;
  enrolledPromoIds: string[];
  isEnrollingId: string | null;
  isLoading: boolean;
  isDismissed: boolean;
  isPromosOpen: boolean;
  openPromos: () => void;
  closePromos: () => void;
  togglePromos: () => void;
  dismissBanner: () => void;
  restoreBanner: () => void;
  refreshCelebration: () => Promise<void>;
  refreshEnrollments: () => Promise<void>;
  enrollInPromo: (promoId: string) => Promise<EnrollPromoResult>;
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
  const [serverPromos, setServerPromos] = useState<SeasonalPromo[]>([]);
  const [serverPromosHoliday, setServerPromosHoliday] = useState<HolidayId | null>(null);
  const [enrollmentsByPromoId, setEnrollmentsByPromoId] = useState<Record<string, PromoEnrollmentRecord>>({});
  const [isEnrollingId, setIsEnrollingId] = useState<string | null>(null);
  const [localPreviewMode, setLocalPreviewMode] = useState<CelebrationMode | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPromosOpen, setIsPromosOpen] = useState<boolean>(false);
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

  const promos = useMemo(() => {
    if (activeHoliday === 'none') return [];
    if (serverPromosHoliday === activeHoliday && serverPromos.length > 0) {
      return serverPromos.filter((p) => p.active);
    }
    if (serverPromosHoliday === activeHoliday && !localPreviewMode) {
      // Admin may have disabled all promos for this live holiday
      return [];
    }
    return getDefaultPromosForHoliday(activeHoliday).filter((p) => p.active);
  }, [activeHoliday, serverPromos, serverPromosHoliday, localPreviewMode]);

  const featuredPromo = useMemo(
    () => getFeaturedPromoForHoliday(promos, activeHoliday),
    [promos, activeHoliday]
  );

  const enrolledPromoIds = useMemo(
    () => Object.keys(enrollmentsByPromoId),
    [enrollmentsByPromoId]
  );

  // Keep FirstPacificLogo / PremiumReservedBankLogo globally synced
  useEffect(() => {
    setGlobalCelebrationLogoHoliday(activeHoliday);
  }, [activeHoliday]);

  const refreshEnrollments = useCallback(async () => {
    try {
      const queryHoliday = activeHoliday !== 'none' ? `?holidayId=${encodeURIComponent(activeHoliday)}` : '';
      const res = await authFetch(`/api/promos${queryHoliday}`, { method: 'GET' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.promos) && data?.holidayId) {
        setServerPromos(data.promos);
        setServerPromosHoliday(data.holidayId as HolidayId);
      }
      if (Array.isArray(data?.enrollments)) {
        const nextMap: Record<string, PromoEnrollmentRecord> = {};
        for (const enr of data.enrollments as PromoEnrollmentRecord[]) {
          if (enr?.promoId) nextMap[enr.promoId] = enr;
        }
        setEnrollmentsByPromoId(nextMap);
      }
    } catch {
      // Ignore unauthenticated/transient errors quietly
    }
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
        if (Array.isArray(data?.promos)) {
          setServerPromos(data.promos);
          setServerPromosHoliday(data.holidayId || resolveCelebrationHolidayId(data?.config?.mode || 'auto', new Date()));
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

  useEffect(() => {
    if (activeHoliday !== 'none') {
      void refreshEnrollments();
    }
  }, [activeHoliday, refreshEnrollments]);

  const enrollInPromo = useCallback(async (promoId: string): Promise<EnrollPromoResult> => {
    if (!promoId) return { success: false, error: 'Missing offer identifier.' };
    setIsEnrollingId(promoId);
    try {
      const res = await authFetch('/api/promos/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promoId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || (res.status === 401 ? 'Please sign in to enroll in this offer.' : 'Unable to enroll right now. Please retry.'),
        };
      }
      const record: PromoEnrollmentRecord | undefined = data.enrollment;
      if (record?.promoId) {
        setEnrollmentsByPromoId((prev) => ({ ...prev, [record.promoId]: record }));
      }
      if (data.promo?.id) {
        setServerPromos((prev) => {
          const exists = prev.some((p) => p.id === data.promo.id);
          if (!exists) return prev;
          return prev.map((p) => (p.id === data.promo.id ? { ...p, ...data.promo } : p));
        });
      }
      return {
        success: true,
        alreadyEnrolled: Boolean(data.alreadyEnrolled),
        enrollment: record,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Network error while enrolling in this offer.',
      };
    } finally {
      setIsEnrollingId(null);
    }
  }, []);

  // Real-time Socket.IO celebration & promo synchronization across all clients & admins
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
      void refreshCelebration();
    };

    const handleWishDispatched = (payload: any) => {
      if (payload?.wish) {
        setServerWish(payload.wish);
      }
      if (payload?.config) {
        setConfig((prev) => ({ ...prev, ...payload.config }));
      }
    };

    const handlePromosUpdated = (payload: any) => {
      if (Array.isArray(payload?.promos) && payload?.holidayId) {
        setServerPromos((prev) => {
          if (serverPromosHoliday && serverPromosHoliday !== payload.holidayId) {
            return prev;
          }
          return payload.promos;
        });
        setServerPromosHoliday(payload.holidayId as HolidayId);
      } else {
        void refreshCelebration();
      }
    };

    socket.on('celebration:config_updated', handleConfigUpdate);
    socket.on('celebration:wish_dispatched', handleWishDispatched);
    socket.on('celebration:promos_updated', handlePromosUpdated);

    return () => {
      socket.off('celebration:config_updated', handleConfigUpdate);
      socket.off('celebration:wish_dispatched', handleWishDispatched);
      socket.off('celebration:promos_updated', handlePromosUpdated);
    };
  }, [refreshCelebration, serverPromosHoliday]);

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

  const openPromos = useCallback(() => setIsPromosOpen(true), []);
  const closePromos = useCallback(() => setIsPromosOpen(false), []);
  const togglePromos = useCallback(() => setIsPromosOpen((prev) => !prev), []);

  const value = useMemo(
    () => ({
      config,
      activeHoliday,
      preset,
      activeWish,
      promos,
      featuredPromo,
      enrollmentsByPromoId,
      enrolledPromoIds,
      isEnrollingId,
      isLoading,
      isDismissed,
      isPromosOpen,
      openPromos,
      closePromos,
      togglePromos,
      dismissBanner,
      restoreBanner,
      refreshCelebration,
      refreshEnrollments,
      enrollInPromo,
      setLocalPreviewMode,
      localPreviewMode,
    }),
    [
      config,
      activeHoliday,
      preset,
      activeWish,
      promos,
      featuredPromo,
      enrollmentsByPromoId,
      enrolledPromoIds,
      isEnrollingId,
      isLoading,
      isDismissed,
      isPromosOpen,
      openPromos,
      closePromos,
      togglePromos,
      dismissBanner,
      restoreBanner,
      refreshCelebration,
      refreshEnrollments,
      enrollInPromo,
      localPreviewMode,
    ]
  );

  return <CelebrationContext.Provider value={value}>{children}</CelebrationContext.Provider>;
};

export const useCelebration = (): CelebrationContextValue => {
  const ctx = useContext(CelebrationContext);
  if (!ctx) {
    const fallbackHoliday = detectHolidayForDate(new Date());
    const fallbackPromos = getDefaultPromosForHoliday(fallbackHoliday);
    return {
      config: DEFAULT_CONFIG,
      activeHoliday: fallbackHoliday,
      preset: getCelebrationPreset(fallbackHoliday),
      activeWish: buildCuratedWish(fallbackHoliday),
      promos: fallbackPromos,
      featuredPromo: getFeaturedPromoForHoliday(fallbackPromos, fallbackHoliday),
      enrollmentsByPromoId: {},
      enrolledPromoIds: [],
      isEnrollingId: null,
      isLoading: false,
      isDismissed: false,
      isPromosOpen: false,
      openPromos: () => {},
      closePromos: () => {},
      togglePromos: () => {},
      dismissBanner: () => {},
      restoreBanner: () => {},
      refreshCelebration: async () => {},
      refreshEnrollments: async () => {},
      enrollInPromo: async () => ({ success: false, error: 'Provider unavailable.' }),
      setLocalPreviewMode: () => {},
      localPreviewMode: null,
    };
  }
  return ctx;
};
