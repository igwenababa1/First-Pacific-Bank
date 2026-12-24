import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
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
  government: { country: 'United States', state: 'Alabama', city: 'Guntersville' },
  identity: { country: 'United Kingdom', state: 'England', city: 'London' },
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
  const [isPaused, setIsPaused] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'file' | 'wallet'>('file');
  const [modalProgram, setModalProgram] = useState<IdMeProgramId>('government');
  const [savedCount, setSavedCount] = useState(() => loadIdMeFilings().length);

  // Hoisted 3D pointer tilt & specular sheen tracking (always called unconditionally)
  const stageRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 22 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-12, 12]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const sheenX = useTransform(smoothX, [-0.5, 0.5], ['15%', '85%']);
  const sheenY = useTransform(smoothY, [-0.5, 0.5], ['15%', '85%']);
  const sheenBackground = useTransform(
    [sheenX, sheenY],
    ([x, y]) =>
      `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.22), transparent 55%)`
  );

  const activeItem = cards[activeIndex] || cards[0];
  const prevIndex = (activeIndex - 1 + cards.length) % cards.length;
  const nextIndex = (activeIndex + 1) % cards.length;
  const prevItem = cards[prevIndex];
  const nextItem = cards[nextIndex];

  // Auto-cycle offset from Gift Cards (3600ms) and Utility Bills (4000ms)
  useEffect(() => {
    if (isPaused || isModalOpen || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % cards.length);
    }, 4400);
    return () => window.clearInterval(timer);
  }, [isPaused, isModalOpen, prefersReducedMotion, cards.length]);

  const handleStep = (delta: number) => {
    setDirection(delta);
    setActiveIndex((prev) => (prev + delta + cards.length) % cards.length);
  };

  const openModal = (programId: IdMeProgramId, tab: 'file' | 'wallet' = 'file') => {
    setModalProgram(programId);
    setModalTab(tab);
    setIsModalOpen(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(px);
    mouseY.set(py);
  };

  const handlePointerLeave = () => {
    setIsPaused(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <>
      <div
        className="bank-widget-card flex flex-col h-full justify-between relative p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0f141d] border border-slate-200 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-white"
        onPointerEnter={() => setIsPaused(true)}
        onPointerLeave={handlePointerLeave}
      >
        {/* Minimalist Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              ID.me Identity &amp; Filing
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Custody &amp; local filings{savedCount > 0 ? ` · ${savedCount} saved` : ' · $0 fee'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal(activeItem.program.id, 'wallet')}
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Wallet{savedCount > 0 ? ` (${savedCount})` : ''}
          </button>
        </div>

        {/* 3D Shifting ID.me Card Deck Stage */}
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          className="relative flex-1 min-h-[208px] my-4 flex items-center justify-center [perspective:1100px] select-none"
        >
          {/* Left peeking credential card */}
          <motion.button
            key={`prev-${prevItem.program.id}`}
            type="button"
            onClick={() => handleStep(-1)}
            aria-label={`Show ${prevItem.program.name}`}
            initial={false}
            animate={{
              x: -90,
              scale: 0.72,
              rotateY: 28,
              rotateZ: -8,
              opacity: 0.42,
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[68%] max-w-[238px] aspect-[1.586/1] rounded-xl overflow-hidden shadow-md cursor-pointer focus:outline-none hover:opacity-75 transition-opacity text-left"
            style={{ transformStyle: 'preserve-3d', zIndex: 1 }}
          >
            <IdMeCardArt
              programId={prevItem.program.id}
              agencyLabel={prevItem.agencyLabel}
              locationLabel={prevItem.locationLabel}
              holderLabel={userName || 'In-bank filing packet'}
            />
          </motion.button>

          {/* Right peeking credential card */}
          <motion.button
            key={`next-${nextItem.program.id}`}
            type="button"
            onClick={() => handleStep(1)}
            aria-label={`Show ${nextItem.program.name}`}
            initial={false}
            animate={{
              x: 90,
              scale: 0.72,
              rotateY: -28,
              rotateZ: 8,
              opacity: 0.42,
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[68%] max-w-[238px] aspect-[1.586/1] rounded-xl overflow-hidden shadow-md cursor-pointer focus:outline-none hover:opacity-75 transition-opacity text-left"
            style={{ transformStyle: 'preserve-3d', zIndex: 1 }}
          >
            <IdMeCardArt
              programId={nextItem.program.id}
              agencyLabel={nextItem.agencyLabel}
              locationLabel={nextItem.locationLabel}
              holderLabel={userName || 'In-bank filing packet'}
            />
          </motion.button>

          {/* Active Hero 3D Credential Card */}
          <motion.div
            style={
              prefersReducedMotion
                ? { zIndex: 10 }
                : { rotateX, rotateY, transformStyle: 'preserve-3d', zIndex: 10 }
            }
            className="relative w-[80%] max-w-[280px] aspect-[1.586/1]"
          >
            <AnimatePresence mode="wait" custom={direction}>
              <motion.button
                key={activeItem.program.id}
                type="button"
                custom={direction}
                onClick={() => openModal(activeItem.program.id, 'file')}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        x: direction > 0 ? 54 : -54,
                        rotateY: direction > 0 ? -24 : 24,
                        scale: 0.88,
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
                        x: direction > 0 ? -54 : 54,
                        rotateY: direction > 0 ? 24 : -24,
                        scale: 0.88,
                      }
                }
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full h-full rounded-xl overflow-hidden shadow-[0_18px_38px_-14px_rgba(15,23,42,0.45)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 text-left"
                aria-label={`File ${activeItem.program.name}`}
              >
                <IdMeCardArt
                  programId={activeItem.program.id}
                  agencyLabel={activeItem.agencyLabel}
                  locationLabel={activeItem.locationLabel}
                  holderLabel={userName || 'In-bank filing packet'}
                />
                {!prefersReducedMotion && (
                  <motion.div
                    className="pointer-events-none absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300"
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
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-[#0f141d]/90 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Next ID.me program"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-[#0f141d]/90 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Active Program Details & Instant In-Bank Filing CTA */}
        <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                {activeItem.program.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {IDME_COUNTRIES.length} countries · States, cities &amp; custom agencies
              </p>
            </div>
            <button
              type="button"
              onClick={() => openModal(activeItem.program.id, 'file')}
              className="h-9 px-3.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <span>File {activeItem.program.shortName}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Minimal dot indicators for all 7 ID.me programs */}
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
                    ? 'w-5 bg-slate-900 dark:bg-white'
                    : 'w-1.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-500'
                }`}
              />
            ))}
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
