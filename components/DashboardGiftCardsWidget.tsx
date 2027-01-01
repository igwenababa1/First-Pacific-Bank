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
import { useNavigate } from 'react-router-dom';
import { Account, NotificationType, Transaction } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  GIFT_CARD_CATALOG,
  GiftCardDefinition,
  loadPurchasedGiftCards,
} from './giftCards/GiftCardCatalog';
import { GiftCardFrontFace } from './giftCards/AuthenticGiftCard';
import { GiftCardCheckoutModal } from './giftCards/GiftCardCheckoutModal';

interface DashboardGiftCardsWidgetProps {
  accounts: Account[];
  onUpdateAccount?: (id: string, updates: Partial<Account>) => void;
  onCreateBankTransaction?: (
    transaction: Omit<Transaction, 'id' | 'status' | 'statusTimestamps' | 'type'>
  ) => Promise<Transaction | null>;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
  userEmail?: string;
  userName?: string;
}

export const DashboardGiftCardsWidget: React.FC<DashboardGiftCardsWidgetProps> = ({
  accounts,
  onUpdateAccount,
  onCreateBankTransaction,
  addNotification,
  userEmail,
  userName,
}) => {
  const navigate = useNavigate();
  const { formatCurrency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();

  const cards = useMemo(
    () => GIFT_CARD_CATALOG.filter((card) => card.featured),
    []
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [selectedCard, setSelectedCard] = useState<GiftCardDefinition | null>(null);
  const [ownedCount, setOwnedCount] = useState(() => loadPurchasedGiftCards().length);

  // Touch swipe tracking
  const touchStartXRef = useRef<number | null>(null);

  // Subtle 3D tilt, sheen, and floor shadow tracking on active card stage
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
      `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.28), transparent 52%)`
  );

  const activeCard = cards[activeIndex] || cards[0];
  const prevIndex = (activeIndex - 1 + cards.length) % cards.length;
  const nextIndex = (activeIndex + 1) % cards.length;
  const prevCard = cards[prevIndex];
  const nextCard = cards[nextIndex];

  const totalBalance = accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  const effectivelyPaused = isHoverPaused || isUserPaused || Boolean(selectedCard) || Boolean(prefersReducedMotion);

  const handleStep = useCallback(
    (delta: number) => {
      setDirection(delta);
      setActiveIndex((prev) => (prev + delta + cards.length) % cards.length);
    },
    [cards.length]
  );

  // Auto-cycle smoothly across featured official gift cards
  useEffect(() => {
    if (effectivelyPaused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % cards.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [effectivelyPaused, cards.length]);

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
        aria-label="Official Gift Cards"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerEnter={() => setIsHoverPaused(true)}
        onPointerLeave={handlePointerLeave}
        className="bank-widget-card flex flex-col h-full justify-between relative p-5 rounded-2xl bg-white dark:bg-[#0F141D] border border-[#E5E7EB] dark:border-[#1E293B] overflow-hidden text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#012169]/40 dark:focus-visible:ring-[#2563EB]/50"
      >
        {/* Minimalist Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB]">
              Gift Cards
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 truncate">
              {GIFT_CARD_CATALOG.length} official brands{ownedCount > 0 ? ` · ${ownedCount} owned` : ' · Instant digital code'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsUserPaused((prev) => !prev)}
              aria-label={isUserPaused ? 'Play card rotation' : 'Pause card rotation'}
              title={isUserPaused ? 'Play rotation' : 'Pause rotation'}
              className="w-7 h-7 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F9FAFB] dark:bg-[#111827] text-[#374151] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {isUserPaused ? <Play className="w-3 h-3 ml-0.5" /> : <Pause className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/digital-store')}
              className="text-xs font-medium text-[#012169] dark:text-[#60A5FA] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              View all
            </button>
          </div>
        </div>

        {/* 3D Shifting Official Card Deck Stage */}
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative flex-1 min-h-[178px] my-3 flex items-center justify-center [perspective:1200px] select-none overflow-hidden"
        >
          {/* Left peeking official card in 3D depth */}
          <motion.button
            key={`prev-${prevCard.id}`}
            type="button"
            data-keep-dark="true"
            onClick={() => handleStep(-1)}
            aria-label={`Show ${prevCard.brand} gift card`}
            initial={false}
            animate={{
              x: '-44%',
              scale: 0.72,
              rotateY: 26,
              rotateZ: -7,
              opacity: 0.45,
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[64%] max-w-[228px] aspect-[1.586/1] rounded-xl overflow-hidden shadow-md cursor-pointer focus:outline-none hover:opacity-75 transition-opacity"
            style={{ transformStyle: 'preserve-3d', zIndex: 1 }}
          >
            <GiftCardFrontFace
              cardId={prevCard.id}
              amount={prevCard.displayDenomination}
              showHangSlot={false}
            />
          </motion.button>

          {/* Right peeking official card in 3D depth */}
          <motion.button
            key={`next-${nextCard.id}`}
            type="button"
            data-keep-dark="true"
            onClick={() => handleStep(1)}
            aria-label={`Show ${nextCard.brand} gift card`}
            initial={false}
            animate={{
              x: '44%',
              scale: 0.72,
              rotateY: -26,
              rotateZ: 7,
              opacity: 0.45,
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[64%] max-w-[228px] aspect-[1.586/1] rounded-xl overflow-hidden shadow-md cursor-pointer focus:outline-none hover:opacity-75 transition-opacity"
            style={{ transformStyle: 'preserve-3d', zIndex: 1 }}
          >
            <GiftCardFrontFace
              cardId={nextCard.id}
              amount={nextCard.displayDenomination}
              showHangSlot={false}
            />
          </motion.button>

          {/* Dynamic grounded contact shadow beneath the active card */}
          <motion.div
            aria-hidden="true"
            style={prefersReducedMotion ? undefined : { x: shadowX }}
            className="pointer-events-none absolute bottom-1 w-[62%] max-w-[210px] h-4 rounded-full bg-black/25 dark:bg-black/55 blur-md"
          />

          {/* Active Hero 3D Official Card */}
          <motion.div
            style={
              prefersReducedMotion
                ? { zIndex: 10 }
                : { rotateX, rotateY, transformStyle: 'preserve-3d', zIndex: 10 }
            }
            className="relative w-[74%] max-w-[262px] aspect-[1.586/1]"
          >
            <AnimatePresence mode="wait" custom={direction}>
              <motion.button
                key={activeCard.id}
                type="button"
                data-keep-dark="true"
                custom={direction}
                onClick={() => setSelectedCard(activeCard)}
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
                className="group relative w-full h-full rounded-xl overflow-hidden shadow-[0_20px_38px_-14px_rgba(15,23,42,0.48)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#012169] dark:focus-visible:ring-[#2563EB]"
                aria-label={`Buy ${activeCard.name}`}
              >
                <GiftCardFrontFace
                  cardId={activeCard.id}
                  amount={activeCard.displayDenomination}
                  showHangSlot={false}
                />
                {/* Working pointer-tracked specular light sweep on card hover */}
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
            aria-label="Previous gift card"
            className="absolute left-0.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white/95 dark:bg-[#0F141D]/95 text-[#374151] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-white shadow-sm flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Next gift card"
            className="absolute right-0.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white/95 dark:bg-[#0F141D]/95 text-[#374151] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-white shadow-sm flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Active Card Details & Instant Bank Purchase CTA */}
        <div className="space-y-3 pt-2.5 border-t border-[#F3F4F6] dark:border-[#1E293B]">
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                  {activeCard.name}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 flex-wrap">
                <span className="tabular-nums">
                  ${activeCard.minAmount}–${activeCard.maxAmount}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums truncate">
                  Bal {formatCurrency(totalBalance)}
                </span>
                {activeCard.officialSite && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a
                      href={activeCard.officialSite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#012169] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
                    >
                      <span>{activeCard.officialSiteLabel}</span>
                      <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                    </a>
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCard(activeCard)}
              className="h-9 px-3.5 rounded-lg bg-[#012169] hover:bg-[#001a54] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <span>Buy {activeCard.brand}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Minimal dot indicators & tabular counter */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium tabular-nums text-[#6B7280] dark:text-[#9CA3AF] w-12">
              {slideCounter}
            </span>
            <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Featured gift cards">
              {cards.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={c.brand}
                  onClick={() => {
                    setDirection(idx > activeIndex ? 1 : -1);
                    setActiveIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                    idx === activeIndex
                      ? 'w-5 bg-[#012169] dark:bg-[#2563EB]'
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

      {/* Direct In-Bank Checkout Modal (no external redirect required) */}
      <GiftCardCheckoutModal
        card={selectedCard}
        accounts={accounts}
        onClose={() => setSelectedCard(null)}
        onUpdateAccount={onUpdateAccount}
        onCreateBankTransaction={onCreateBankTransaction}
        addNotification={addNotification}
        onPurchased={() => setOwnedCount(loadPurchasedGiftCards().length)}
        userEmail={userEmail}
        userName={userName}
      />
    </>
  );
};
