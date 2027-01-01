import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Account, NotificationType, Transaction } from '../types';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  getFeaturedUtilityProviders,
  loadUtilityReceipts,
  UTILITY_PROVIDERS,
  UtilityCategoryId,
  UtilityProvider,
} from './utilities/UtilityCatalog';
import { UtilityGalleryTile } from './utilities/UtilityCardArt';
import { UtilityBillCheckoutModal } from './utilities/UtilityBillCheckoutModal';

interface DashboardUtilityBillsWidgetProps {
  accounts: Account[];
  onUpdateAccount?: (id: string, updates: Partial<Account>) => void;
  onCreateBankTransaction?: (
    transaction: Omit<Transaction, 'id' | 'status' | 'statusTimestamps' | 'type'>
  ) => Promise<Transaction | null>;
  addNotification?: (type: NotificationType, title: string, message: string) => void;
  userEmail?: string;
}

export const DashboardUtilityBillsWidget: React.FC<DashboardUtilityBillsWidgetProps> = ({
  accounts,
  onUpdateAccount,
  onCreateBankTransaction,
  addNotification,
  userEmail,
}) => {
  const { formatCurrency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();

  const featuredProviders = useMemo(() => getFeaturedUtilityProviders(), []);
  const pageCount = Math.max(1, Math.ceil(featuredProviders.length / 4));

  const [pageIndex, setPageIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalView, setModalView] = useState<'directory' | 'configure' | 'receipts'>('directory');
  const [modalCategory, setModalCategory] = useState<UtilityCategoryId>('mobile');
  const [modalProviderId, setModalProviderId] = useState<string | undefined>(undefined);
  const [paidCount, setPaidCount] = useState(() => loadUtilityReceipts().length);

  const visibleProviders = useMemo(() => {
    const start = pageIndex * 4;
    return featuredProviders.slice(start, start + 4);
  }, [featuredProviders, pageIndex]);

  // Subtle auto-shift across the 3 realistic US gallery sets (AT&T / Verizon / ConEd / Duke -> T-Mobile / Xfinity / PG&E / FPL -> AT&T Fiber / Fios / Spectrum / WM)
  useEffect(() => {
    if (isPaused || isModalOpen || prefersReducedMotion || pageCount <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setPageIndex((prev) => (prev + 1) % pageCount);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isPaused, isModalOpen, prefersReducedMotion, pageCount]);

  const handleStep = (delta: number) => {
    setDirection(delta);
    setPageIndex((prev) => (prev + delta + pageCount) % pageCount);
  };

  const openProviderCheckout = (provider: UtilityProvider) => {
    setModalCategory(provider.category);
    setModalProviderId(provider.id);
    setModalView('configure');
    setIsModalOpen(true);
  };

  const openAllBillers = () => {
    setModalProviderId(undefined);
    setModalView('directory');
    setIsModalOpen(true);
  };

  return (
    <>
      <div
        className="bank-widget-card flex flex-col h-full justify-between relative p-5 rounded-2xl bg-white dark:bg-[#0f141d] border border-slate-200 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-white"
        onPointerEnter={() => setIsPaused(true)}
        onPointerLeave={() => setIsPaused(false)}
      >
        {/* Minimalist Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Utility Bills
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              AT&amp;T, Verizon &amp; local billers · $0 fee{paidCount > 0 ? ` · ${paidCount} paid` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={openAllBillers}
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            More
          </button>
        </div>

        {/* 2x2 Realistic Utility Biller Gallery Grid */}
        <div className="relative flex-1 my-3 min-h-[218px] [perspective:1100px]">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={pageIndex}
              custom={direction}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction > 0 ? 28 : -28, rotateY: direction > 0 ? -8 : 8 }
              }
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction > 0 ? -28 : 28, rotateY: direction > 0 ? 8 : -8 }
              }
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-2 gap-2.5 h-full"
            >
              {visibleProviders.map((provider, idx) => (
                <motion.div
                  key={provider.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.32,
                    delay: idx * 0.045,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.015 }}
                  className="h-full"
                >
                  <UtilityGalleryTile
                    provider={provider}
                    amountLabel={formatCurrency(provider.defaultAmount ?? 85)}
                    onClick={() => openProviderCheckout(provider)}
                  />
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer: Gallery shift controls + More button to view all billers */}
        <div className="space-y-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous utility gallery page"
                className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next utility gallery page"
                className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-1 pl-1" role="tablist" aria-label="Utility gallery pages">
                {Array.from({ length: pageCount }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={idx === pageIndex}
                    aria-label={`Gallery set ${idx + 1}`}
                    onClick={() => {
                      setDirection(idx > pageIndex ? 1 : -1);
                      setPageIndex(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                      idx === pageIndex
                        ? 'w-4 bg-slate-900 dark:bg-white'
                        : 'w-1.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={openAllBillers}
              className="h-9 px-3.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <span>More · {UTILITY_PROVIDERS.length} billers</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Full Searchable Utility Directory & Direct Bank Checkout Modal */}
      <UtilityBillCheckoutModal
        isOpen={isModalOpen}
        initialCategory={modalCategory}
        initialProviderId={modalProviderId}
        initialView={modalView}
        accounts={accounts}
        onClose={() => setIsModalOpen(false)}
        onUpdateAccount={onUpdateAccount}
        onCreateBankTransaction={onCreateBankTransaction}
        addNotification={addNotification}
        onPaid={() => setPaidCount(loadUtilityReceipts().length)}
        userEmail={userEmail}
      />
    </>
  );
};
