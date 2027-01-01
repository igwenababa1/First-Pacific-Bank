import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pause,
  Play,
} from 'lucide-react';
import { NotificationType } from '../types';
import {
  IDME_COUNTRIES,
  IDME_PROGRAMS,
  IdMeProgramId,
  getMatchingAgencies,
  loadIdMeFilings,
} from './idme/IdMeCatalog';
import { IdMeCardArt } from './idme/IdMeCardArt';
import { IdMeFilingModal } from './idme/IdMeFilingModal';

interface DashboardIdMeWidgetProps {
  userName?: string;
  userEmail?: string;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
}

const SAMPLE_REGION_BY_PROGRAM: Record<
  IdMeProgramId,
  { country: string; state: string; city: string }
> = {
  identity: { country: 'United States', state: 'Alabama', city: 'Guntersville' },
  government: { country: 'United States', state: 'Alabama', city: 'Guntersville' },
  military: { country: 'United States', state: 'Texas', city: 'Houston' },
  healthcare: { country: 'United States', state: 'Alabama', city: 'Birmingham' },
  responder: { country: 'United States', state: 'California', city: 'San Francisco' },
  education: { country: 'United States', state: 'California', city: 'Los Angeles' },
  discounts: { country: 'Canada', state: 'Ontario', city: 'Toronto' },
};

export const DashboardIdMeWidget: React.FC<DashboardIdMeWidgetProps> = ({
  userName,
  userEmail,
  addNotification,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const cards = useMemo(
    () =>
      IDME_PROGRAMS.map((program) => {
        const region = SAMPLE_REGION_BY_PROGRAM[program.id];
        const sampleAgency = getMatchingAgencies(
          program.id,
          region.country,
          region.state,
          region.city
        )[0];
        return {
          program,
          agencyLabel: sampleAgency?.name || program.name,
          locationLabel: sampleAgency
            ? `${sampleAgency.city}, ${sampleAgency.country}`
            : `${IDME_COUNTRIES.length} countries`,
        };
      }),
    []
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'file' | 'wallet'>('file');
  const [modalProgram, setModalProgram] = useState<IdMeProgramId>('identity');
  const [savedCount, setSavedCount] = useState(() => loadIdMeFilings().length);

  // Touch swipe tracking
  const touchStartXRef = useRef<number | null>(null);

  // 3D pointer tilt, sheen & dynamic contact shadow
  const stageRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 190, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 190, damping: 24 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-11, 11]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [9, -9]);
  const shadowX = useTransform(smoothX, [-0.5, 0.5], [14, -14]);
  const sheenX = useTransform(smoothX, [-0.5, 0.5], ['12%', '88%']);
  const sheenY = useTransform(smoothY, [-0.5, 0.5], ['12%', '88%']);
  const sheenBackground = useTransform(
    [sheenX, sheenY],
    ([x, y]) =>
      `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.26), transparent 52%)`
  );

  const activeItem = cards[activeIndex] || cards[0];
  const prevIndex = (activeIndex - 1 + cards.length) % cards.length;
  const nextIndex = (activeIndex + 1) % cards.length;
  const prevItem = cards[prevIndex];
  const nextItem = cards[nextIndex];

  const effectivelyPaused =
    isHoverPaused || isUserPaused || isModalOpen || Boolean(prefersReducedMotion);

  const handleStep = useCallback(
    (delta: number) => {
      setDirection(delta);
      setActiveIndex((prev) => (prev + delta + cards.length) % cards.length);
    },
    [cards.length]
  );

  // Auto-cycle smoothly across all 7 official ID.me programs
  useEffect(() => {
    if (effectivelyPaused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % cards.length);
    }, 4400);
    return () => window.clearInterval(timer);
  }, [effectivelyPaused, cards.length]);

  const openModal = (programId: IdMeProgramId, tab: 'file' | 'wallet' = 'file') => {
    setModalProgram(programId);
    setModalTab(tab);
    setIsModalOpen(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !stageRef.current || e.pointerType === 'touch') return;
    const rect = stageRef.current.getBoundingClientRect();
    const px = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const py = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));
    mouseX.set(px);
    mouseY.set(py);
  };

  const handlePointerLeave = () => {
    setIsHoverPaused(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setIsHoverPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    setIsHoverPaused(false);
    if (startX === null) return;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    if (Math.abs(delta) > 36) {
      handleStep(delta < 0 ? 1 : -1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleStep(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleStep(1);
    }
  };

  const slideCounter = `${String(activeIndex + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;

  return (
    <>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="ID.me Identity & Filing"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerEnter={() => setIsHoverPaused(true)}
        onPointerLeave={handlePointerLeave}
        className="bank-widget-card flex flex-col h-full justify-between relative p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0F141D] border border-[#E5E7EB] dark:border-[#1E293B] overflow-hidden text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2BB673]/50"
      >
        {/* Minimalist Authentic ID.me Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <svg viewBox="0 0 18 18" className="w-4 h-4 shrink-0" aria-hidden="true">
                <circle cx="9" cy="9" r="8.5" fill="#2BB673" />
                <path
                  d="M5.2 9.2 7.8 11.7 12.9 6.6"
                  stroke="#FFFFFF"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <h3 className="text-sm font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB] truncate">
                ID.me Identity &amp; Filing
              </h3>
            </div>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 truncate">
              Official verification packets{savedCount > 0 ? ` · ${savedCount} saved` : ' · $0 in-bank fee'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsUserPaused((prev) => !prev)}
              aria-label={isUserPaused ? 'Play rotation' : 'Pause rotation'}
              title={isUserPaused ? 'Play rotation' : 'Pause rotation'}
              className="w-7 h-7 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F9FAFB] dark:bg-[#111827] text-[#374151] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {isUserPaused ? <Play className="w-3 h-3 ml-0.5" /> : <Pause className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => openModal(activeItem.program.id, 'wallet')}
              className="text-xs font-medium text-[#0B2545] dark:text-[#6EE7B7] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              Wallet{savedCount > 0 ? ` (${savedCount})` : ''}
            </button>
          </div>
        </div>

        {/* 3D Shifting Official ID.me Card Deck Stage */}
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative flex-1 min-h-[208px] my-3 flex items-center justify-center [perspective:1200px] select-none overflow-hidden"
        >
          {/* Left peeking credential card */}
          <motion.button
            key={`prev-${prevItem.program.id}`}
            type="button"
            data-keep-dark="true"
            onClick={() => handleStep(-1)}
            aria-label={`Show ${prevItem.program.name}`}
            initial={false}
            animate={{
              x: '-44%',
              scale: 0.72,
              rotateY: 26,
              rotateZ: -7,
              opacity: 0.45,
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[64%] max-w-[238px] aspect-[1.586/1] rounded-xl overflow-hidden shadow-md cursor-pointer focus:outline-none hover:opacity-75 transition-opacity text-left"
            style={{ transformStyle: 'preserve-3d', zIndex: 1 }}
          >
            <IdMeCardArt
              programId={prevItem.program.id}
              agencyLabel={prevItem.agencyLabel}
              locationLabel={prevItem.locationLabel}
              holderLabel={userName || 'Verified Holder'}
            />
          </motion.button>

          {/* Right peeking credential card */}
          <motion.button
            key={`next-${nextItem.program.id}`}
            type="button"
            data-keep-dark="true"
            onClick={() => handleStep(1)}
            aria-label={`Show ${nextItem.program.name}`}
            initial={false}
            animate={{
              x: '44%',
              scale: 0.72,
              rotateY: -26,
              rotateZ: 7,
              opacity: 0.45,
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[64%] max-w-[238px] aspect-[1.586/1] rounded-xl overflow-hidden shadow-md cursor-pointer focus:outline-none hover:opacity-75 transition-opacity text-left"
            style={{ transformStyle: 'preserve-3d', zIndex: 1 }}
          >
            <IdMeCardArt
              programId={nextItem.program.id}
              agencyLabel={nextItem.agencyLabel}
              locationLabel={nextItem.locationLabel}
              holderLabel={userName || 'Verified Holder'}
            />
          </motion.button>

          {/* Dynamic grounded contact shadow beneath hero card */}
          <motion.div
            aria-hidden="true"
            style={prefersReducedMotion ? undefined : { x: shadowX }}
            className="pointer-events-none absolute bottom-1 w-[62%] max-w-[218px] h-4 rounded-full bg-black/22 dark:bg-black/55 blur-md"
          />

          {/* Active Hero 3D Official ID.me Card */}
          <motion.div
            style={
              prefersReducedMotion
                ? { zIndex: 10 }
                : { rotateX, rotateY, transformStyle: 'preserve-3d', zIndex: 10 }
            }
            className="relative w-[76%] max-w-[276px] aspect-[1.586/1]"
          >
            <AnimatePresence mode="wait" custom={direction}>
              <motion.button
                key={activeItem.program.id}
                type="button"
                data-keep-dark="true"
                custom={direction}
                onClick={() => openModal(activeItem.program.id, 'file')}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        x: direction > 0 ? 48 : -48,
                        rotateY: direction > 0 ? -22 : 22,
                        scale: 0.9,
                      }
                }
                animate={{
                  opacity: 1,
                  x: 0,
                  rotateY: 0,
                  scale: 1,
                }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        x: direction > 0 ? -48 : 48,
                        rotateY: direction > 0 ? 22 : -22,
                        scale: 0.9,
                      }
                }
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="group relative w-full h-full rounded-xl overflow-hidden shadow-[0_20px_38px_-14px_rgba(15,23,42,0.45)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2BB673] text-left"
                aria-label={`File ${activeItem.program.name}`}
              >
                <IdMeCardArt
                  programId={activeItem.program.id}
                  agencyLabel={activeItem.agencyLabel}
                  locationLabel={activeItem.locationLabel}
                  holderLabel={userName || 'Verified Holder'}
                />
                {!prefersReducedMotion && (
                  <motion.div
                    className="pointer-events-none absolute inset-0 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ background: sheenBackground }}
                    aria-hidden="true"
                  />
                )}
              </motion.button>
            </AnimatePresence>
          </motion.div>

          {/* Subtle Left / Right Carousel Arrows */}
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Previous ID.me program"
            className="absolute left-0.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white/95 dark:bg-[#0F141D]/95 text-[#374151] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-white shadow-sm flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Next ID.me program"
            className="absolute right-0.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white/95 dark:bg-[#0F141D]/95 text-[#374151] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-white shadow-sm flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Active Program Details, Official Portal Link & In-Bank Filing CTA */}
        <div className="space-y-3 pt-2.5 border-t border-[#F3F4F6] dark:border-[#1E293B]">
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                {activeItem.program.name}
              </p>
              <div className="flex items-center gap-2 text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 flex-wrap">
                <span>{IDME_COUNTRIES.length} countries</span>
                <span aria-hidden="true">·</span>
                <a
                  href={activeItem.program.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#157A4A] dark:text-[#6EE7B7] hover:underline whitespace-nowrap"
                >
                  <span>{activeItem.program.officialLabel}</span>
                  <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openModal(activeItem.program.id, 'file')}
              className="h-9 px-3.5 rounded-lg bg-[#0B2545] hover:bg-[#081b33] dark:bg-[#2BB673] dark:hover:bg-[#22995E] text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <span>File {activeItem.program.shortName}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Minimal dot indicators & tabular counter */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium tabular-nums text-[#6B7280] dark:text-[#9CA3AF] w-12">
              {slideCounter}
            </span>
            <div
              className="flex items-center justify-center gap-1.5"
              role="tablist"
              aria-label="ID.me programs"
            >
              {cards.map((item, idx) => (
                <button
                  key={item.program.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={item.program.name}
                  onClick={() => {
                    setDirection(idx > activeIndex ? 1 : -1);
                    setActiveIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                    idx === activeIndex
                      ? 'w-5 bg-[#2BB673]'
                      : 'w-1.5 bg-[#D1D5DB] dark:bg-[#374151] hover:bg-[#9CA3AF] dark:hover:bg-[#6B7280]'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] w-12 text-right">
              {isUserPaused ? 'Paused' : 'Auto'}
            </span>
          </div>
        </div>
      </div>

      {/* Direct In-Bank ID.me Filing & Identity Wallet Modal */}
      <IdMeFilingModal
        isOpen={isModalOpen}
        initialProgram={modalProgram}
        initialTab={modalTab}
        userName={userName}
        userEmail={userEmail}
        onClose={() => setIsModalOpen(false)}
        onFiled={() => setSavedCount(loadIdMeFilings().length)}
        addNotification={addNotification}
      />
    </>
  );
};
