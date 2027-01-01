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
import {
  ResolvedCountryCalendar,
  ResolvedCountryHoliday,
  detectUserCountry,
  resolveCountrySeasonalCalendar,
  buildWishFromCountryHoliday,
} from '../utils/countryCalendar';
import { socket } from '../services/socket';
import { authFetch, fetchApiWithRetry } from '../services/authSession';

import { PromoEligibilityResult } from '../utils/celebrations';

export type PromosCenterTab = 'offers' | 'redeem' | 'enrolled';

export interface CustomerAccountSummary {
  id: string;
  label: string;
  type: string;
  last4: string;
  balance: number;
  currency: string;
  eligible?: boolean;
}

export interface ValidateOfferCodeResult {
  success: boolean;
  valid: boolean;
  promo?: SeasonalPromo;
  benefitSummary?: string;
  eligibility?: PromoEligibilityResult;
  alreadyEnrolled?: boolean;
  existingEnrollment?: PromoEnrollmentRecord | null;
  accounts?: CustomerAccountSummary[];
  error?: string;
}

interface EnrollPromoResult {
  success: boolean;
  alreadyEnrolled?: boolean;
  enrollment?: PromoEnrollmentRecord;
  error?: string;
}

interface RedeemOfferCodeParams {
  promoCode?: string;
  promoId?: string;
  accountId?: string;
  acceptedTerms?: boolean;
  source?: 'code_entry' | 'email_link' | 'direct_enroll';
}

interface CelebrationContextValue {
  config: CelebrationConfig;
  activeHoliday: HolidayId;
  preset: HolidayPreset | null;
  activeWish: CelebrationWishContent | null;
  countryCalendar: ResolvedCountryCalendar | null;
  countryHoliday: ResolvedCountryHoliday | null;
  userCountryCode: string;
  countryOverride: string | null;
  setCountryOverride: (code: string | null) => void;
  promos: SeasonalPromo[];
  featuredPromo: SeasonalPromo | null;
  enrollmentsByPromoId: Record<string, PromoEnrollmentRecord>;
  allEnrollments: PromoEnrollmentRecord[];
  customerAccounts: CustomerAccountSummary[];
  enrolledPromoIds: string[];
  isEnrollingId: string | null;
  isLoading: boolean;
  isDismissed: boolean;
  isPromosOpen: boolean;
  promosTab: PromosCenterTab;
  setPromosTab: (tab: PromosCenterTab) => void;
  prefilledOfferCode: string;
  setPrefilledOfferCode: (code: string) => void;
  openPromos: () => void;
  openPromosToTab: (tab: PromosCenterTab, prefillCode?: string) => void;
  closePromos: () => void;
  togglePromos: () => void;
  dismissBanner: () => void;
  restoreBanner: () => void;
  refreshCelebration: () => Promise<void>;
  refreshEnrollments: () => Promise<void>;
  refreshMyEnrollments: () => Promise<void>;
  validateOfferCode: (code: string) => Promise<ValidateOfferCodeResult>;
  redeemOfferCode: (params: RedeemOfferCodeParams) => Promise<EnrollPromoResult>;
  enrollInPromo: (promoId: string, accountId?: string) => Promise<EnrollPromoResult>;
  checkEnrollmentQualification: (enrollmentId: string) => Promise<EnrollPromoResult>;
  useEnrollmentWaiver: (enrollmentId: string, referenceNote?: string) => Promise<EnrollPromoResult>;
  cancelEnrollment: (enrollmentId: string) => Promise<EnrollPromoResult>;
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

function readStoredUserForCountry(): any {
  try {
    const keys = ['fpb_user_profile', 'fpb_current_user', 'user'];
    for (const k of keys) {
      const raw = localStorage.getItem(k);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    }
  } catch {}
  return null;
}

const CelebrationContext = createContext<CelebrationContextValue | undefined>(undefined);

export const CelebrationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<CelebrationConfig>(DEFAULT_CONFIG);
  const [serverWish, setServerWish] = useState<CelebrationWishContent | null>(null);
  const [serverCalendar, setServerCalendar] = useState<ResolvedCountryCalendar | null>(null);
  const [countryOverride, setCountryOverride] = useState<string | null>(null);
  const [serverPromos, setServerPromos] = useState<SeasonalPromo[]>([]);
  const [serverPromosHoliday, setServerPromosHoliday] = useState<HolidayId | null>(null);
  const [enrollmentsByPromoId, setEnrollmentsByPromoId] = useState<Record<string, PromoEnrollmentRecord>>({});
  const [allEnrollments, setAllEnrollments] = useState<PromoEnrollmentRecord[]>([]);
  const [customerAccounts, setCustomerAccounts] = useState<CustomerAccountSummary[]>([]);
  const [isEnrollingId, setIsEnrollingId] = useState<string | null>(null);
  const [localPreviewMode, setLocalPreviewMode] = useState<CelebrationMode | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPromosOpen, setIsPromosOpen] = useState<boolean>(false);
  const [promosTab, setPromosTab] = useState<PromosCenterTab>('offers');
  const [prefilledOfferCode, setPrefilledOfferCode] = useState<string>('');
  const [dismissedKey, setDismissedKey] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('fpb_celebration_dismissed');
    } catch {
      return null;
    }
  });

  const localDetection = useMemo(() => {
    if (countryOverride) return { code: countryOverride, source: 'override' as const };
    const stored = readStoredUserForCountry();
    return detectUserCountry(stored, { allowBrowserFallback: true });
  }, [countryOverride]);

  const userCountryCode = serverCalendar?.country?.code || localDetection.code || 'US';

  const countryCalendar = useMemo<ResolvedCountryCalendar>(() => {
    if (serverCalendar && (!countryOverride || serverCalendar.country.code === countryOverride)) {
      return serverCalendar;
    }
    return resolveCountrySeasonalCalendar(localDetection.code, new Date(), { allowBrowserFallback: true });
  }, [serverCalendar, countryOverride, localDetection.code]);

  const effectiveMode: CelebrationMode = localPreviewMode || config.mode || 'auto';
  const countryHoliday: ResolvedCountryHoliday | null =
    effectiveMode === 'auto' ? countryCalendar.activeHoliday : null;

  const activeHoliday: HolidayId = useMemo(() => {
    if (effectiveMode === 'auto' && countryHoliday) {
      return countryHoliday.mapsToHolidayId;
    }
    return resolveCelebrationHolidayId(effectiveMode, new Date());
  }, [effectiveMode, countryHoliday]);

  const preset = useMemo(() => getCelebrationPreset(activeHoliday), [activeHoliday]);

  const activeWish = useMemo(() => {
    if (activeHoliday === 'none') return null;
    if (effectiveMode === 'auto' && countryHoliday) {
      return buildWishFromCountryHoliday(countryHoliday);
    }
    if (serverWish && serverWish.holidayId === activeHoliday) {
      return serverWish;
    }
    return buildCuratedWish(activeHoliday);
  }, [activeHoliday, effectiveMode, countryHoliday, serverWish]);

  const promos = useMemo(() => {
    if (activeHoliday === 'none') return [];
    if (serverPromosHoliday === activeHoliday && serverPromos.length > 0) {
      return serverPromos.filter((p) => p.active);
    }
    if (serverPromosHoliday === activeHoliday && !localPreviewMode) {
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

  const syncEnrollmentIntoState = useCallback((record: PromoEnrollmentRecord) => {
    setAllEnrollments((prev) => {
      const idx = prev.findIndex((e) => e.id === record.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = record;
        return next;
      }
      return [record, ...prev];
    });
    setEnrollmentsByPromoId((prev) => {
      if (record.status === 'revoked') {
        const next = { ...prev };
        delete next[record.promoId];
        return next;
      }
      return { ...prev, [record.promoId]: record };
    });
  }, []);

  const refreshMyEnrollments = useCallback(async () => {
    try {
      const res = await authFetch('/api/promos/my-enrollments', { method: 'GET' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.enrollments)) {
        const list = data.enrollments as PromoEnrollmentRecord[];
        setAllEnrollments(list);
        const nextMap: Record<string, PromoEnrollmentRecord> = {};
        for (const enr of list) {
          if (enr?.promoId && enr.status !== 'revoked') nextMap[enr.promoId] = enr;
        }
        setEnrollmentsByPromoId(nextMap);
      }
      if (Array.isArray(data?.accounts)) {
        setCustomerAccounts(data.accounts as CustomerAccountSummary[]);
      }
    } catch {
      // Quietly ignore unauthenticated or transient errors
    }
  }, []);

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
          if (enr?.promoId && enr.status !== 'revoked') nextMap[enr.promoId] = enr;
        }
        setEnrollmentsByPromoId(nextMap);
      }
    } catch {
      // Ignore unauthenticated/transient errors quietly
    }
  }, [activeHoliday]);

  const refreshCelebration = useCallback(async () => {
    try {
      const hintCode = countryOverride || localDetection.code || '';
      const query = hintCode ? `?country=${encodeURIComponent(hintCode)}` : '';
      const res = await fetchApiWithRetry(`/api/celebrations/current${query}`, { method: 'GET' }, 1);
      if (res.ok) {
        const data = await res.json();
        if (data?.config) {
          setConfig((prev) => ({ ...prev, ...data.config }));
        }
        if (data?.wish) {
          setServerWish(data.wish);
        }
        if (data?.countryCalendar) {
          setServerCalendar(data.countryCalendar);
        }
        if (Array.isArray(data?.promos)) {
          setServerPromos(data.promos);
          setServerPromosHoliday(data.holidayId || resolveCelebrationHolidayId(data?.config?.mode || 'auto', new Date()));
        }
        const resolvedId = data?.countryHoliday?.mapsToHolidayId || resolveCelebrationHolidayId(data?.config?.mode || 'auto', new Date());
        setGlobalCelebrationLogoHoliday(resolvedId);
      }
    } catch {
      const fallback = detectHolidayForDate(new Date());
      setGlobalCelebrationLogoHoliday(fallback);
    } finally {
      setIsLoading(false);
    }
  }, [countryOverride, localDetection.code]);

  useEffect(() => {
    void refreshCelebration();
  }, [refreshCelebration]);

  useEffect(() => {
    if (activeHoliday !== 'none') {
      void refreshEnrollments();
    }
    void refreshMyEnrollments();
  }, [activeHoliday, refreshEnrollments, refreshMyEnrollments]);

  // Auto-open Offer Code redemption tab when arriving via email CTA deep-link (?offer=CODE)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const code = (params.get('offer') || params.get('offerCode') || params.get('promo') || '').trim();
      if (code) {
        setPrefilledOfferCode(code.toUpperCase());
        setPromosTab('redeem');
        setIsPromosOpen(true);
      }
    } catch {}
  }, []);

  const validateOfferCode = useCallback(async (code: string): Promise<ValidateOfferCodeResult> => {
    const trimmed = String(code || '').trim().toUpperCase();
    if (!trimmed || trimmed.length < 3) {
      return { success: false, valid: false, error: 'Enter a valid Offer Code (at least 3 characters).' };
    }
    try {
      const res = await authFetch('/api/promos/validate-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promoCode: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data?.accounts)) {
        setCustomerAccounts(data.accounts as CustomerAccountSummary[]);
      }
      if (!res.ok) {
        return {
          success: false,
          valid: false,
          error: data?.error || (res.status === 401 ? 'Please sign in to verify this offer code.' : 'Offer code could not be verified.'),
        };
      }
      return {
        success: true,
        valid: Boolean(data.valid),
        promo: data.promo,
        benefitSummary: data.benefitSummary,
        eligibility: data.eligibility,
        alreadyEnrolled: Boolean(data.alreadyEnrolled),
        existingEnrollment: data.existingEnrollment || null,
        accounts: data.accounts,
      };
    } catch (err: any) {
      return {
        success: false,
        valid: false,
        error: err?.message || 'Network error while verifying offer code.',
      };
    }
  }, []);

  const redeemOfferCode = useCallback(async (params: RedeemOfferCodeParams): Promise<EnrollPromoResult> => {
    const busyKey = params.promoId || params.promoCode || 'code_redeem';
    setIsEnrollingId(busyKey);
    try {
      const res = await authFetch('/api/promos/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error:
            data?.error ||
            (res.status === 401
              ? 'Please sign in to redeem this offer code.'
              : 'Unable to activate this offer right now. Please retry.'),
        };
      }
      const record: PromoEnrollmentRecord | undefined = data.enrollment;
      if (record?.promoId) {
        syncEnrollmentIntoState(record);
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
        error: err?.message || 'Network error while activating this offer.',
      };
    } finally {
      setIsEnrollingId(null);
    }
  }, [syncEnrollmentIntoState]);

  const enrollInPromo = useCallback(
    async (promoId: string, accountId?: string): Promise<EnrollPromoResult> => {
      if (!promoId) return { success: false, error: 'Missing offer identifier.' };
      return redeemOfferCode({ promoId, accountId, acceptedTerms: true, source: 'direct_enroll' });
    },
    [redeemOfferCode]
  );

  const checkEnrollmentQualification = useCallback(
    async (enrollmentId: string): Promise<EnrollPromoResult> => {
      setIsEnrollingId(enrollmentId);
      try {
        const res = await authFetch(`/api/promos/enrollments/${encodeURIComponent(enrollmentId)}/check-qualification`, {
          method: 'POST',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          return { success: false, error: data?.error || 'Unable to verify qualification.' };
        }
        if (data.enrollment) syncEnrollmentIntoState(data.enrollment);
        return { success: true, enrollment: data.enrollment };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Network error while checking qualification.' };
      } finally {
        setIsEnrollingId(null);
      }
    },
    [syncEnrollmentIntoState]
  );

  const useEnrollmentWaiver = useCallback(
    async (enrollmentId: string, referenceNote?: string): Promise<EnrollPromoResult> => {
      setIsEnrollingId(enrollmentId);
      try {
        const res = await authFetch(`/api/promos/enrollments/${encodeURIComponent(enrollmentId)}/use-waiver`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ referenceNote }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          return { success: false, error: data?.error || 'Unable to apply fee waiver.' };
        }
        if (data.enrollment) syncEnrollmentIntoState(data.enrollment);
        return { success: true, enrollment: data.enrollment };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Network error while applying fee waiver.' };
      } finally {
        setIsEnrollingId(null);
      }
    },
    [syncEnrollmentIntoState]
  );

  const cancelEnrollment = useCallback(
    async (enrollmentId: string): Promise<EnrollPromoResult> => {
      setIsEnrollingId(enrollmentId);
      try {
        const res = await authFetch(`/api/promos/enrollments/${encodeURIComponent(enrollmentId)}/cancel`, {
          method: 'POST',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          return { success: false, error: data?.error || 'Unable to cancel enrollment.' };
        }
        if (data.enrollment) syncEnrollmentIntoState(data.enrollment);
        return { success: true, enrollment: data.enrollment };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Network error while cancelling enrollment.' };
      } finally {
        setIsEnrollingId(null);
      }
    },
    [syncEnrollmentIntoState]
  );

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
  const openPromosToTab = useCallback((tab: PromosCenterTab, prefillCode?: string) => {
    if (prefillCode !== undefined) setPrefilledOfferCode(prefillCode.toUpperCase());
    setPromosTab(tab);
    setIsPromosOpen(true);
  }, []);
  const closePromos = useCallback(() => setIsPromosOpen(false), []);
  const togglePromos = useCallback(() => setIsPromosOpen((prev) => !prev), []);

  const value = useMemo(
    () => ({
      config,
      activeHoliday,
      preset,
      activeWish,
      countryCalendar,
      countryHoliday,
      userCountryCode,
      countryOverride,
      setCountryOverride,
      promos,
      featuredPromo,
      enrollmentsByPromoId,
      allEnrollments,
      customerAccounts,
      enrolledPromoIds,
      isEnrollingId,
      isLoading,
      isDismissed,
      isPromosOpen,
      promosTab,
      setPromosTab,
      prefilledOfferCode,
      setPrefilledOfferCode,
      openPromos,
      openPromosToTab,
      closePromos,
      togglePromos,
      dismissBanner,
      restoreBanner,
      refreshCelebration,
      refreshEnrollments,
      refreshMyEnrollments,
      validateOfferCode,
      redeemOfferCode,
      enrollInPromo,
      checkEnrollmentQualification,
      useEnrollmentWaiver,
      cancelEnrollment,
      setLocalPreviewMode,
      localPreviewMode,
    }),
    [
      config,
      activeHoliday,
      preset,
      activeWish,
      countryCalendar,
      countryHoliday,
      userCountryCode,
      countryOverride,
      promos,
      featuredPromo,
      enrollmentsByPromoId,
      allEnrollments,
      customerAccounts,
      enrolledPromoIds,
      isEnrollingId,
      isLoading,
      isDismissed,
      isPromosOpen,
      promosTab,
      prefilledOfferCode,
      openPromos,
      openPromosToTab,
      closePromos,
      togglePromos,
      dismissBanner,
      restoreBanner,
      refreshCelebration,
      refreshEnrollments,
      refreshMyEnrollments,
      validateOfferCode,
      redeemOfferCode,
      enrollInPromo,
      checkEnrollmentQualification,
      useEnrollmentWaiver,
      cancelEnrollment,
      localPreviewMode,
    ]
  );

  return <CelebrationContext.Provider value={value}>{children}</CelebrationContext.Provider>;
};

export const useCelebration = (): CelebrationContextValue => {
  const ctx = useContext(CelebrationContext);
  if (!ctx) {
    const fallbackCalendar = resolveCountrySeasonalCalendar(undefined, new Date(), { allowBrowserFallback: true });
    const fallbackHoliday = fallbackCalendar.activeHoliday?.mapsToHolidayId || detectHolidayForDate(new Date());
    const fallbackPromos = getDefaultPromosForHoliday(fallbackHoliday);
    return {
      config: DEFAULT_CONFIG,
      activeHoliday: fallbackHoliday,
      preset: getCelebrationPreset(fallbackHoliday),
      activeWish: fallbackCalendar.activeHoliday
        ? buildWishFromCountryHoliday(fallbackCalendar.activeHoliday)
        : buildCuratedWish(fallbackHoliday),
      countryCalendar: fallbackCalendar,
      countryHoliday: fallbackCalendar.activeHoliday,
      userCountryCode: fallbackCalendar.country.code,
      countryOverride: null,
      setCountryOverride: () => {},
      promos: fallbackPromos,
      featuredPromo: getFeaturedPromoForHoliday(fallbackPromos, fallbackHoliday),
      enrollmentsByPromoId: {},
      allEnrollments: [],
      customerAccounts: [],
      enrolledPromoIds: [],
      isEnrollingId: null,
      isLoading: false,
      isDismissed: false,
      isPromosOpen: false,
      promosTab: 'offers',
      setPromosTab: () => {},
      prefilledOfferCode: '',
      setPrefilledOfferCode: () => {},
      openPromos: () => {},
      openPromosToTab: () => {},
      closePromos: () => {},
      togglePromos: () => {},
      dismissBanner: () => {},
      restoreBanner: () => {},
      refreshCelebration: async () => {},
      refreshEnrollments: async () => {},
      refreshMyEnrollments: async () => {},
      validateOfferCode: async () => ({ success: false, valid: false, error: 'Provider unavailable.' }),
      redeemOfferCode: async () => ({ success: false, error: 'Provider unavailable.' }),
      enrollInPromo: async () => ({ success: false, error: 'Provider unavailable.' }),
      checkEnrollmentQualification: async () => ({ success: false, error: 'Provider unavailable.' }),
      useEnrollmentWaiver: async () => ({ success: false, error: 'Provider unavailable.' }),
      cancelEnrollment: async () => ({ success: false, error: 'Provider unavailable.' }),
      setLocalPreviewMode: () => {},
      localPreviewMode: null,
    };
  }
  return ctx;
};
