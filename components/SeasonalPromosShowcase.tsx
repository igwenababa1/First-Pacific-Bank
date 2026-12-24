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
} from 'lucide-react';
import { useCelebration } from '../contexts/CelebrationContext';
import {
  SeasonalPromo,
  formatPromoExpiry,
  getPromoCategoryLabel,
} from '../utils/celebrations';
import { usePrefersReducedMotion } from './BannerBackdropEngine';

interface SeasonalPromosShowcaseProps {
  customerName?: string;
  userEmail?: string;
  className?: string;
}

export const SeasonalPromosShowcase: React.FC<SeasonalPromosShowcaseProps> = ({
  customerName,
}) => {
  const {
    activeHoliday,
    preset,
    promos,
    enrollmentsByPromoId,
    isEnrollingId,
    enrollInPromo,
    isPromosOpen,
    closePromos,
    togglePromos,
  } = useCelebration();
  const prefersReducedMotion = usePrefersReducedMotion();

  const [selectedPromo, setSelectedPromo] = useState<SeasonalPromo | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [inlineErrorById, setInlineErrorById] = useState<Record<string, string>>({});
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close popover on Escape or outside click (when modal is not open)
  useEffect(() => {
    if (!isPromosOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedPromo) {
          setSelectedPromo(null);
        } else {
          closePromos();
        }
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

  if (activeHoliday === 'none' || !preset || promos.length === 0) {
    return null;
  }

  const firstName = customerName ? customerName.trim().split(/\s+/)[0] : '';
  const unenrolledCount = promos.filter((p) => !enrollmentsByPromoId[p.id]).length;

  const handleCopyCode = async (promo: SeasonalPromo, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await navigator.clipboard.writeText(promo.promoCode);
      setCopiedCodeId(promo.id);
      setTimeout(() => {
        setCopiedCodeId((prev) => (prev === promo.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard fallback ignored gracefully
    }
  };

  const handleEnroll = async (promo: SeasonalPromo) => {
    setModalError(null);
    setInlineErrorById((prev) => {
      const next = { ...prev };
      delete next[promo.id];
      return next;
    });

    const result = await enrollInPromo(promo.id);
    if (!result.success) {
      const msg = result.error || 'Unable to complete enrollment. Please retry.';
      setModalError(msg);
      setInlineErrorById((prev) => ({ ...prev, [promo.id]: msg }));
    }
  };

  const selectedEnrollment = selectedPromo ? enrollmentsByPromoId[selectedPromo.id] : undefined;

  return (
    <>
      {/* Zero-Layout-Space Floating Thought-Bubble Chat Launcher (Hidden until clicked) */}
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
              aria-label={`${preset.name} Seasonal Offers`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto mb-3 w-[calc(100vw-2.5rem)] max-w-[376px] max-h-[64vh] flex flex-col rounded-2xl bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-white/15 shadow-2xl overflow-hidden text-slate-900 dark:text-white"
            >
              <div className={`h-[2px] w-full bg-gradient-to-r ${preset.topAccentGradient} shrink-0`} />

              {/* Popover Header */}
              <div className="px-4 py-3.5 border-b border-slate-200/80 dark:border-white/10 flex items-start justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400 truncate">
                    {preset.name} · Seasonal Offers
                  </p>
                  <h2 className="text-sm font-serif font-bold text-slate-950 dark:text-white mt-0.5 truncate">
                    {firstName ? `Curated for you, ${firstName}` : 'Limited-Time Banking Offers'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closePromos}
                  aria-label="Hide seasonal offers"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Offers List */}
              <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.07]">
                {promos.map((promo) => {
                  const enrollment = enrollmentsByPromoId[promo.id];
                  const isEnrolled = Boolean(enrollment);
                  const isBusy = isEnrollingId === promo.id;
                  const isCopied = copiedCodeId === promo.id;
                  const cardError = inlineErrorById[promo.id];
                  const expiryLabel = formatPromoExpiry(promo.validThrough);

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
                        <span className="tabular-nums shrink-0">Ends {expiryLabel}</span>
                      </div>

                      <div className="flex items-baseline justify-between gap-3 mt-1.5">
                        <h3 className="text-[13.5px] font-semibold text-slate-950 dark:text-white leading-snug">
                          {promo.title}
                        </h3>
                        <span
                          className={`text-lg font-serif font-bold tabular-nums shrink-0 ${
                            promo.isFeatured
                              ? preset.accentTextClass
                              : 'text-slate-950 dark:text-white'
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
                        <button
                          type="button"
                          onClick={(e) => void handleCopyCode(promo, e)}
                          title={`Copy promo code ${promo.promoCode}`}
                          className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                        >
                          <span>{promo.promoCode}</span>
                          {isCopied ? (
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-400" />
                          )}
                        </button>

                        {isEnrolled ? (
                          <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Enrolled
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={(e) => {
                              e.stopPropagation();
                              setModalError(null);
                              setSelectedPromo(promo);
                            }}
                            className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-950 dark:text-white hover:opacity-75 transition-opacity cursor-pointer"
                          >
                            <span>{promo.ctaLabel || 'View Offer'}</span>
                            <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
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
                  Hide
                </button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Tiny Floating Thinking-Chat Bubble Button */}
        <div className="pointer-events-auto relative flex flex-col items-end">
          <motion.button
            ref={triggerRef}
            type="button"
            onClick={togglePromos}
            aria-expanded={isPromosOpen}
            aria-controls="seasonal-promos-popover"
            aria-label={
              isPromosOpen
                ? 'Hide seasonal banking offers'
                : `View ${promos.length} ${preset.shortTitle} seasonal offers`
            }
            whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
            title={`${preset.name} · ${promos.length} offers`}
            className="relative group flex items-center justify-center w-11 h-11 rounded-2xl bg-white dark:bg-[#0D1424] border border-slate-200/95 dark:border-white/20 text-slate-900 dark:text-white shadow-lg shadow-slate-900/10 dark:shadow-black/50 hover:border-slate-300 dark:hover:border-white/35 transition-colors cursor-pointer"
          >
            {isPromosOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Gift className={`w-[18px] h-[18px] ${preset.accentTextClass}`} />
            )}

            {/* Quiet tiny count dot when offers remain unenrolled */}
            {!isPromosOpen && unenrolledCount > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-[10px] font-bold tabular-nums flex items-center justify-center shadow-sm"
                aria-hidden="true"
              >
                {unenrolledCount}
              </span>
            )}
          </motion.button>

          {/* Subtle thought-bubble trailing dots below the tiny button */}
          {!isPromosOpen && (
            <div className="flex flex-col items-end gap-0.5 pr-2 mt-1 pointer-events-none" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-[#0D1424] border border-slate-300/90 dark:border-white/25 shadow-sm" />
              <span className="w-1 h-1 mr-1 rounded-full bg-white dark:bg-[#0D1424] border border-slate-300/90 dark:border-white/25 shadow-sm" />
            </div>
          )}
        </div>
      </div>

      {/* Offer Terms, Disclosures & Real-Time Enrollment Modal */}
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
              className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden text-slate-900 dark:text-white"
            >
              {selectedPromo.isFeatured && (
                <div className={`h-[3px] w-full bg-gradient-to-r ${preset.topAccentGradient}`} />
              )}

              <div className="p-6 sm:p-7">
                {/* Modal Header */}
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/10">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                      {preset.name} · {getPromoCategoryLabel(selectedPromo.category)}
                    </p>
                    <h3
                      id="seasonal-promo-modal-title"
                      className="text-xl font-serif font-bold text-slate-950 dark:text-white mt-1 leading-snug"
                    >
                      {selectedPromo.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPromo(null)}
                    aria-label="Close offer details"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Key Rate & Code Summary Row */}
                <div className="py-5 grid grid-cols-2 gap-4 border-b border-slate-100 dark:border-white/[0.08]">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {selectedPromo.headlineLabel}
                    </p>
                    <p
                      className={`text-3xl font-serif font-bold tabular-nums mt-0.5 ${
                        selectedPromo.isFeatured
                          ? preset.accentTextClass
                          : 'text-slate-950 dark:text-white'
                      }`}
                    >
                      {selectedPromo.headlineValue}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {selectedPromo.minimumDeposit}
                    </p>
                  </div>
                  <div className="flex flex-col items-end justify-center text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Promo Code</p>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(selectedPromo)}
                      className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] text-xs font-mono font-bold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      <span>{selectedPromo.promoCode}</span>
                      {copiedCodeId === selectedPromo.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                    <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400 mt-1.5">
                      Offer ends {formatPromoExpiry(selectedPromo.validThrough)}
                    </p>
                  </div>
                </div>

                {/* Details & Highlights */}
                <div className="py-5 space-y-4">
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {selectedPromo.subtitle}
                  </p>

                  {selectedPromo.highlights && selectedPromo.highlights.length > 0 && (
                    <ul className="space-y-2">
                      {selectedPromo.highlights.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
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

                  {selectedEnrollment && (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="text-xs text-emerald-900 dark:text-emerald-200">
                        <p className="font-semibold">You are enrolled in this offer</p>
                        <p className="mt-0.5 text-[11px] tabular-nums text-emerald-800/80 dark:text-emerald-300/80">
                          Reference: <strong className="font-mono">{selectedEnrollment.referenceId}</strong> · Enrolled{' '}
                          {new Date(selectedEnrollment.enrolledAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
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
                      {selectedEnrollment ? 'Done' : 'Close'}
                    </button>
                    {!selectedEnrollment && (
                      <button
                        type="button"
                        disabled={isEnrollingId === selectedPromo.id}
                        onClick={() => void handleEnroll(selectedPromo)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {isEnrollingId === selectedPromo.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Enrolling...</span>
                          </>
                        ) : (
                          <span>{selectedPromo.ctaLabel || 'Enroll Now'}</span>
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
