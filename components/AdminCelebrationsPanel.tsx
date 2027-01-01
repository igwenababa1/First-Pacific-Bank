import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Gift,
  Sparkles,
  Mail,
  MessageSquare,
  Bell,
  Calendar,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Sliders,
  Monitor,
  Smartphone,
  Code2,
  Copy,
  Check,
} from 'lucide-react';
import {
  HolidayId,
  CelebrationMode,
  CelebrationConfig,
  CelebrationWishContent,
  SeasonalPromo,
  ALL_HOLIDAY_OPTIONS,
  HOLIDAY_PRESETS,
  resolveCelebrationHolidayId,
  getCelebrationPreset,
  buildCuratedWish,
  getFeaturedPromoForHoliday,
} from '../utils/celebrations';
import { useCelebration } from '../contexts/CelebrationContext';
import {
  getAllSupportedCountries,
  resolveCountrySeasonalCalendar,
  detectUserCountry,
} from '../utils/countryCalendar';
import { authFetch } from '../services/authSession';
import { generateHolidayCelebrationEmail } from '../services/emailService';
import { FirstPacificLogo } from './Icons';
import { AdminPromosManager } from './AdminPromosManager';

interface DispatchHistoryEntry {
  id: string;
  timestamp?: string;
  dispatchedAt?: string;
  holidayId: HolidayId;
  holidayName?: string;
  recipientEmail?: string;
  email?: string;
  recipientName?: string;
  name?: string;
  recipientPhone?: string | null;
  phone?: string | null;
  emailSent: boolean;
  smsSent: boolean;
  noticeCreated?: boolean;
  noticeSent?: boolean;
  source?: string;
}

interface AdminCelebrationsPanelProps {
  allUsers?: any[];
  addToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

const TONE_OPTIONS = [
  { id: 'warm_executive', label: 'Warm & Executive (Recommended)' },
  { id: 'heartfelt_festive', label: 'Heartfelt & Festive' },
  { id: 'refined_private_bank', label: 'Refined Private Banking' },
  { id: 'crisp_modern', label: 'Crisp & Modern' },
];

export const AdminCelebrationsPanel: React.FC<AdminCelebrationsPanelProps> = ({
  allUsers = [],
  addToast,
}) => {
  const {
    config: contextConfig,
    activeHoliday: contextActiveHoliday,
    activeWish: contextWish,
    refreshCelebration,
    setLocalPreviewMode,
    localPreviewMode,
  } = useCelebration();

  const [config, setConfig] = useState<CelebrationConfig>(contextConfig);
  const [selectedInspectHoliday, setSelectedInspectHoliday] = useState<HolidayId>(
    contextActiveHoliday !== 'none' ? contextActiveHoliday : 'christmas'
  );
  const [wishesByHoliday, setWishesByHoliday] = useState<Record<string, CelebrationWishContent>>({});
  const [dispatchHistory, setDispatchHistory] = useState<DispatchHistoryEntry[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState<boolean>(false);

  // Editable wish draft fields
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailHeadline, setEmailHeadline] = useState<string>('');
  const [emailBodyText, setEmailBodyText] = useState<string>('');
  const [smsMessage, setSmsMessage] = useState<string>('');
  const [noticeTitle, setNoticeTitle] = useState<string>('');
  const [noticeMessage, setNoticeMessage] = useState<string>('');
  const [wishSource, setWishSource] = useState<'gemini' | 'curated' | 'custom'>('curated');

  // Gemini generation controls
  const [tone, setTone] = useState<string>('warm_executive');
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isSavingConfig, setIsSavingConfig] = useState<boolean>(false);
  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [forceResend, setForceResend] = useState<boolean>(false);
  const [dispatchSendEmail, setDispatchSendEmail] = useState<boolean>(true);
  const [dispatchSendSms, setDispatchSendSms] = useState<boolean>(true);
  const [dispatchSendNotice, setDispatchSendNotice] = useState<boolean>(true);

  // Live Email & SMS preview controls
  const [previewChannel, setPreviewChannel] = useState<'email' | 'sms' | 'banner' | 'html'>('email');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewRecipientName, setPreviewRecipientName] = useState<string>('Elena Vance');
  const [previewCountryCode, setPreviewCountryCode] = useState<string>('US');
  const [copiedHtml, setCopiedHtml] = useState<boolean>(false);
  const [adminPromos, setAdminPromos] = useState<SeasonalPromo[]>([]);
  const supportedCountries = useMemo(() => getAllSupportedCountries(), []);
  const previewCountryCalendar = useMemo(
    () => resolveCountrySeasonalCalendar(previewCountryCode, new Date()),
    [previewCountryCode]
  );
  const previewCountryHoliday = previewCountryCalendar.activeHoliday;

  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const notify = useCallback(
    (text: string, type: 'success' | 'error' | 'info' = 'info') => {
      setStatusFeedback({ type, text });
      if (addToast) {
        addToast(text, type);
      }
    },
    [addToast]
  );

  const hydrateDraftFromWish = useCallback((holidayId: HolidayId, vaultMap: Record<string, CelebrationWishContent>) => {
    if (holidayId === 'none') return;
    const wish =
      vaultMap[holidayId] ||
      (contextWish && contextWish.holidayId === holidayId ? contextWish : null) ||
      buildCuratedWish(holidayId);
    if (!wish) return;
    setEmailSubject(wish.emailSubject || '');
    setEmailHeadline(wish.emailHeadline || '');
    setEmailBodyText((wish.emailParagraphs || []).join('\n\n'));
    setSmsMessage(wish.smsMessage || '');
    setNoticeTitle(wish.noticeTitle || '');
    setNoticeMessage(wish.noticeMessage || '');
    setWishSource((wish.source as 'gemini' | 'curated' | 'custom') || 'curated');
  }, [contextWish]);

  const fetchCelebrationLogs = useCallback(async () => {
    setIsLoadingLogs(true);
    try {
      const res = await authFetch('/api/admin/celebrations/logs');
      if (res.ok) {
        const data = await res.json();
        if (data?.config) {
          setConfig(data.config);
        }
        const map = data?.wishesByHoliday || {};
        setWishesByHoliday(map);
        if (Array.isArray(data?.dispatchHistory)) {
          setDispatchHistory(data.dispatchHistory);
        }
        const resolved = resolveCelebrationHolidayId(data?.config?.mode || 'auto', new Date());
        const inspectTarget: HolidayId =
          resolved !== 'none'
            ? resolved
            : selectedInspectHoliday !== 'none'
            ? selectedInspectHoliday
            : 'christmas';
        setSelectedInspectHoliday(inspectTarget);
        hydrateDraftFromWish(inspectTarget, map);
      }
    } catch (err) {
      console.warn('Unable to load celebration logs:', err);
    } finally {
      setIsLoadingLogs(false);
    }
  }, [hydrateDraftFromWish, selectedInspectHoliday]);

  useEffect(() => {
    void fetchCelebrationLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectInspectHoliday = (nextHoliday: HolidayId) => {
    if (nextHoliday === 'none') return;
    setSelectedInspectHoliday(nextHoliday);
    hydrateDraftFromWish(nextHoliday, wishesByHoliday);
  };

  const handleSaveConfig = async (patch: Partial<CelebrationConfig>) => {
    const nextConfig: CelebrationConfig = {
      ...config,
      ...patch,
    };
    setConfig(nextConfig);
    setIsSavingConfig(true);
    try {
      const res = await authFetch('/api/admin/celebrations/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to update celebration mode');
      }
      if (data.config) setConfig(data.config);
      if (data.holidayId && data.holidayId !== 'none') {
        setSelectedInspectHoliday(data.holidayId);
        if (data.wish) {
          setWishesByHoliday((prev) => ({ ...prev, [data.holidayId]: data.wish }));
          hydrateDraftFromWish(data.holidayId, { ...wishesByHoliday, [data.holidayId]: data.wish });
        }
      }
      setLocalPreviewMode(null);
      await refreshCelebration();
      const label =
        ALL_HOLIDAY_OPTIONS.find((o) => o.id === nextConfig.mode)?.label || nextConfig.mode;
      notify(`Active celebration mode updated to "${label}" across the entire portal.`, 'success');
    } catch (err: any) {
      notify(err?.message || 'Unable to save celebration settings.', 'error');
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleGenerateWish = async () => {
    if (selectedInspectHoliday === 'none') {
      notify('Select an active holiday preset before generating wishes.', 'error');
      return;
    }
    setIsGenerating(true);
    try {
      const res = await authFetch('/api/admin/celebrations/generate-wish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          holidayId: selectedInspectHoliday,
          tone,
          customPrompt: customPrompt.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.wish) {
        throw new Error(data?.error || 'Failed to generate seasonal wish');
      }
      const nextWish: CelebrationWishContent = data.wish;
      setWishesByHoliday((prev) => ({ ...prev, [selectedInspectHoliday]: nextWish }));
      hydrateDraftFromWish(selectedInspectHoliday, {
        ...wishesByHoliday,
        [selectedInspectHoliday]: nextWish,
      });
      await refreshCelebration();
      notify(
        data.geminiPowered
          ? `Fresh ${nextWish.holidayName} wishes crafted for Email, SMS, and Customer Notice.`
          : `Curated ${nextWish.holidayName} wishes refreshed for Email, SMS, and Customer Notice.`,
        'success'
      );
    } catch (err: any) {
      notify(err?.message || 'Wish generation encountered an error.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDispatchAll = async () => {
    if (selectedInspectHoliday === 'none') {
      notify('Choose a holiday preset to send customer wishes.', 'error');
      return;
    }
    setIsDispatching(true);
    try {
      const preset = getCelebrationPreset(selectedInspectHoliday);
      const customWishPayload: CelebrationWishContent = {
        holidayId: selectedInspectHoliday,
        holidayName: preset?.name || selectedInspectHoliday,
        emailSubject: emailSubject.trim() || preset?.defaultWish.emailSubject || 'Seasonal Greetings',
        emailHeadline: emailHeadline.trim() || preset?.defaultWish.emailHeadline || 'Warm Holiday Wishes',
        emailParagraphs: emailBodyText
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean),
        smsMessage: smsMessage.trim() || preset?.defaultWish.smsMessage || 'Warm Holiday Wishes from First Pacific Bank',
        noticeTitle: noticeTitle.trim() || preset?.defaultWish.noticeTitle || 'Season’s Greetings',
        noticeMessage: noticeMessage.trim() || preset?.defaultWish.noticeMessage || 'Warm wishes from First Pacific Bank.',
        source: wishSource === 'gemini' ? 'gemini' : 'custom',
        generatedAt: new Date().toISOString(),
      };

      const res = await authFetch('/api/admin/celebrations/dispatch-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          holidayId: selectedInspectHoliday,
          forceResend,
          sendEmail: dispatchSendEmail,
          sendSms: dispatchSendSms,
          sendNotice: dispatchSendNotice,
          customWish: customWishPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Holiday dispatch failed');
      }

      if (Array.isArray(data.dispatchHistory)) {
        setDispatchHistory(data.dispatchHistory);
      } else {
        await fetchCelebrationLogs();
      }
      await refreshCelebration();

      notify(
        `Sent ${preset?.shortTitle || selectedInspectHoliday} wishes to ${data.totalCustomers ?? 0} customers (${data.emailsSent ?? 0} emails, ${data.smsSent ?? 0} SMS, ${data.noticesCreated ?? 0} notices; ${data.skippedAlreadySent ?? 0} skipped).`,
        'success'
      );
    } catch (err: any) {
      notify(err?.message || 'Unable to dispatch holiday wishes.', 'error');
    } finally {
      setIsDispatching(false);
    }
  };

  const resolvedLiveHoliday = resolveCelebrationHolidayId(config.mode, new Date());
  const previewHolidayId: HolidayId =
    localPreviewMode && localPreviewMode !== 'auto'
      ? localPreviewMode
      : selectedInspectHoliday;
  const activePreset = getCelebrationPreset(
    selectedInspectHoliday !== 'none' ? selectedInspectHoliday : 'christmas'
  );
  const realClientCount = useMemo(() => {
    if (!Array.isArray(allUsers)) return 0;
    return allUsers.filter((u) => {
      const role = u?.role || u?.profile?.role;
      const email = String(u?.email || u?.profile?.email || '').toLowerCase();
      return role !== 'admin' && !email.includes('lawrenceconsultantsorg.org');
    }).length;
  }, [allUsers]);

  const draftWishPreview = useMemo<CelebrationWishContent>(() => {
    const preset = activePreset || HOLIDAY_PRESETS.christmas;
    const targetHoliday: HolidayId = selectedInspectHoliday !== 'none' ? selectedInspectHoliday : 'christmas';
    const paragraphs = emailBodyText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    return {
      holidayId: targetHoliday,
      holidayName: preset.name,
      emailSubject: emailSubject.trim() || preset.defaultWish.emailSubject,
      emailHeadline: emailHeadline.trim() || preset.defaultWish.emailHeadline,
      emailParagraphs: paragraphs.length > 0 ? paragraphs : preset.defaultWish.emailParagraphs,
      smsMessage: smsMessage.trim() || preset.defaultWish.smsMessage,
      noticeTitle: noticeTitle.trim() || preset.defaultWish.noticeTitle,
      noticeMessage: noticeMessage.trim() || preset.defaultWish.noticeMessage,
      source: wishSource,
      generatedAt: new Date().toISOString(),
    };
  }, [activePreset, selectedInspectHoliday, emailSubject, emailHeadline, emailBodyText, smsMessage, noticeTitle, noticeMessage, wishSource]);

  const previewFeaturedPromo = useMemo(() => {
    const targetHoliday: HolidayId = selectedInspectHoliday !== 'none' ? selectedInspectHoliday : 'christmas';
    return getFeaturedPromoForHoliday(adminPromos, targetHoliday);
  }, [adminPromos, selectedInspectHoliday]);

  const previewEmailHtml = useMemo(() => {
    const targetHoliday: HolidayId = selectedInspectHoliday !== 'none' ? selectedInspectHoliday : 'christmas';
    const safeName = previewRecipientName.trim() || 'Valued Client';
    const effectiveCountryHoliday =
      config.mode === 'auto' || previewCountryHoliday?.mapsToHolidayId === targetHoliday
        ? previewCountryHoliday
        : null;
    const rawHtml = generateHolidayCelebrationEmail({
      recipientName: safeName,
      recipientCountry: previewCountryCode,
      holidayId: targetHoliday,
      wish: draftWishPreview,
      countryHoliday: effectiveCountryHoliday,
      countryCalendar: previewCountryCalendar,
      featuredPromo: previewFeaturedPromo,
      brandOptions: {
        customIssuer: 'First Pacific Bank',
        celebrationHoliday: targetHoliday,
      },
    });
    if (typeof window !== 'undefined') {
      const origin = window.location.origin;
      return rawHtml.replace(/(src|href)=["']\/([^"']+)["']/g, `$1="${origin}/$2"`);
    }
    return rawHtml;
  }, [selectedInspectHoliday, previewRecipientName, previewCountryCode, previewCountryCalendar, previewCountryHoliday, config.mode, draftWishPreview, previewFeaturedPromo]);

  const previewSmsText = useMemo(() => {
    const firstName = (previewRecipientName.trim() || 'Client').split(/\s+/)[0] || 'Client';
    const raw = draftWishPreview.smsMessage || '';
    return raw.toLowerCase().startsWith('dear ') ? raw : `Dear ${firstName}, ${raw}`;
  }, [previewRecipientName, draftWishPreview]);

  const smsSegmentCount = useMemo(() => {
    const len = previewSmsText.length;
    if (len === 0) return 0;
    return len <= 160 ? 1 : Math.ceil(len / 153);
  }, [previewSmsText]);

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
              <FirstPacificLogo
                celebrationHoliday={previewHolidayId}
                className="w-11 h-11"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Seasonal Celebrations & Holiday Wishes Studio
                </h2>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                  Live Active: {resolvedLiveHoliday === 'none' ? 'Standard Mode' : HOLIDAY_PRESETS[resolvedLiveHoliday]?.shortTitle}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                Control holiday logo crests (Santa cap &amp; gift box, New Year starburst, Lover&apos;s Day heart, Easter crest), seasonal customer banners, and automated personalized Email &amp; SMS wishes across First Pacific Bank.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setLocalPreviewMode(
                  localPreviewMode === selectedInspectHoliday ? null : selectedInspectHoliday
                )
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                localPreviewMode === selectedInspectHoliday
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                  : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              {localPreviewMode === selectedInspectHoliday ? 'Exit Local Preview' : 'Preview on Portal'}
            </button>
            <button
              type="button"
              onClick={() => void fetchCelebrationLogs()}
              disabled={isLoadingLogs}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLogs ? 'animate-spin' : ''}`} />
              Sync State
            </button>
          </div>
        </div>

        {statusFeedback && (
          <div
            className={`mt-4 flex items-start gap-2.5 rounded-xl px-4 py-3 text-xs font-medium border ${
              statusFeedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-700/60'
                : statusFeedback.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-700/60'
                : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {statusFeedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{statusFeedback.text}</span>
          </div>
        )}
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Holiday Calendar Switcher, Automation Switches & Logo Preview */}
        <div className="xl:col-span-5 space-y-6">
          {/* Global Celebration Mode Selector */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Portal-Wide Holiday Theme
                </h3>
              </div>
              {isSavingConfig && (
                <span className="text-xs text-slate-500 dark:text-slate-400">Saving...</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ALL_HOLIDAY_OPTIONS.map((option) => {
                const isSelectedMode = config.mode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={isSavingConfig}
                    onClick={() => void handleSaveConfig({ mode: option.id as CelebrationMode })}
                    className={`text-left px-3 py-2.5 rounded-xl border transition cursor-pointer ${
                      isSelectedMode
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">{option.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 truncate ${
                        isSelectedMode
                          ? 'text-slate-300 dark:text-slate-600'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {option.windowLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Automated Delivery & Visual Switches */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3.5">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Automated Customer Greetings
              </h3>
            </div>

            {[
              {
                key: 'autoSendEmail' as const,
                label: 'Auto-Send Holiday Emails',
                desc: 'Automatically send white-branded First Pacific Bank holiday emails once per season.',
                icon: Mail,
              },
              {
                key: 'autoSendSms' as const,
                label: 'Auto-Send Holiday SMS',
                desc: 'Send short personalized seasonal SMS greetings to verified customer numbers.',
                icon: MessageSquare,
              },
              {
                key: 'autoCreateNotice' as const,
                label: 'Customer Dashboard & Inbox Notice',
                desc: 'Push real-time seasonal greeting notice into every customer inbox & top banner.',
                icon: Bell,
              },
              {
                key: 'showAmbientEffects' as const,
                label: 'Subtle Seasonal Atmosphere',
                desc: 'Show gentle snowfall, golden sparkles, or autumn petals (respects reduced motion).',
                icon: Sparkles,
              },
            ].map((item) => {
              const Icon = item.icon;
              const enabled = Boolean(config[item.key]);
              return (
                <div
                  key={item.key}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-slate-600 dark:text-slate-300 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    disabled={isSavingConfig}
                    onClick={() => void handleSaveConfig({ [item.key]: !enabled })}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-4' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Festive Bank Logo Crest Preview (Light & Dark) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Festive Logo Crest Preview
                </h3>
              </div>
              <select
                value={selectedInspectHoliday}
                onChange={(e) => handleSelectInspectHoliday(e.target.value as HolidayId)}
                className="text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-2.5 py-1.5"
              >
                {Object.values(HOLIDAY_PRESETS).map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col items-center justify-center gap-2">
                <FirstPacificLogo
                  celebrationHoliday={selectedInspectHoliday}
                  className="w-14 h-14"
                />
                <span className="text-[11px] font-semibold text-slate-700">Light Surface</span>
              </div>
              <div data-keep-dark="true" className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col items-center justify-center gap-2">
                <FirstPacificLogo
                  celebrationHoliday={selectedInspectHoliday}
                  className="w-14 h-14"
                />
                <span className="text-[11px] font-semibold text-slate-200">Dark Surface</span>
              </div>
            </div>

            {activePreset && (
              <>
                <div data-keep-dark="true" className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 aspect-[16/9]">
                  <img
                    src={activePreset.bannerImageUrl}
                    alt={activePreset.bannerAlt}
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-200 truncate">
                        Aligned Email &amp; Web Banner
                      </p>
                      <p className="text-xs font-serif italic text-white truncate">
                        {activePreset.bannerCaption}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-950/60 border border-white/20 text-white/90">
                      16:9 HD
                    </span>
                  </div>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span>
                    Ornament: <strong className="text-slate-900 dark:text-white">{activePreset.ornamentLabel}</strong>
                  </span>
                  <span className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                    {activePreset.seasonWindowLabel}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Column: AI Holiday Wish Composer & Broadcast Trigger */}
        <div className="xl:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Holiday Wish Composer — {activePreset?.shortTitle || 'Seasonal'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Craft or regenerate warm seasonal greetings for Email, SMS, and Customer Notices, then broadcast to all customers.
                </p>
              </div>
              <span className="self-start sm:self-center text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Source: {wishSource}
              </span>
            </div>

            {/* AI Generation Bar */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Greeting Tone
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-2.5 py-2"
                  >
                    {TONE_OPTIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Optional Seasonal Focus
                  </label>
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="e.g., Thank clients for 2026 milestones & wish prosperity"
                    className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-3 flex items-end">
                  <button
                    type="button"
                    onClick={() => void handleGenerateWish()}
                    disabled={isGenerating}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                    {isGenerating ? 'Crafting...' : 'Generate Fresh Wish'}
                  </button>
                </div>
              </div>
            </div>

            {/* Editable Email / SMS / Notice Fields */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Email Subject
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => {
                      setEmailSubject(e.target.value);
                      setWishSource('custom');
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white px-3 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Email Headline
                  </label>
                  <input
                    type="text"
                    value={emailHeadline}
                    onChange={(e) => {
                      setEmailHeadline(e.target.value);
                      setWishSource('custom');
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white px-3 py-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Email Greeting Letter (blank line separates paragraphs)
                </label>
                <textarea
                  rows={5}
                  value={emailBodyText}
                  onChange={(e) => {
                    setEmailBodyText(e.target.value);
                    setWishSource('custom');
                  }}
                  className="w-full text-xs leading-relaxed rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white px-3.5 py-2.5"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    SMS Holiday Greeting
                  </label>
                  <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {smsMessage.length} chars
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={smsMessage}
                  onChange={(e) => {
                    setSmsMessage(e.target.value);
                    setWishSource('custom');
                  }}
                  className="w-full text-xs leading-relaxed rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white px-3.5 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Customer Banner & Notice Title
                  </label>
                  <input
                    type="text"
                    value={noticeTitle}
                    onChange={(e) => {
                      setNoticeTitle(e.target.value);
                      setWishSource('custom');
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white px-3 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Customer Banner & Notice Message
                  </label>
                  <input
                    type="text"
                    value={noticeMessage}
                    onChange={(e) => {
                      setNoticeMessage(e.target.value);
                      setWishSource('custom');
                    }}
                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white px-3 py-2.5"
                  />
                </div>
              </div>
            </div>

            {/* Broadcast Options & Action Button */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-200">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dispatchSendEmail}
                    onChange={(e) => setDispatchSendEmail(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600"
                  />
                  Send HTML Email
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dispatchSendSms}
                    onChange={(e) => setDispatchSendSms(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600"
                  />
                  Send SMS
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dispatchSendNotice}
                    onChange={(e) => setDispatchSendNotice(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600"
                  />
                  Push Dashboard &amp; Inbox Notice
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceResend}
                    onChange={(e) => setForceResend(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600"
                  />
                  <span>Override Duplicate Protection (resend to already-wished clients)</span>
                </label>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Registered customer accounts loaded:{' '}
                  <strong className="text-slate-900 dark:text-white">{realClientCount}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => void handleDispatchAll()}
                  disabled={
                    isDispatching ||
                    (!dispatchSendEmail && !dispatchSendSms && !dispatchSendNotice)
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-700 hover:bg-rose-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white shadow-sm transition cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isDispatching
                    ? 'Sending Holiday Wishes...'
                    : `Wish All Customers Now (${activePreset?.shortTitle || 'Holiday'})`}
                </button>
              </div>
            </div>
          </div>

          {/* Live HTML Email, SMS & Customer Banner Preview */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  Live Delivery Preview
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Real-time preview of what customers receive before you broadcast.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
                  {([
                    { id: 'email', label: 'Email', icon: Mail },
                    { id: 'sms', label: 'SMS', icon: MessageSquare },
                    { id: 'banner', label: 'Banner', icon: Bell },
                    { id: 'html', label: 'HTML Code', icon: Code2 },
                  ] as const).map((tab) => {
                    const Icon = tab.icon;
                    const active = previewChannel === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewChannel(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {previewChannel === 'email' && (
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('desktop')}
                      title="Desktop preview"
                      className={`p-1.5 rounded-md cursor-pointer transition ${
                        previewViewport === 'desktop'
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('mobile')}
                      title="Mobile preview"
                      className={`p-1.5 rounded-md cursor-pointer transition ${
                        previewViewport === 'mobile'
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 rounded-xl px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-semibold text-slate-500 dark:text-slate-400 shrink-0">Preview Recipient:</span>
                <input
                  type="text"
                  value={previewRecipientName}
                  onChange={(e) => setPreviewRecipientName(e.target.value)}
                  placeholder="Customer name"
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-xs text-slate-900 dark:text-white w-36"
                />
                <select
                  aria-label="Preview country calendar"
                  value={previewCountryCode}
                  onChange={(e) => {
                    const code = e.target.value;
                    setPreviewCountryCode(code);
                    const sampleUser = Array.isArray(allUsers)
                      ? allUsers.find((u) => detectUserCountry(u).code === code)
                      : null;
                    if (sampleUser?.name || sampleUser?.profile?.name) {
                      setPreviewRecipientName(sampleUser.name || sampleUser.profile.name);
                    }
                  }}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-xs font-medium text-slate-900 dark:text-white"
                >
                  {supportedCountries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name} ({c.hemisphere === 'south' ? 'South' : c.hemisphere === 'tropical' ? 'Tropical' : 'North'})
                    </option>
                  ))}
                </select>
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {previewCountryCalendar.season.seasonName}
                  {previewCountryHoliday ? ` · ${previewCountryHoliday.shortTitle}` : ''}
                </span>
              </div>
              {previewChannel === 'email' && (
                <span className="text-[11px] text-slate-600 dark:text-slate-300 truncate max-w-full">
                  <strong>Subject:</strong> {draftWishPreview.emailSubject}
                </span>
              )}
              {previewChannel === 'sms' && (
                <span className="text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                  {previewSmsText.length} chars · {smsSegmentCount} SMS {smsSegmentCount === 1 ? 'segment' : 'segments'}
                </span>
              )}
              {previewChannel === 'html' && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(previewEmailHtml);
                      setCopiedHtml(true);
                      setTimeout(() => setCopiedHtml(false), 2000);
                    } catch {
                      notify('Unable to copy HTML automatically; select and copy from the code box below.', 'info');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {copiedHtml ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedHtml ? 'Copied HTML' : 'Copy HTML'}
                </button>
              )}
            </div>

            {previewChannel === 'email' ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-3 flex justify-center overflow-x-auto">
                <div
                  className={`bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden transition-all duration-200 ${
                    previewViewport === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
                  }`}
                >
                  <iframe
                    title="Holiday email preview"
                    sandbox=""
                    srcDoc={previewEmailHtml}
                    className="w-full h-[680px] bg-white border-0"
                  />
                </div>
              </div>
            ) : previewChannel === 'sms' ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 p-6 flex justify-center">
                <div className="w-[320px] max-w-full rounded-[2rem] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
                    <div className="flex items-center gap-2">
                      <FirstPacificLogo celebrationHoliday={selectedInspectHoliday} className="w-6 h-6" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">First Pacific Bank</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">Verified SMS Sender</p>
                      </div>
                    </div>
                    <span className="text-[10px] tabular-nums text-slate-400">Now</span>
                  </div>
                  <div className="p-4 space-y-2 bg-white dark:bg-slate-900 min-h-[160px]">
                    <div className="inline-block max-w-[92%] rounded-2xl rounded-tl-sm bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-3.5 py-2.5 text-xs leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
                      {previewSmsText}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 pl-1 tabular-nums">
                      Delivered via First Pacific SMS Gateway · {smsSegmentCount} {smsSegmentCount === 1 ? 'segment' : 'segments'}
                    </p>
                  </div>
                </div>
              </div>
            ) : previewChannel === 'html' ? (
              <div data-keep-dark="true" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 p-4 overflow-auto max-h-[680px]">
                <pre className="text-[11px] leading-relaxed font-mono text-slate-200 whitespace-pre-wrap break-all">
                  {previewEmailHtml}
                </pre>
              </div>
            ) : (
              <div data-keep-dark="true" className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/15 bg-slate-950 text-white shadow-md">
                {activePreset && (
                  <>
                    <img
                      src={previewCountryHoliday?.bannerImageUrl || activePreset.bannerImageUrl}
                      alt={previewCountryHoliday?.bannerAlt || activePreset.bannerAlt}
                      className="absolute inset-0 w-full h-full object-cover object-center"
                    />
                    <div className={`absolute inset-0 bg-gradient-to-r ${activePreset.scrimGradientClass}`} />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-slate-950/35" />
                    <div className={`relative z-10 h-[3px] w-full bg-gradient-to-r ${activePreset.topAccentGradient}`} />
                  </>
                )}
                <div className="relative z-10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div className="p-1.5 rounded-xl bg-slate-950/45 border border-white/20 backdrop-blur-sm shrink-0">
                      <FirstPacificLogo
                        celebrationHoliday={selectedInspectHoliday}
                        className="w-10 h-10"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-amber-200">
                          {previewCountryCalendar.country.flag} {previewCountryHoliday?.badgeText || activePreset?.badgeText || 'Seasonal Notice'}
                        </p>
                        <span className="text-white/40">·</span>
                        <span className="text-[11px] text-white/80">{previewCountryCalendar.season.label}</span>
                      </div>
                      <h4 className="text-base sm:text-lg font-serif font-bold text-white mt-0.5 drop-shadow-sm">
                        {previewCountryHoliday?.noticeTitle || draftWishPreview.noticeTitle}
                      </h4>
                      <p className="text-xs mt-1 leading-relaxed text-white/85 max-w-xl">
                        {(previewRecipientName.trim() || 'Valued Client').split(/\s+/)[0]}, {previewCountryHoliday?.noticeMessage || draftWishPreview.noticeMessage}
                      </p>
                      <p className="text-[10.5px] italic font-serif text-white/65 mt-1.5">
                        {previewCountryHoliday?.bannerCaption || activePreset?.bannerCaption}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <span className="px-3 py-2 rounded-xl text-[11px] font-semibold bg-white text-slate-950 shadow-sm whitespace-nowrap">
                      Read Holiday Wish
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Delivery Ledger Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Holiday Greeting Delivery Ledger
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verified automatic and manual seasonal dispatches per customer.
                </p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {dispatchHistory.length} records
              </span>
            </div>

            {dispatchHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No holiday dispatches recorded yet. Use &ldquo;Wish All Customers Now&rdquo; or let automatic holiday detection send on schedule.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pr-3 font-semibold">Timestamp</th>
                      <th className="py-2.5 pr-3 font-semibold">Customer</th>
                      <th className="py-2.5 pr-3 font-semibold">Holiday</th>
                      <th className="py-2.5 pr-3 font-semibold">Channels</th>
                      <th className="py-2.5 font-semibold text-right">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {dispatchHistory.slice(0, 25).map((entry) => {
                      const entryTime = entry.dispatchedAt || entry.timestamp || '';
                      const customerName = entry.name || entry.recipientName || 'Client';
                      const customerEmail = entry.email || entry.recipientEmail || '';
                      const noticeOk = Boolean(entry.noticeSent ?? entry.noticeCreated);
                      const holidayLabel =
                        entry.holidayName ||
                        (entry.holidayId !== 'none' ? HOLIDAY_PRESETS[entry.holidayId]?.shortTitle : '') ||
                        entry.holidayId;
                      return (
                      <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 pr-3 tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {entryTime
                            ? new Date(entryTime).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '—'}
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[180px]">
                            {customerName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                            {customerEmail}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {holidayLabel}
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                            <span
                              className={
                                entry.emailSent
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-400 dark:text-slate-600'
                              }
                            >
                              Email{entry.emailSent ? ' ✓' : ' –'}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span
                              className={
                                entry.smsSent
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-400 dark:text-slate-600'
                              }
                            >
                              SMS{entry.smsSent ? ' ✓' : ' –'}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span
                              className={
                                noticeOk
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-400 dark:text-slate-600'
                              }
                            >
                              Notice{noticeOk ? ' ✓' : ' –'}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 text-right uppercase text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {entry.source || 'curated'}
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Seasonal Banking Promotions Manager */}
      <AdminPromosManager
        selectedHoliday={selectedInspectHoliday}
        onPromosChanged={setAdminPromos}
        notify={notify}
      />
    </div>
  );
};

export default AdminCelebrationsPanel;
