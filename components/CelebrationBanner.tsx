import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Gift, Heart, Sun, Calendar, MailCheck } from 'lucide-react';
import { useCelebration } from '../contexts/CelebrationContext';
import { FirstPacificLogo } from './Icons';
import { usePrefersReducedMotion } from './BannerBackdropEngine';
import { HolidayId } from '../utils/celebrations';

const SEASONAL_MOTES = [
  { left: '6%', delay: '0s', duration: '11s', size: 7 },
  { left: '16%', delay: '2.2s', duration: '13s', size: 5 },
  { left: '28%', delay: '4.1s', duration: '10.5s', size: 8 },
  { left: '41%', delay: '1.1s', duration: '12.5s', size: 6 },
  { left: '54%', delay: '3.4s', duration: '11.8s', size: 7 },
  { left: '68%', delay: '0.7s', duration: '13.2s', size: 5 },
  { left: '79%', delay: '2.9s', duration: '10.8s', size: 8 },
  { left: '91%', delay: '4.8s', duration: '12s', size: 6 },
];

export const CelebrationAmbientOverlay: React.FC = () => {
  const { activeHoliday, config, preset } = useCelebration();
  const prefersReducedMotion = usePrefersReducedMotion();

  if (
    activeHoliday === 'none' ||
    !preset ||
    config.showAmbientEffects === false ||
    prefersReducedMotion
  ) {
    return null;
  }

  const particleColor =
    activeHoliday === 'christmas'
      ? 'rgba(255, 255, 255, 0.55)'
      : activeHoliday === 'valentines'
      ? 'rgba(244, 63, 94, 0.35)'
      : activeHoliday === 'new_year'
      ? 'rgba(251, 191, 36, 0.45)'
      : activeHoliday === 'easter'
      ? 'rgba(16, 185, 129, 0.35)'
      : 'rgba(245, 158, 11, 0.35)';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-[5]"
    >
      <style>{`
        @keyframes fpbSeasonalFloat {
          0% { transform: translateY(-10vh) translateX(0px) rotate(0deg); opacity: 0; }
          12% { opacity: 0.75; }
          85% { opacity: 0.65; }
          100% { transform: translateY(105vh) translateX(18px) rotate(180deg); opacity: 0; }
        }
      `}</style>
      {SEASONAL_MOTES.map((mote, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            top: '-24px',
            left: mote.left,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            borderRadius: activeHoliday === 'new_year' ? '2px' : '9999px',
            backgroundColor: particleColor,
            boxShadow: `0 0 8px ${particleColor}`,
            animation: `fpbSeasonalFloat ${mote.duration} linear ${mote.delay} infinite`,
          }}
        />
      ))}
    </div>
  );
};

interface CelebrationBannerProps {
  customerName?: string;
  compact?: boolean;
  className?: string;
}

const getHolidayBadgeIcon = (holidayId: HolidayId) => {
  switch (holidayId) {
    case 'christmas':
      return <Gift className="w-4 h-4 shrink-0" />;
    case 'valentines':
      return <Heart className="w-4 h-4 shrink-0" />;
    case 'easter':
      return <Sun className="w-4 h-4 shrink-0" />;
    case 'new_year':
      return <Sparkles className="w-4 h-4 shrink-0" />;
    default:
      return <Calendar className="w-4 h-4 shrink-0" />;
  }
};

export const CelebrationBanner: React.FC<CelebrationBannerProps> = ({
  customerName,
  compact = false,
  className = '',
}) => {
  const { activeHoliday, preset, activeWish, promos, openPromos, isDismissed, dismissBanner } = useCelebration();
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);

  if (activeHoliday === 'none' || !preset || !activeWish || isDismissed) {
    return null;
  }

  const firstName = customerName ? customerName.trim().split(/\s+/)[0] : undefined;
  const personalizedNotice = firstName
    ? `${firstName}, ${activeWish.noticeMessage.charAt(0).toLowerCase()}${activeWish.noticeMessage.slice(1)}`
    : activeWish.noticeMessage;

  if (compact) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border ${preset.borderClass} ${preset.surfaceClass} px-4 py-3.5 shadow-sm transition-colors ${className}`}
      >
        <div className={`absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r ${preset.topAccentGradient}`} />
        <div className="flex items-start gap-3">
          <div className="shrink-0 pt-0.5">
            <FirstPacificLogo className="w-9 h-9" celebrationHoliday={activeHoliday} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className={`${preset.accentTextClass}`}>
                {getHolidayBadgeIcon(activeHoliday)}
              </span>
              <p className={`text-xs font-bold tracking-wide uppercase ${preset.accentTextClass}`}>
                {activeWish.noticeTitle}
              </p>
            </div>
            <p className={`text-xs mt-1 leading-relaxed ${preset.subTextClass}`}>
              {personalizedNotice}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
        aria-label={`${preset.name} Notice`}
        className={`relative overflow-hidden rounded-2xl border ${preset.borderClass} ${preset.surfaceClass} p-4 sm:p-5 shadow-sm mb-6 ${className}`}
      >
        <div className={`absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r ${preset.topAccentGradient}`} />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="shrink-0">
              <FirstPacificLogo className="w-12 h-12 sm:w-14 sm:h-14" celebrationHoliday={activeHoliday} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${preset.accentTextClass}`}>
                  {getHolidayBadgeIcon(activeHoliday)}
                  {preset.badgeText}
                </span>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {preset.seasonWindowLabel}
                </span>
              </div>

              <h2 className="text-base sm:text-lg font-serif font-bold text-slate-950 dark:text-white tracking-tight mt-0.5">
                {activeWish.noticeTitle}
                {firstName ? `, ${firstName}` : ''}
              </h2>

              <p className={`text-xs sm:text-sm mt-1 leading-relaxed max-w-3xl ${preset.subTextClass}`}>
                {activeWish.noticeMessage}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-end md:self-center">
            {promos.length > 0 && (
              <button
                type="button"
                onClick={openPromos}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold tracking-wide text-slate-900 dark:text-white border border-slate-300/90 dark:border-white/20 bg-white/80 dark:bg-white/[0.06] hover:bg-white dark:hover:bg-white/[0.12] transition-colors whitespace-nowrap cursor-pointer"
              >
                View {promos.length} {promos.length === 1 ? 'Offer' : 'Offers'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCardModalOpen(true)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold tracking-wide transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${preset.buttonClass}`}
            >
              <MailCheck className="w-3.5 h-3.5" />
              <span>Read Holiday Wish</span>
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss holiday greeting"
              title="Dismiss greeting"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.section>

      <AnimatePresence>
        {isCardModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCardModalOpen(false)}
            className="fixed inset-0 z-[220] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-lg rounded-3xl border ${preset.borderClass} bg-white dark:bg-[#0B111E] text-slate-900 dark:text-white shadow-2xl overflow-hidden`}
            >
              <div className={`h-1.5 w-full bg-gradient-to-r ${preset.topAccentGradient}`} />
              <div className="p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-3.5">
                    <FirstPacificLogo className="w-12 h-12 shrink-0" celebrationHoliday={activeHoliday} />
                    <div>
                      <p className={`text-[11px] font-bold uppercase tracking-widest ${preset.accentTextClass}`}>
                        {preset.name}
                      </p>
                      <h3 className="text-xl font-serif font-bold text-slate-950 dark:text-white mt-0.5">
                        {activeWish.emailHeadline}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCardModalOpen(false)}
                    aria-label="Close holiday card"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="py-5 space-y-3.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {activeWish.emailParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span>First Pacific Bank &bull; Member FDIC</span>
                  <button
                    type="button"
                    onClick={() => setIsCardModalOpen(false)}
                    className={`px-4 py-2 rounded-xl font-semibold cursor-pointer ${preset.buttonClass}`}
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
