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
  const { activeHoliday, preset, activeWish, countryCalendar, countryHoliday, promos, openPromos, openPromosToTab, isDismissed, dismissBanner } = useCelebration();
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);

  if (activeHoliday === 'none' || !preset || !activeWish || isDismissed) {
    return null;
  }

  const effectiveBannerUrl = countryHoliday?.bannerImageUrl || preset.bannerImageUrl;
  const effectiveBannerAlt = countryHoliday?.bannerAlt || preset.bannerAlt;
  const effectiveBannerCaption = countryHoliday?.bannerCaption || preset.bannerCaption;
  const effectiveBadgeText = countryHoliday
    ? `${countryHoliday.countryFlag} ${countryHoliday.badgeText}`
    : countryCalendar
    ? `${countryCalendar.country.flag} ${preset.badgeText}`
    : preset.badgeText;
  const effectiveSeasonLabel = countryCalendar
    ? countryCalendar.season.label
    : preset.seasonWindowLabel;
  const effectiveKicker = countryHoliday?.emailKickerLabel || preset.emailKickerLabel;
  const effectiveTagline = countryHoliday?.tagline || preset.tagline;
  const effectiveAccentHex = countryHoliday?.accentHex || preset.accentHex;

  const firstName = customerName ? customerName.trim().split(/\s+/)[0] : undefined;
  const personalizedNotice = firstName
    ? `${firstName}, ${activeWish.noticeMessage.charAt(0).toLowerCase()}${activeWish.noticeMessage.slice(1)}`
    : activeWish.noticeMessage;

  if (compact) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/15 bg-white dark:bg-[#0D1424] shadow-sm transition-colors ${className}`}
      >
        <div className={`h-[2px] w-full bg-gradient-to-r ${preset.topAccentGradient}`} />
        <div className="flex items-stretch gap-3.5 p-3">
          <div data-keep-dark="true" className="relative w-20 sm:w-24 shrink-0 overflow-hidden rounded-xl bg-slate-900">
            <img
              src={effectiveBannerUrl}
              alt={effectiveBannerAlt}
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
            <div className="absolute bottom-1.5 left-1.5">
              <FirstPacificLogo className="w-6 h-6 drop-shadow" celebrationHoliday={activeHoliday} />
            </div>
          </div>
          <div className="min-w-0 flex-1 py-0.5 flex flex-col justify-center">
            <div className="flex items-center gap-1.5">
              <span className={`${preset.accentTextClass}`}>
                {getHolidayBadgeIcon(activeHoliday)}
              </span>
              <p className={`text-[10.5px] font-bold tracking-[0.08em] uppercase truncate ${preset.accentTextClass}`}>
                {activeWish.noticeTitle}
              </p>
            </div>
            <p className="text-xs mt-1 leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">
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
        data-keep-dark="true"
        className={`relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/15 bg-slate-950 text-white shadow-md mb-6 ${className}`}
      >
        {/* Full-bleed season-matched photographic hero banner */}
        <img
          src={effectiveBannerUrl}
          alt={effectiveBannerAlt}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* High-contrast editorial scrim for razor-sharp legibility */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-r ${preset.scrimGradientClass}`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-slate-950/35"
        />
        <div className={`relative z-10 h-[3px] w-full bg-gradient-to-r ${preset.topAccentGradient}`} />

        <div className="relative z-10 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="shrink-0 p-1.5 rounded-2xl bg-slate-950/45 backdrop-blur-sm border border-white/20 shadow-lg">
              <FirstPacificLogo className="w-11 h-11 sm:w-12 sm:h-12" celebrationHoliday={activeHoliday} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-amber-200">
                  {getHolidayBadgeIcon(activeHoliday)}
                  {effectiveBadgeText}
                </span>
                <span className="text-white/40" aria-hidden="true">·</span>
                <span className="text-[11px] font-medium text-white/80">
                  {effectiveSeasonLabel}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-serif font-bold text-white tracking-tight mt-1 drop-shadow-sm">
                {activeWish.noticeTitle}
                {firstName ? `, ${firstName}` : ''}
              </h2>

              <p className="text-xs sm:text-[13.5px] mt-1.5 leading-relaxed max-w-2xl text-white/85">
                {activeWish.noticeMessage}
              </p>

              <p className="text-[10.5px] italic font-serif text-white/65 mt-2">
                {effectiveBannerCaption}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-end md:self-center">
            {promos.length > 0 && (
              <button
                type="button"
                onClick={openPromos}
                className="px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide text-white border border-white/30 bg-slate-950/45 backdrop-blur-sm hover:bg-slate-950/70 transition-colors whitespace-nowrap cursor-pointer"
              >
                View {promos.length} {promos.length === 1 ? 'Offer' : 'Offers'}
              </button>
            )}
            <button
              type="button"
              onClick={() => openPromosToTab('redeem')}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide text-amber-100 border border-amber-200/40 bg-slate-950/45 backdrop-blur-sm hover:bg-slate-950/70 transition-colors whitespace-nowrap cursor-pointer"
            >
              Redeem Code
            </button>
            <button
              type="button"
              onClick={() => setIsCardModalOpen(true)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide bg-white hover:bg-slate-100 text-slate-950 shadow-sm transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
            >
              <MailCheck className="w-3.5 h-3.5" />
              <span>Read Holiday Wish</span>
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss holiday greeting"
              title="Dismiss greeting"
              className="p-2.5 rounded-xl text-white/80 hover:text-white bg-slate-950/35 hover:bg-slate-950/65 border border-white/15 backdrop-blur-sm transition-colors cursor-pointer"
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
              className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B111E] text-slate-900 dark:text-white shadow-2xl overflow-hidden"
            >
              <div className={`h-[3px] w-full bg-gradient-to-r ${preset.topAccentGradient} shrink-0`} />

              {/* Full-bleed Seasonal Hero Image Header (aligned 1:1 with seasonal email) */}
              <div data-keep-dark="true" className="relative h-44 sm:h-52 w-full shrink-0 bg-slate-950 overflow-hidden">
                <img
                  src={effectiveBannerUrl}
                  alt={effectiveBannerAlt}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-slate-950/20" />
                <button
                  type="button"
                  onClick={() => setIsCardModalOpen(false)}
                  aria-label="Close holiday card"
                  className="absolute top-3.5 right-3.5 p-2 rounded-full bg-slate-950/55 hover:bg-slate-950/80 border border-white/20 text-white backdrop-blur-sm transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-1 rounded-xl bg-slate-950/50 border border-white/20 backdrop-blur-sm shrink-0">
                      <FirstPacificLogo className="w-9 h-9" celebrationHoliday={activeHoliday} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-amber-200 truncate">
                        {effectiveKicker}
                      </p>
                      <p className="text-[11px] font-serif italic text-white/80 truncate">
                        {effectiveBannerCaption}
                      </p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-block shrink-0 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-950/55 border border-white/20 text-white/90">
                    {countryCalendar ? `${countryCalendar.country.flag} ${countryCalendar.country.name}` : preset.seasonWindowLabel}
                  </span>
                </div>
              </div>

              {/* Scrollable Editorial Letter Content */}
              <div className="overflow-y-auto p-6 sm:p-8">
                <h3 className="text-xl sm:text-2xl font-serif font-bold text-slate-950 dark:text-white leading-snug tracking-tight text-center">
                  {activeWish.emailHeadline}
                </h3>
                <p className="text-xs font-serif italic text-slate-500 dark:text-slate-400 text-center mt-1.5">
                  {effectiveTagline}
                </p>
                <div className="w-12 h-[2px] mx-auto my-5 rounded-full" style={{ backgroundColor: effectiveAccentHex }} />

                <div className="space-y-3.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {firstName && !(activeWish.emailParagraphs?.[0] || '').toLowerCase().startsWith('dear ') && (
                    <p className="font-serif font-bold text-slate-950 dark:text-white">
                      Dear {firstName},
                    </p>
                  )}
                  {activeWish.emailParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                {countryCalendar && countryCalendar.upcomingHolidays.length > 0 && (
                  <div className="mt-6 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200/70 dark:border-white/10">
                      <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-slate-200">
                        {countryCalendar.country.flag} {countryCalendar.country.regionLabel}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {countryCalendar.season.label}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {countryCalendar.upcomingHolidays
                        .filter((h) => !countryHoliday || h.id !== countryHoliday.id)
                        .slice(0, 3)
                        .map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                            <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                              {item.name}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                              {item.dateLabel}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-white/10">
                  <p className="text-xs text-slate-500 dark:text-slate-400">With warmest regards,</p>
                  <p className="text-sm font-serif font-bold text-slate-950 dark:text-white mt-0.5">
                    Private Client Relations &amp; Global Treasury
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    First Pacific Bank, N.A. &bull; Member FDIC &bull; Equal Housing Lender
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                  {promos.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsCardModalOpen(false);
                        openPromos();
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-white/20 text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      Explore {promos.length} Seasonal {promos.length === 1 ? 'Offer' : 'Offers'}
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Available 24/7 throughout the season
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsCardModalOpen(false)}
                    className="px-5 py-2 rounded-xl text-xs font-semibold bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 transition-colors cursor-pointer"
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

