import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ShieldCheck,
  X,
  AlertCircle,
  Loader2,
  Gift,
  KeyRound,
  RefreshCw,
  Clock,
  ChevronDown,
  ChevronUp,
  TicketCheck,
  Ban,
} from 'lucide-react';
import {
  useCelebration,
  ValidateOfferCodeResult,
  CustomerAccountSummary,
} from '../contexts/CelebrationContext';
import {
  SeasonalPromo,
  PromoEnrollmentRecord,
  formatPromoExpiry,
  getPromoCategoryLabel,
  formatBenefitSummary,
  inferPromoMetadata,
} from '../utils/celebrations';
import { usePrefersReducedMotion } from './BannerBackdropEngine';

interface SeasonalPromosShowcaseProps {
  customerName?: string;
  userEmail?: string;
  className?: string;
}

const STATUS_BADGE_STYLES: Record<string, { label: string; cls: string }> = {
  enrolled: {
    label: 'Active',
    cls: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-700/50',
  },
  qualifying: {
    label: 'In Progress',
    cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700/50',
  },
  qualified: {
    label: 'Qualified',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700/50',
  },
  rewarded: {
    label: 'Rewarded',
    cls: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-600/60',
  },
  expired: {
    label: 'Expired',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  },
  revoked: {
    label: 'Cancelled',
    cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-700/50',
  },
};

function copyTextSafely(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopyText(text));
  }
  return Promise.resolve(fallbackCopyText(text));
}

function fallbackCopyText(text: string): boolean {
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export const SeasonalPromosShowcase: React.FC<SeasonalPromosShowcaseProps> = ({
  customerName,
}) => {
  const {
    activeHoliday,
    preset,
    promos,
    enrollmentsByPromoId,
    allEnrollments,
    customerAccounts,
    isEnrollingId,
    isPromosOpen,
    promosTab,
    setPromosTab,
    prefilledOfferCode,
    setPrefilledOfferCode,
    openPromosToTab,
    closePromos,
    togglePromos,
    validateOfferCode,
    redeemOfferCode,
    checkEnrollmentQualification,
    useEnrollmentWaiver,
    cancelEnrollment,
    refreshMyEnrollments,
  } = useCelebration();
  const prefersReducedMotion = usePrefersReducedMotion();

  const [selectedPromo, setSelectedPromo] = useState<SeasonalPromo | null>(null);
  const [modalAccountId, setModalAccountId] = useState<string>('');
  const [modalAcceptedTerms, setModalAcceptedTerms] = useState<boolean>(true);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSuccess, setModalSuccess] = useState<PromoEnrollmentRecord | null>(null);
  const [inlineErrorById, setInlineErrorById] = useState<Record<string, string>>({});

  // Redeem Offer Code tab state
  const [codeInput, setCodeInput] = useState<string>('');
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [validationResult, setValidationResult] = useState<ValidateOfferCodeResult | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemReceipt, setRedeemReceipt] = useState<PromoEnrollmentRecord | null>(null);

  // Enrolled tab feedback & audit toggle
  const [enrolledFeedback, setEnrolledFeedback] = useState<{ id: string; text: string; type: 'ok' | 'err' } | null>(null);
  const [expandedAuditId, setExpandedAuditId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const lastAutoValidatedRef = useRef<string>('');

  // Close popover on Escape or outside click (when modal is not open)
  useEffect(() => {
    if (!isPromosOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedPromo) setSelectedPromo(null);
        else closePromos();
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (selectedPromo) return;
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        closePromos();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPromosOpen, selectedPromo, closePromos]);

  // Refresh live enrollments when opening the Offer Center
  useEffect(() => {
    if (isPromosOpen) {
      void refreshMyEnrollments();
    }
  }, [isPromosOpen, refreshMyEnrollments]);

  // Sync default modal account when opening offer detail modal
  useEffect(() => {
    if (!selectedPromo) {
      setModalSuccess(null);
      setModalError(null);
      return;
    }
    const meta = inferPromoMetadata(selectedPromo);
    const preferred =
      customerAccounts.find((a) =>
        meta.eligibleAccountTypes.some((t) => a.type.includes(t) || t.includes(a.type))
      ) || customerAccounts[0];
    setModalAccountId(preferred?.id || '');
    setModalAcceptedTerms(true);
  }, [selectedPromo, customerAccounts]);

  const runValidation = async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    setRedeemError(null);
    setRedeemReceipt(null);
    if (!clean || clean.length < 3) {
      setValidationResult(null);
      setRedeemError('Enter a valid Offer Code (at least 3 characters).');
      return;
    }
    setIsValidating(true);
    try {
      const result = await validateOfferCode(clean);
      setValidationResult(result);
      if (!result.success && result.error) {
        setRedeemError(result.error);
      } else if (result.accounts && result.accounts.length > 0) {
        const eligibleFirst = result.accounts.find((a) => a.eligible) || result.accounts[0];
        setSelectedAccountId(eligibleFirst.id);
      }
    } finally {
      setIsValidating(false);
    }
  };

  // Auto-fill and auto-validate when navigated via ?offer=CODE or "Use Code" button
  useEffect(() => {
    if (!prefilledOfferCode) return;
    setCodeInput(prefilledOfferCode);
    if (isPromosOpen && promosTab === 'redeem' && lastAutoValidatedRef.current !== prefilledOfferCode) {
      lastAutoValidatedRef.current = prefilledOfferCode;
      void runValidation(prefilledOfferCode);
    }
  }, [prefilledOfferCode, isPromosOpen, promosTab]);

  // Keep launcher visible if there are active seasonal promos OR customer enrollments
  const hasVisibleContent = (activeHoliday !== 'none' && Boolean(preset) && promos.length > 0) || allEnrollments.length > 0;
  if (!hasVisibleContent) {
    return null;
  }

  const firstName = customerName ? customerName.trim().split(/\s+/)[0] : '';
  const unenrolledCount = promos.filter((p) => !enrollmentsByPromoId[p.id]).length;
  const activeEnrolledCount = allEnrollments.filter((e) => e.status !== 'revoked').length;

  const handleCopyCode = async (code: string, keyId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const ok = await copyTextSafely(code);
    if (ok) {
      setCopiedCodeId(keyId);
      setTimeout(() => {
        setCopiedCodeId((prev) => (prev === keyId ? null : prev));
      }, 2200);
    }
  };

  const handleRedeemFromCodeTab = async (e: React.FormEvent) => {
    e.preventDefault();
    setRedeemError(null);
    if (!validationResult?.promo) {
      await runValidation(codeInput);
      return;
    }
    if (!acceptedTerms) {
      setRedeemError('Please confirm that you have reviewed the promotional terms and disclosures.');
      return;
    }
    const res = await redeemOfferCode({
      promoCode: validationResult.promo.promoCode,
      promoId: validationResult.promo.id,
      accountId: selectedAccountId || undefined,
      acceptedTerms: true,
      source: prefilledOfferCode && prefilledOfferCode === codeInput.trim().toUpperCase() ? 'email_link' : 'code_entry',
    });
    if (!res.success) {
      setRedeemError(res.error || 'Unable to activate this offer code.');
      return;
    }
    if (res.enrollment) {
      setRedeemReceipt(res.enrollment);
      setPrefilledOfferCode('');
      setValidationResult(null);
      setAcceptedTerms(false);
    }
  };

  const handleModalEnroll = async (promo: SeasonalPromo) => {
    setModalError(null);
    setModalSuccess(null);
    setInlineErrorById((prev) => {
      const next = { ...prev };
      delete next[promo.id];
      return next;
    });
    if (!modalAcceptedTerms) {
      setModalError('Please review and accept the offer disclosures to continue.');
      return;
    }
    const res = await redeemOfferCode({
      promoId: promo.id,
      promoCode: promo.promoCode,
      accountId: modalAccountId || undefined,
      acceptedTerms: true,
      source: 'direct_enroll',
    });
    if (!res.success) {
      const msg = res.error || 'Unable to complete enrollment. Please retry.';
      setModalError(msg);
      setInlineErrorById((prev) => ({ ...prev, [promo.id]: msg }));
      return;
    }
    if (res.enrollment) setModalSuccess(res.enrollment);
  };

  const handleCheckQualification = async (id: string) => {
    setEnrolledFeedback(null);
    const res = await checkEnrollmentQualification(id);
    if (!res.success) {
      setEnrolledFeedback({ id, text: res.error || 'Qualification check failed.', type: 'err' });
    } else if (res.enrollment) {
      setEnrolledFeedback({
        id,
        text:
          res.enrollment.status === 'qualified'
            ? 'Qualification confirmed — your account meets all requirements.'
            : `Updated progress: ${res.enrollment.qualifyingProgressPct ?? 0}% of target.`,
        type: 'ok',
      });
    }
  };

  const handleUseWaiver = async (id: string) => {
    setEnrolledFeedback(null);
    const res = await useEnrollmentWaiver(id, 'Applied via Offer Center');
    if (!res.success) {
      setEnrolledFeedback({ id, text: res.error || 'Unable to apply fee waiver.', type: 'err' });
    } else if (res.enrollment) {
      const rem = Math.max(0, Number(res.enrollment.feeWaiversTotal || 0) - Number(res.enrollment.feeWaiversUsed || 0));
      setEnrolledFeedback({
        id,
        text: `Fee waiver applied (${rem} remaining).`,
        type: 'ok',
      });
    }
  };

  const handleCancelEnrollment = async (id: string) => {
    setEnrolledFeedback(null);
    const res = await cancelEnrollment(id);
    setConfirmCancelId(null);
    if (!res.success) {
      setEnrolledFeedback({ id, text: res.error || 'Unable to cancel enrollment.', type: 'err' });
    } else {
      setEnrolledFeedback({ id, text: 'Enrollment cancelled.', type: 'ok' });
    }
  };

  const selectedEnrollment = selectedPromo ? enrollmentsByPromoId[selectedPromo.id] : undefined;
  const headerAccentGradient = preset?.topAccentGradient || 'from-[#012169] via-[#0B3A8C] to-[#012169]';
  const headerBannerUrl = preset?.bannerImageUrl;
  const accentTextClass = preset?.accentTextClass || 'text-[#012169] dark:text-sky-300';

  const modalAccounts: CustomerAccountSummary[] = selectedPromo
    ? customerAccounts.map((acc) => {
        const meta = inferPromoMetadata(selectedPromo);
        return {
          ...acc,
          eligible: meta.eligibleAccountTypes.some((t) => acc.type.includes(t) || t.includes(acc.type)),
        };
      })
    : [];

  return (
    <>
      {/* Floating Offer Center Launcher & Popover */}
      <div
        className="fixed bottom-24 right-5 lg:bottom-24 lg:right-6 z-[95] flex flex-col items-end pointer-events-none"
        aria-live="polite"
      >
        <AnimatePresence>
          {isPromosOpen && (
            <motion.aside
              ref={panelRef}
              id="seasonal-promos-popover"
              role="dialog"
              aria-label="First Pacific Bank Offer Center"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto mb-3 w-[calc(100vw-2.5rem)] max-w-[412px] max-h-[72vh] flex flex-col rounded-2xl bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-white/15 shadow-2xl overflow-hidden text-slate-900 dark:text-white"
            >
              <div className={`h-[2px] w-full bg-gradient-to-r ${headerAccentGradient} shrink-0`} />

              {/* Photographic Seasonal Popover Header (preserved in light mode) */}
              <div data-keep-dark="true" className="relative h-24 w-full shrink-0 bg-slate-950 overflow-hidden">
                {headerBannerUrl && (
                  <img
                    src={headerBannerUrl}
                    alt={preset?.bannerAlt || 'First Pacific Bank Offers'}
                    className="w-full h-full object-cover object-center"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/55 to-slate-950/30" />
                <button
                  type="button"
                  onClick={closePromos}
                  aria-label="Close Offer Center"
                  className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-slate-950/55 hover:bg-slate-950/80 border border-white/20 text-white backdrop-blur-sm transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <div className="absolute bottom-3 left-4 right-10 min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200 truncate">
                    {preset ? `${preset.name} · Offer Center` : 'First Pacific Bank · Offer Center'}
                  </p>
                  <h2 className="text-sm font-serif font-bold text-white mt-0.5 truncate drop-shadow-sm">
                    {firstName ? `Exclusive Offers for ${firstName}` : 'Promotional Rates & Offer Codes'}
                  </h2>
                </div>
              </div>

              {/* 3-Tab Navigation Bar */}
              <div
                role="tablist"
                className="grid grid-cols-3 border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] shrink-0"
              >
                {[
                  { id: 'offers' as const, label: `Offers (${promos.length})` },
                  { id: 'redeem' as const, label: 'Redeem Code' },
                  { id: 'enrolled' as const, label: `Enrolled (${activeEnrolledCount})` },
                ].map((tab) => {
                  const active = promosTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPromosTab(tab.id)}
                      className={`py-2.5 px-2 text-[11.5px] font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#012169] dark:border-sky-400 text-[#012169] dark:text-white bg-white dark:bg-transparent'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab Content Body */}
              <div className="overflow-y-auto flex-1">
                {/* TAB 1: CURRENT SEASONAL OFFERS */}
                {promosTab === 'offers' && (
                  <div className="divide-y divide-slate-100 dark:divide-white/[0.07]">
                    {promos.length === 0 ? (
                      <div className="p-6 text-center space-y-2.5">
                        <KeyRound className="w-6 h-6 mx-auto text-slate-400" />
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          No seasonal promotions are active right now. Have a private invitation or Offer Code?
                        </p>
                        <button
                          type="button"
                          onClick={() => setPromosTab('redeem')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#012169] text-white cursor-pointer"
                        >
                          Enter Offer Code
                        </button>
                      </div>
                    ) : (
                      promos.map((promo) => {
                        const enrollment = enrollmentsByPromoId[promo.id];
                        const isEnrolled = Boolean(enrollment);
                        const isCopied = copiedCodeId === promo.id;
                        const cardError = inlineErrorById[promo.id];
                        const expiryLabel = formatPromoExpiry(promo.validThrough);
                        const meta = inferPromoMetadata(promo);
                        const spotsLeft =
                          meta.maxRedemptions > 0
                            ? Math.max(0, meta.maxRedemptions - (promo.enrollmentCount || 0))
                            : null;

                        return (
                          <article
                            key={promo.id}
                            onClick={() => {
                              setModalError(null);
                              setSelectedPromo(promo);
                            }}
                            className="group p-4 hover:bg-slate-50/90 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                              <span className="truncate">
                                {promo.isFeatured ? 'Featured · ' : ''}
                                {getPromoCategoryLabel(promo.category)}
                              </span>
                              <span className="tabular-nums shrink-0">
                                {spotsLeft !== null ? `${spotsLeft} left · ` : ''}Ends {expiryLabel}
                              </span>
                            </div>

                            <div className="flex items-baseline justify-between gap-3 mt-1.5">
                              <h3 className="text-[13.5px] font-semibold text-slate-950 dark:text-white leading-snug">
                                {promo.title}
                              </h3>
                              <span
                                className={`text-lg font-serif font-bold tabular-nums shrink-0 ${
                                  promo.isFeatured ? accentTextClass : 'text-slate-950 dark:text-white'
                                }`}
                              >
                                {promo.headlineValue}
                              </span>
                            </div>

                            <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                              {promo.subtitle}
                            </p>

                            {cardError && (
                              <p className="mt-2 text-[11px] text-rose-700 dark:text-rose-400 flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{cardError}</span>
                              </p>
                            )}

                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => void handleCopyCode(promo.promoCode, promo.id, e)}
                                  title={`Copy offer code ${promo.promoCode}`}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] text-[10.5px] font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                                >
                                  <span>{promo.promoCode}</span>
                                  {isCopied ? (
                                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-slate-400" />
                                  )}
                                </button>
                                {isCopied && (
                                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                    Copied
                                  </span>
                                )}
                              </div>

                              {isEnrolled ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPromosTab('enrolled');
                                  }}
                                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  {enrollment?.status === 'qualified'
                                    ? 'Qualified'
                                    : enrollment?.status === 'rewarded'
                                    ? 'Rewarded'
                                    : 'Enrolled'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setModalError(null);
                                    setSelectedPromo(promo);
                                  }}
                                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-950 dark:text-white hover:opacity-75 transition-opacity cursor-pointer"
                                >
                                  <span>{promo.ctaLabel || 'Activate Offer'}</span>
                                  <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                )}

                {/* TAB 2: REAL INTERACTIVE OFFER CODE REDEMPTION */}
                {promosTab === 'redeem' && (
                  <div className="p-4 space-y-4">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-[0.09em] text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-[#012169] dark:text-sky-400" />
                        Apply an Offer Code
                      </h3>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Enter a code from your First Pacific email, mailer, or banker to verify live eligibility and attach the benefit to your account.
                      </p>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void runValidation(codeInput);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={codeInput}
                        onChange={(e) => {
                          setCodeInput(e.target.value.toUpperCase());
                          setRedeemError(null);
                          setRedeemReceipt(null);
                          if (validationResult) setValidationResult(null);
                        }}
                        placeholder="e.g. FPBHOLIDAY26"
                        aria-label="Offer Code"
                        data-testid="offer-code-input"
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-white/20 bg-white dark:bg-slate-900 text-xs font-mono font-semibold tracking-wider text-slate-950 dark:text-white placeholder:font-sans placeholder:font-normal placeholder:tracking-normal uppercase"
                      />
                      <button
                        type="submit"
                        disabled={isValidating || codeInput.trim().length < 3}
                        data-testid="verify-offer-code-btn"
                        className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#012169] hover:bg-[#00184D] dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0"
                      >
                        {isValidating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Verify'}
                      </button>
                    </form>

                    {/* Quick sample chips from active offers for fast one-tap testing */}
                    {!validationResult && !redeemReceipt && promos.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                          Available seasonal codes:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {promos.slice(0, 3).map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setCodeInput(p.promoCode);
                                void runValidation(p.promoCode);
                              }}
                              className="px-2 py-1 rounded-md border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] hover:border-[#012169] dark:hover:border-sky-400 text-[10.5px] font-mono font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                            >
                              {p.promoCode}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {redeemError && (
                      <div className="rounded-xl border border-rose-200 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-950/30 px-3 py-2.5 flex items-start gap-2 text-[11.5px] text-rose-800 dark:text-rose-200">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{redeemError}</span>
                      </div>
                    )}

                    {/* Instant Confirmation Receipt */}
                    {redeemReceipt && (
                      <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50/80 dark:bg-emerald-950/30 p-3.5 space-y-2">
                        <div className="flex items-start gap-2">
                          <TicketCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                              Offer Code Activated
                            </p>
                            <p className="text-[11px] text-emerald-800/90 dark:text-emerald-300/90 mt-0.5">
                              {redeemReceipt.promoTitle} · {redeemReceipt.headlineValue}
                            </p>
                          </div>
                        </div>
                        <div className="text-[11px] font-mono bg-white/80 dark:bg-slate-900/70 rounded-lg border border-emerald-200/80 dark:border-emerald-700/40 px-2.5 py-2 space-y-1 text-slate-800 dark:text-slate-200">
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500 font-sans">Reference</span>
                            <span className="font-bold">{redeemReceipt.referenceId}</span>
                          </div>
                          {redeemReceipt.accountLabel && (
                            <div className="flex justify-between gap-2">
                              <span className="text-slate-500 font-sans">Linked Account</span>
                              <span className="font-sans font-semibold truncate">
                                {redeemReceipt.accountLabel} ••••{redeemReceipt.accountLast4}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500 font-sans">Progress</span>
                            <span className="font-semibold">
                              {redeemReceipt.qualifyingProgressPct ?? 0}% ({redeemReceipt.status})
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10.5px] text-emerald-800/80 dark:text-emerald-300/80">
                            Confirmation emailed to you
                          </span>
                          <button
                            type="button"
                            onClick={() => setPromosTab('enrolled')}
                            className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200 underline cursor-pointer"
                          >
                            View in Enrolled
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Verified Offer Preview + Live Eligibility Checklist + Account Picker */}
                    {validationResult?.promo && !redeemReceipt && (
                      <form
                        onSubmit={handleRedeemFromCodeTab}
                        className="rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50/70 dark:bg-white/[0.03] p-3.5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200/80 dark:border-white/10">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                              {validationResult.promo.promoCode} · {getPromoCategoryLabel(validationResult.promo.category)}
                            </p>
                            <h4 className="text-[13px] font-bold text-slate-950 dark:text-white mt-0.5 leading-snug">
                              {validationResult.promo.title}
                            </h4>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                              {validationResult.benefitSummary || formatBenefitSummary(validationResult.promo)}
                            </p>
                          </div>
                          <span className="text-base font-serif font-bold text-[#012169] dark:text-sky-300 shrink-0 tabular-nums">
                            {validationResult.promo.headlineValue}
                          </span>
                        </div>

                        {/* Server Eligibility Checklist */}
                        {validationResult.eligibility?.checks && (
                          <div className="space-y-1.5">
                            <p className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                              Eligibility Verification
                            </p>
                            {validationResult.eligibility.checks.map((chk) => (
                              <div key={chk.key} className="flex items-start gap-2 text-[11px]">
                                {chk.passed ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                ) : (
                                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                                )}
                                <div className="min-w-0">
                                  <span className="font-semibold text-slate-800 dark:text-slate-200">{chk.label}: </span>
                                  <span className={chk.passed ? 'text-slate-600 dark:text-slate-300' : 'text-rose-700 dark:text-rose-300 font-medium'}>
                                    {chk.detail}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Linked Eligible Account Selector */}
                        {validationResult.valid && (validationResult.accounts?.length || 0) > 0 && (
                          <div>
                            <label className="block text-[10.5px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                              Link Qualifying Account
                            </label>
                            <select
                              value={selectedAccountId}
                              onChange={(e) => setSelectedAccountId(e.target.value)}
                              data-testid="offer-account-select"
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-white/20 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            >
                              {validationResult.accounts!.map((acc) => (
                                <option key={acc.id} value={acc.id} disabled={acc.eligible === false}>
                                  {acc.label} (••••{acc.last4}) — {acc.currency} {acc.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                  {acc.eligible === false ? ' [Not Eligible]' : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {/* Terms Acceptance Checkbox */}
                        {validationResult.valid && (
                          <label className="flex items-start gap-2 text-[10.5px] leading-relaxed text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={acceptedTerms}
                              onChange={(e) => setAcceptedTerms(e.target.checked)}
                              data-testid="offer-accept-terms"
                              className="mt-0.5 shrink-0"
                            />
                            <span>
                              I acknowledge the promotional terms: {validationResult.promo.termsSummary.slice(0, 140)}
                              {validationResult.promo.termsSummary.length > 140 ? '…' : ''}
                            </span>
                          </label>
                        )}

                        {validationResult.valid ? (
                          <button
                            type="submit"
                            disabled={Boolean(isEnrollingId) || !acceptedTerms}
                            data-testid="activate-offer-code-btn"
                            className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[#012169] hover:bg-[#00184D] dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                          >
                            {isEnrollingId ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Activating Offer...</span>
                              </>
                            ) : (
                              <>
                                <TicketCheck className="w-3.5 h-3.5" />
                                <span>Apply &amp; Activate Offer</span>
                              </>
                            )}
                          </button>
                        ) : validationResult.alreadyEnrolled && validationResult.existingEnrollment ? (
                          <button
                            type="button"
                            onClick={() => setPromosTab('enrolled')}
                            className="w-full py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-white/20 text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                          >
                            Already Enrolled — View Ref {validationResult.existingEnrollment.referenceId}
                          </button>
                        ) : null}
                      </form>
                    )}
                  </div>
                )}

                {/* TAB 3: MY ENROLLED OFFERS & LIVE PROGRESS */}
                {promosTab === 'enrolled' && (
                  <div className="divide-y divide-slate-100 dark:divide-white/[0.07]">
                    {allEnrollments.length === 0 ? (
                      <div className="p-6 text-center space-y-2.5">
                        <Gift className="w-6 h-6 mx-auto text-slate-400" />
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          You have not activated any promotional offers yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => setPromosTab('redeem')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#012169] text-white cursor-pointer"
                        >
                          Redeem an Offer Code
                        </button>
                      </div>
                    ) : (
                      allEnrollments.map((enr) => {
                        const badge = STATUS_BADGE_STYLES[enr.status] || STATUS_BADGE_STYLES.enrolled;
                        const isBusy = isEnrollingId === enr.id;
                        const targetUsd = Number(enr.qualifyingTargetUsd || 0);
                        const currentUsd = Number(enr.qualifyingCurrentUsd || 0);
                        const pct = Math.min(100, Math.max(0, Number(enr.qualifyingProgressPct ?? 0)));
                        const hasWaivers = Number(enr.feeWaiversTotal || 0) > 0;
                        const waiversRem = Math.max(0, Number(enr.feeWaiversTotal || 0) - Number(enr.feeWaiversUsed || 0));
                        const auditOpen = expandedAuditId === enr.id;
                        const feedback = enrolledFeedback?.id === enr.id ? enrolledFeedback : null;

                        return (
                          <div key={enr.id} className="p-4 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${badge.cls}`}>
                                    {badge.label}
                                  </span>
                                  <span className="font-mono text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                                    {enr.promoCode}
                                  </span>
                                </div>
                                <h4 className="text-[13px] font-semibold text-slate-950 dark:text-white mt-1 leading-snug">
                                  {enr.promoTitle}
                                </h4>
                                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                  Ref: {enr.referenceId}
                                  {enr.accountLast4 ? ` · ${enr.accountLabel || 'Acct'} ••••${enr.accountLast4}` : ''}
                                </p>
                              </div>
                              <span className="text-sm font-serif font-bold text-slate-950 dark:text-white shrink-0 tabular-nums">
                                {enr.headlineValue}
                              </span>
                            </div>

                            {/* Live Qualifying Deposit Progress Bar */}
                            {targetUsd > 0 && enr.status !== 'revoked' && (
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10.5px] text-slate-600 dark:text-slate-300 tabular-nums">
                                  <span>Qualifying Balance</span>
                                  <span className="font-semibold">
                                    ${currentUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })} / ${targetUsd.toLocaleString('en-US')} ({pct}%)
                                  </span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      pct >= 100 ? 'bg-emerald-600' : 'bg-[#012169] dark:bg-sky-400'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* Wire / Fee Waiver Counter */}
                            {hasWaivers && (
                              <div className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 px-2.5 py-2 text-[11px]">
                                <span className="text-slate-700 dark:text-slate-200 font-medium">
                                  Wire Fee Waivers: <strong className="tabular-nums">{waiversRem} of {enr.feeWaiversTotal}</strong> remaining
                                </span>
                                {waiversRem > 0 && enr.status !== 'revoked' && enr.status !== 'expired' && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleUseWaiver(enr.id)}
                                    className="text-[10.5px] font-bold text-[#012169] dark:text-sky-300 hover:underline cursor-pointer disabled:opacity-50"
                                  >
                                    Apply Waiver
                                  </button>
                                )}
                              </div>
                            )}

                            {/* Bonus Payout Receipt */}
                            {enr.rewardTxId && (
                              <div className="text-[11px] rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-700/40 px-2.5 py-1.5 text-emerald-900 dark:text-emerald-200 font-medium">
                                Bonus paid out · Receipt Tx: <span className="font-mono font-bold">{enr.rewardTxId}</span>
                              </div>
                            )}

                            {/* Expiry line */}
                            {enr.expiresAt && enr.status !== 'revoked' && (
                              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Term ends{' '}
                                {new Date(enr.expiresAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </p>
                            )}

                            {feedback && (
                              <p
                                className={`text-[11px] font-medium ${
                                  feedback.type === 'ok'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-rose-700 dark:text-rose-400'
                                }`}
                              >
                                {feedback.text}
                              </p>
                            )}

                            {/* Actions Row */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-3">
                                {enr.status !== 'rewarded' && enr.status !== 'revoked' && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleCheckQualification(enr.id)}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#012169] dark:text-sky-300 hover:underline cursor-pointer disabled:opacity-50"
                                  >
                                    <RefreshCw className={`w-3 h-3 ${isBusy ? 'animate-spin' : ''}`} />
                                    Check Status
                                  </button>
                                )}
                                {enr.auditLog && enr.auditLog.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedAuditId(auditOpen ? null : enr.id)}
                                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                                  >
                                    Activity
                                    {auditOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                  </button>
                                )}
                              </div>

                              {enr.status !== 'rewarded' && enr.status !== 'revoked' && (
                                confirmCancelId === enr.id ? (
                                  <div className="flex items-center gap-2 text-[10.5px]">
                                    <span className="text-slate-600 dark:text-slate-300">Cancel?</span>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleCancelEnrollment(enr.id)}
                                      className="font-bold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                                    >
                                      Yes
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmCancelId(null)}
                                      className="font-semibold text-slate-500 hover:underline cursor-pointer"
                                    >
                                      No
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelId(enr.id)}
                                    className="inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                                  >
                                    <Ban className="w-3 h-3" />
                                    Withdraw
                                  </button>
                                )
                              )}
                            </div>

                            {/* Expandable Audit Trail */}
                            {auditOpen && enr.auditLog && enr.auditLog.length > 0 && (
                              <div className="mt-2 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 p-2.5 space-y-1.5">
                                {enr.auditLog.slice(0, 6).map((entry, idx) => (
                                  <div key={idx} className="text-[10.5px] leading-snug">
                                    <p className="text-slate-800 dark:text-slate-200">{entry.detail}</p>
                                    <p className="text-slate-400 tabular-nums mt-0.5">
                                      {new Date(entry.at).toLocaleString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: 'numeric',
                                        minute: '2-digit',
                                      })}
                                      {entry.actor ? ` · ${entry.actor}` : ''}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Popover Footer */}
              <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-slate-400 shrink-0">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  Member FDIC · Equal Housing Lender
                </span>
                <button
                  type="button"
                  onClick={closePromos}
                  className="font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Floating Offer Center Trigger Button */}
        <div className="pointer-events-auto relative flex flex-col items-end">
          <motion.button
            ref={triggerRef}
            type="button"
            onClick={togglePromos}
            aria-expanded={isPromosOpen}
            aria-controls="seasonal-promos-popover"
            aria-label={isPromosOpen ? 'Hide Offer Center' : 'Open Offer Center'}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
            title="Offer Center & Offer Codes"
            className="relative group flex items-center justify-center w-11 h-11 rounded-2xl bg-white dark:bg-[#0D1424] border border-slate-200/95 dark:border-white/20 text-slate-900 dark:text-white shadow-lg shadow-slate-900/10 dark:shadow-black/50 hover:border-slate-300 dark:hover:border-white/35 transition-colors cursor-pointer"
          >
            {isPromosOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Gift className={`w-[18px] h-[18px] ${accentTextClass}`} />
            )}

            {!isPromosOpen && unenrolledCount > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[10px] font-bold tabular-nums flex items-center justify-center shadow-sm"
                aria-hidden="true"
              >
                {unenrolledCount}
              </span>
            )}
          </motion.button>

          {!isPromosOpen && (
            <div className="flex flex-col items-end gap-0.5 pr-2 mt-1 pointer-events-none" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-[#0D1424] border border-slate-300/90 dark:border-white/25 shadow-sm" />
              <span className="w-1 h-1 mr-1 rounded-full bg-white dark:bg-[#0D1424] border border-slate-300/90 dark:border-white/25 shadow-sm" />
            </div>
          )}
        </div>
      </div>

      {/* Offer Terms, Account Selection & Real-Time Enrollment Modal */}
      <AnimatePresence>
        {selectedPromo && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPromo(null)}
            className="fixed inset-0 z-[230] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="seasonal-promo-modal-title"
              className="relative w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden text-slate-900 dark:text-white"
            >
              <div className={`h-[3px] w-full bg-gradient-to-r ${headerAccentGradient} shrink-0`} />

              {/* Photographic Seasonal Offer Header (preserved in light mode) */}
              <div data-keep-dark="true" className="relative h-36 sm:h-40 w-full shrink-0 bg-slate-950 overflow-hidden">
                {headerBannerUrl && (
                  <img
                    src={headerBannerUrl}
                    alt={preset?.bannerAlt || selectedPromo.title}
                    className="w-full h-full object-cover object-center"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-slate-950/20" />
                <button
                  type="button"
                  onClick={() => setSelectedPromo(null)}
                  aria-label="Close offer details"
                  className="absolute top-3.5 right-3.5 p-2 rounded-full bg-slate-950/55 hover:bg-slate-950/80 border border-white/20 text-white backdrop-blur-sm transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-4 left-6 right-12">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-amber-200 truncate">
                    {preset?.name || 'Seasonal'} · {getPromoCategoryLabel(selectedPromo.category)}
                  </p>
                  <h3
                    id="seasonal-promo-modal-title"
                    className="text-lg sm:text-xl font-serif font-bold text-white mt-0.5 leading-snug drop-shadow-sm"
                  >
                    {selectedPromo.title}
                  </h3>
                </div>
              </div>

              <div className="overflow-y-auto p-6 sm:p-7">
                {/* Key Rate & Code Summary Row */}
                <div className="pb-5 grid grid-cols-2 gap-4 border-b border-slate-100 dark:border-white/[0.08]">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {selectedPromo.headlineLabel}
                    </p>
                    <p
                      className={`text-3xl font-serif font-bold tabular-nums mt-0.5 ${
                        selectedPromo.isFeatured ? accentTextClass : 'text-slate-950 dark:text-white'
                      }`}
                    >
                      {selectedPromo.headlineValue}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {selectedPromo.minimumDeposit}
                    </p>
                  </div>
                  <div className="flex flex-col items-end justify-center text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Offer Code</p>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(selectedPromo.promoCode, `modal_${selectedPromo.id}`)}
                      className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] text-xs font-mono font-bold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      <span>{selectedPromo.promoCode}</span>
                      {copiedCodeId === `modal_${selectedPromo.id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const code = selectedPromo.promoCode;
                        setSelectedPromo(null);
                        openPromosToTab('redeem', code);
                      }}
                      className="text-[10.5px] font-semibold text-[#012169] dark:text-sky-300 hover:underline mt-1 cursor-pointer"
                    >
                      Verify in Offer Code tab
                    </button>
                    <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400 mt-1">
                      Offer ends {formatPromoExpiry(selectedPromo.validThrough)}
                    </p>
                  </div>
                </div>

                {/* Details, Account Selector & Highlights */}
                <div className="py-5 space-y-4">
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {selectedPromo.subtitle}
                  </p>

                  {selectedPromo.highlights && selectedPromo.highlights.length > 0 && (
                    <ul className="space-y-2">
                      {selectedPromo.highlights.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {!selectedEnrollment && !modalSuccess && modalAccounts.length > 0 && (
                    <div className="pt-2">
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Select Qualifying Account
                      </label>
                      <select
                        value={modalAccountId}
                        onChange={(e) => setModalAccountId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/20 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                      >
                        {modalAccounts.map((acc) => (
                          <option key={acc.id} value={acc.id} disabled={acc.eligible === false}>
                            {acc.label} (••••{acc.last4}) — {acc.currency}{' '}
                            {acc.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            {acc.eligible === false ? ' [Not Eligible]' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {!selectedEnrollment && !modalSuccess && (
                    <label className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={modalAcceptedTerms}
                        onChange={(e) => setModalAcceptedTerms(e.target.checked)}
                        className="mt-0.5 shrink-0"
                      />
                      <span>I accept the promotional eligibility requirements and APY/APR disclosures below.</span>
                    </label>
                  )}

                  <div className="pt-3 border-t border-slate-100 dark:border-white/[0.08] space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Eligibility:{' '}
                      <span className="font-normal text-slate-600 dark:text-slate-400">
                        {selectedPromo.eligibility}
                      </span>
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      <strong className="font-semibold text-slate-600 dark:text-slate-300">
                        Terms &amp; Disclosures:
                      </strong>{' '}
                      {selectedPromo.termsSummary}
                    </p>
                  </div>

                  {(modalSuccess || selectedEnrollment) && (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="text-xs text-emerald-900 dark:text-emerald-200">
                        <p className="font-semibold">Offer activated on your profile</p>
                        <p className="mt-0.5 text-[11px] tabular-nums text-emerald-800/80 dark:text-emerald-300/80">
                          Reference:{' '}
                          <strong className="font-mono">
                            {(modalSuccess || selectedEnrollment)!.referenceId}
                          </strong>
                          {(modalSuccess || selectedEnrollment)!.accountLast4
                            ? ` · ${(modalSuccess || selectedEnrollment)!.accountLabel || 'Acct'} ••••${(modalSuccess || selectedEnrollment)!.accountLast4}`
                            : ''}
                        </p>
                      </div>
                    </div>
                  )}

                  {modalError && (
                    <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 flex items-center gap-2 text-xs text-rose-800 dark:text-rose-200">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{modalError}</span>
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Member FDIC · Equal Housing Lender
                  </span>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPromo(null)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      {modalSuccess || selectedEnrollment ? 'Done' : 'Close'}
                    </button>
                    {!selectedEnrollment && !modalSuccess && (
                      <button
                        type="button"
                        disabled={isEnrollingId === selectedPromo.id || !modalAcceptedTerms}
                        onClick={() => void handleModalEnroll(selectedPromo)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {isEnrollingId === selectedPromo.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Activating...</span>
                          </>
                        ) : (
                          <span>{selectedPromo.ctaLabel || 'Activate Offer'}</span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default SeasonalPromosShowcase;
