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
  const [isPaused, setIsPaused] = useState(false);
  const [selectedCard, setSelectedCard] = useState<GiftCardDefinition | null>(null);
  const [ownedCount, setOwnedCount] = useState(() => loadPurchasedGiftCards().length);

  // Subtle 3D tilt tracking on active card stage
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
      `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.28), transparent 55%)`
  );

  const activeCard = cards[activeIndex] || cards[0];
  const prevIndex = (activeIndex - 1 + cards.length) % cards.length;
  const nextIndex = (activeIndex + 1) % cards.length;
  const prevCard = cards[prevIndex];
  const nextCard = cards[nextIndex];

  const totalBalance = accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

  // Auto-cycle smoothly across all gift cards while not paused or checking out
  useEffect(() => {
    if (isPaused || selectedCard || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % cards.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [isPaused, selectedCard, prefersReducedMotion, cards.length]);

  const handleStep = (delta: number) => {
    setDirection(delta);
    setActiveIndex((prev) => (prev + delta + cards.length) % cards.length);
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
        className="bank-widget-card flex flex-col h-full justify-between relative p-5 rounded-2xl bg-white dark:bg-[#0f141d] border border-slate-200 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-white"
        onPointerEnter={() => setIsPaused(true)}
        onPointerLeave={handlePointerLeave}
      >
        {/* Minimalist Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Gift Cards
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Buy direct from balance · $0 fee{ownedCount > 0 ? ` · ${ownedCount} owned` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/digital-store')}
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all
          </button>
        </div>

        {/* 3D Shifting Card Deck Stage */}
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          className="relative flex-1 min-h-[168px] my-3 flex items-center justify-center [perspective:1100px] select-none"
        >
          {/* Left peeking card in 3D depth */}
          <motion.button
            key={`prev-${prevCard.id}`}
            type="button"
            onClick={() => handleStep(-1)}
            aria-label={`Show ${prevCard.brand} gift card`}
            initial={false}
            animate={{
              x: -88,
              scale: 0.72,
              rotateY: 28,
              rotateZ: -8,
              opacity: 0.42,
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[68%] max-w-[230px] aspect-[1.586/1] rounded-xl overflow-hidden shadow-md cursor-pointer focus:outline-none hover:opacity-75 transition-opacity"
            style={{ transformStyle: 'preserve-3d', zIndex: 1 }}
          >
            <GiftCardFrontFace
              cardId={prevCard.id}
              amount={prevCard.displayDenomination}
              showHangSlot={false}
            />
          </motion.button>

          {/* Right peeking card in 3D depth */}
          <motion.button
            key={`next-${nextCard.id}`}
            type="button"
            onClick={() => handleStep(1)}
            aria-label={`Show ${nextCard.brand} gift card`}
            initial={false}
            animate={{
              x: 88,
              scale: 0.72,
              rotateY: -28,
              rotateZ: 8,
              opacity: 0.42,
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[68%] max-w-[230px] aspect-[1.586/1] rounded-xl overflow-hidden shadow-md cursor-pointer focus:outline-none hover:opacity-75 transition-opacity"
            style={{ transformStyle: 'preserve-3d', zIndex: 1 }}
          >
            <GiftCardFrontFace
              cardId={nextCard.id}
              amount={nextCard.displayDenomination}
              showHangSlot={false}
            />
          </motion.button>

          {/* Active Hero 3D Card */}
          <motion.div
            style={
              prefersReducedMotion
                ? { zIndex: 10 }
                : { rotateX, rotateY, transformStyle: 'preserve-3d', zIndex: 10 }
            }
            className="relative w-[78%] max-w-[264px] aspect-[1.586/1]"
          >
            <AnimatePresence mode="wait" custom={direction}>
              <motion.button
                key={activeCard.id}
                type="button"
                custom={direction}
                onClick={() => setSelectedCard(activeCard)}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        x: direction > 0 ? 52 : -52,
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
                        x: direction > 0 ? -52 : 52,
                        rotateY: direction > 0 ? 24 : -24,
                        scale: 0.88,
                      }
                }
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full h-full rounded-xl overflow-hidden shadow-[0_18px_38px_-14px_rgba(15,23,42,0.45)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                aria-label={`Buy ${activeCard.name}`}
              >
                <GiftCardFrontFace
                  cardId={activeCard.id}
                  amount={activeCard.displayDenomination}
                  showHangSlot={false}
                />
                {/* Delicate specular light sweep on pointer hover */}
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
            aria-label="Previous gift card"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-[#0f141d]/90 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Next gift card"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-[#0f141d]/90 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Active Card Details & Instant Bank Purchase CTA */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                {activeCard.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                ${activeCard.minAmount}–${activeCard.maxAmount} · Balance {formatCurrency(totalBalance)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCard(activeCard)}
              className="h-9 px-3.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <span>Buy {activeCard.brand}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Minimal dot indicators for all 10 shifting cards */}
          <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Gift cards">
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
                    ? 'w-5 bg-slate-900 dark:bg-white'
                    : 'w-1.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-500'
                }`}
              />
            ))}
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
