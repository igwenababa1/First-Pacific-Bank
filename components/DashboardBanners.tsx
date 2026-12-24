import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronRightIcon,
  ChevronLeftIcon,
  SparklesIcon,
  ShieldCheckIcon,
  GlobeAmericasIcon,
  BriefcaseIcon,
} from './Icons';
import { X as XMarkIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { VerificationLevel, Task } from '../types';
import { EMAIL_HEADER_BANNERS, OFFICIAL_BANKING_MEDIA } from './bankingImageAssets';

interface DashboardBannersProps {
  verificationLevel?: VerificationLevel | string | number;
  tasks?: Task[];
  userName?: string;
  totalNetWorth?: number;
  customBanner?: string;
}

export const DEFAULT_BANNERS = [
  {
    id: 'sovereign-treasury-reserves',
    title: 'First Pacific Bank, N.A. · Rockefeller Center',
    subTitle: '45 Rockefeller Plaza, New York, NY 10111',
    badge: 'FDIC & Treasury Backed',
    description:
      'Flagship institutional depository headquarters at 45 Rockefeller Plaza. Private wealth services and same-day FedWire settlement — Tel: +1 (800) LAWRENCE.',
    cta: 'Fund Vault',
    link: '/deposits',
    tooltipText: 'Insured sovereign custody with same-day FedWire settlement.',
    icon: ShieldCheckIcon,
    hexColor: '#10b981',
    bgImage: EMAIL_HEADER_BANNERS.skyline,
  },
  {
    id: 'mobile-settlement-desk',
    title: 'Private Advisory & Clearing Desk',
    subTitle: 'Tel: +1 (800) LAWRENCE · New York',
    badge: '24/7 Wire & Mobile',
    description:
      'Execute cross-border wire disbursements, treasury transfers, and direct settlements seamlessly through First Pacific Bank private client advisory.',
    cta: 'Open Transfers',
    link: '/deposits',
    tooltipText: 'Hardware-backed biometric passkey verification required.',
    icon: SparklesIcon,
    hexColor: '#D4AF37',
    bgImage: EMAIL_HEADER_BANNERS.concierge,
  },
  {
    id: 'abundant-vault-capital',
    title: 'First Pacific Treasury Custody Vault',
    subTitle: '45 Rockefeller Plaza Reserve',
    badge: 'Zero-Slippage Liquidity',
    description:
      'Multi-tier institutional reserves dedicated to corporate treasury syndicates, sovereign escrow disbursements, and real-time wire clearing.',
    cta: 'View Accounts',
    link: '/summary',
    tooltipText: 'Real-time reserve auditing certified under OCC standards.',
    icon: GlobeAmericasIcon,
    hexColor: '#38bdf8',
    bgImage: EMAIL_HEADER_BANNERS.vault,
  },
  {
    id: 'promo-marble-atrium',
    title: 'First Pacific Private Vaults',
    subTitle: '45 Rockefeller Plaza · New York',
    badge: 'Sovereign Holding',
    description:
      'High-security multi-currency institutional custody compartments backed by First Pacific Bank, N.A. — Member FDIC.',
    cta: 'Browse Reserves',
    link: '/summary',
    tooltipText: 'Subject to KYC and Sovereign Approval.',
    icon: SparklesIcon,
    hexColor: '#D4AF37',
    bgImage: EMAIL_HEADER_BANNERS.marble,
  },
  {
    id: 'promo-monolith-headquarters',
    title: 'Instant Global Wire Settlement',
    subTitle: 'FedWire · SWIFT BIC: FPBUS33',
    badge: 'ISO-20022 Clearing',
    description:
      '24/7 real-time domestic and international settlement corridors across 140+ jurisdictions with full cryptographic receipt trails.',
    cta: 'Transfer Console',
    link: '/deposits',
    tooltipText: 'Direct clearing via First Pacific New York hub.',
    icon: GlobeAmericasIcon,
    hexColor: '#10b981',
    bgImage: EMAIL_HEADER_BANNERS.monolith,
  },
  {
    id: 'promo-brass-seal',
    title: 'Chartered Institutional Custody',
    subTitle: 'OCC Regulated Private Reserve',
    badge: 'Certified Reserve',
    description:
      'Hardware-secured segregated client accounts paired with dedicated private office oversight and automated balance reconciliation.',
    cta: 'Wealth Center',
    link: '/advisor',
    tooltipText: 'Tailored legal and fiduciary infrastructure.',
    icon: BriefcaseIcon,
    hexColor: '#D4AF37',
    bgImage: EMAIL_HEADER_BANNERS.brassPlaque,
  },
  {
    id: 'promo-flagship-dispatch',
    title: 'Corporate Liquidity & Card Programs',
    subTitle: 'Private Black & Institutional Cards',
    badge: 'Global Acceptance',
    description:
      'Issue virtual and obsidian physical cards linked directly to your First Pacific Bank custody ledgers with granular spend governance.',
    cta: 'Manage Cards',
    link: '/cards',
    tooltipText: 'Multi-currency instant issuance with hardware 2FA.',
    icon: SparklesIcon,
    hexColor: '#6366f1',
    bgImage: '/first_pacific_banner.png',
  },
  {
    id: 'promo-treasury-reserves',
    title: 'Federal Reserve Liquidity Access',
    subTitle: 'Sovereign Cash & Treasury Notes',
    badge: 'Tier-1 Solvency',
    description:
      'Real-time reserve visibility across USD, EUR, GBP, CHF, and multi-asset custody holdings directly from your unified dashboard.',
    cta: 'View Ledgers',
    link: '/summary',
    tooltipText: 'Audited reserve backing across institutional accounts.',
    icon: ShieldCheckIcon,
    hexColor: '#10b981',
    bgImage: OFFICIAL_BANKING_MEDIA.treasuryCashStacks.path,
  },
  {
    id: 'promo-mobile-settlement',
    title: 'Executive Mobile Clearing Terminal',
    subTitle: 'Direct Treasury Settlements',
    badge: 'Instant Dispatch',
    description:
      'Approve inbound credits, inspect live wire telemetry, and dispatch instant transfers from desktop or mobile terminals.',
    cta: 'Open Quick Pay',
    link: '/deposits',
    tooltipText: 'Protected by TLS 1.3 and salted scrypt verification.',
    icon: GlobeAmericasIcon,
    hexColor: '#38bdf8',
    bgImage: OFFICIAL_BANKING_MEDIA.mobileCashDesk.path,
  },
  {
    id: 'promo-cert-ledger',
    title: 'Certified Escrow & Compliance Ledger',
    subTitle: 'Audited Fiduciary Statements',
    badge: 'Verified Standing',
    description:
      'Download cryptographically verifiable statements, credit confirmations, and official KYC verification certificates on demand.',
    cta: 'Security & KYC',
    link: '/security',
    tooltipText: 'Real-time compliance and audit export.',
    icon: ShieldCheckIcon,
    hexColor: '#D4AF37',
    bgImage: '/cert_ledger_banner.png',
  },
];

export const DashboardBanners: React.FC<DashboardBannersProps> = ({
  verificationLevel,
  tasks,
  userName,
  totalNetWorth,
  customBanner,
}) => {
  const [dismissedBanners, setDismissedBanners] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('dismissedBanners');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = useMemo(() => {
    const cleanCustom = typeof customBanner === 'string' ? customBanner.trim() : '';
    const isUsableCustom =
      cleanCustom &&
      !cleanCustom.includes('placeholder') &&
      (cleanCustom.startsWith('http') ||
        cleanCustom.startsWith('/') ||
        cleanCustom.startsWith('data:image/'));

    if (!isUsableCustom) return DEFAULT_BANNERS;

    return [
      {
        id: 'custom-client-banner',
        title: userName ? `Private Reserve · ${userName.split(' ')[0]}` : 'Private Client Showcase',
        subTitle: 'First Pacific Bank, N.A. · 45 Rockefeller Plaza',
        badge: 'Private Client Banner',
        description:
          typeof totalNetWorth === 'number'
            ? `Institutional wealth workspace synced and insured under sovereign ledger protocols.`
            : 'Bespoke private wealth portal configured for your First Pacific Bank relationship.',
        cta: 'View Portfolio',
        link: '/summary',
        tooltipText: 'Custom institutional banner configured on your profile.',
        icon: ShieldCheckIcon,
        hexColor: '#10b981',
        bgImage: cleanCustom,
      },
      ...DEFAULT_BANNERS.filter((b) => b.bgImage !== cleanCustom),
    ];
  }, [customBanner, userName, totalNetWorth]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  const safeIdx = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeSlide = slides[safeIdx] || DEFAULT_BANNERS[0];

  const activeAlert = useMemo(() => {
    if (
      (verificationLevel === VerificationLevel.UNVERIFIED ||
        verificationLevel === 'Unverified') &&
      !dismissedBanners.includes('kyc-action')
    ) {
      return {
        id: 'kyc-action',
        badge: 'Compliance Review',
        title: 'Complete Identity Verification',
        description:
          'Verify your identity dossier to enable full wire settlement limits and international transfers.',
        cta: 'Verify Identity',
        link: '/security',
      };
    }

    const pendingTasks = tasks?.filter((t) => !t.completed);
    if (
      pendingTasks &&
      pendingTasks.length > 0 &&
      !dismissedBanners.includes('pending-tasks')
    ) {
      return {
        id: 'pending-tasks',
        badge: 'Account Tasks',
        title: `${pendingTasks.length} Pending Account Action${
          pendingTasks.length > 1 ? 's' : ''
        }`,
        description:
          'Review your open banking tasks to keep card dispatch and compliance items current.',
        cta: 'View Tasks',
        link: '/tasks',
      };
    }

    return null;
  }, [verificationLevel, tasks, dismissedBanners]);

  const handleDismiss = (id: string) => {
    const updated = [...dismissedBanners, id];
    setDismissedBanners(updated);
    try {
      localStorage.setItem('dismissedBanners', JSON.stringify(updated));
    } catch {}
  };

  return (
    <div className="space-y-4 mb-6">
      {activeAlert && (
        <section
          data-native-theme="true"
          aria-label="Account Notice"
          className="rounded-2xl bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
              {activeAlert.badge}
            </p>
            <h2 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white mt-0.5">
              {activeAlert.title}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {activeAlert.description}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={activeAlert.link}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 transition-colors"
            >
              <span>{activeAlert.cta}</span>
              <ChevronRightIcon className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => handleDismiss(activeAlert.id)}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Dismiss notice"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Restored Rotating Institutional Dashboard Showcase Banner */}
      <section
        data-native-theme="true"
        aria-label="First Pacific Bank Institutional Banner"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F19] shadow-sm min-h-[168px] sm:min-h-[188px]"
      >
        <img
          key={activeSlide.bgImage}
          src={activeSlide.bgImage}
          alt={activeSlide.title}
          referrerPolicy="no-referrer"
          loading="eager"
          onError={(e) => {
            const imgEl = e.currentTarget;
            if (!imgEl.dataset.fallbackApplied) {
              imgEl.dataset.fallbackApplied = '1';
              imgEl.src = EMAIL_HEADER_BANNERS.skyline;
            }
          }}
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/85 to-white/30 dark:from-slate-950/92 dark:via-slate-950/76 dark:to-slate-950/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-white/85 via-white/15 to-transparent dark:from-slate-950/85 dark:via-slate-950/15 dark:to-transparent"
        />

        <div className="relative z-10 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-5 min-h-[168px] sm:min-h-[188px]">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-wider text-emerald-700 dark:text-emerald-300">
              <span>{activeSlide.badge}</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
                ·
              </span>
              <span className="text-slate-800 dark:text-slate-200 font-semibold">
                {activeSlide.subTitle}
              </span>
            </div>

            <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white font-serif leading-snug">
              {activeSlide.title}
            </h2>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed line-clamp-2 max-w-xl font-medium">
              {activeSlide.description}
            </p>
          </div>

          <div className="flex flex-col sm:items-end justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)
                }
                aria-label="Previous institutional banner"
                className="p-2 rounded-lg bg-white/90 hover:bg-white text-slate-900 border border-slate-300 shadow-sm dark:bg-slate-900/80 dark:hover:bg-slate-800 dark:text-white dark:border-white/15 transition-colors cursor-pointer"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
                aria-label="Next institutional banner"
                className="p-2 rounded-lg bg-white/90 hover:bg-white text-slate-900 border border-slate-300 shadow-sm dark:bg-slate-900/80 dark:hover:bg-slate-800 dark:text-white dark:border-white/15 transition-colors cursor-pointer"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
              <Link
                to={activeSlide.link}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                <span>{activeSlide.cta}</span>
                <ChevronRightIcon className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="flex items-center gap-1.5" role="tablist" aria-label="Banner slides">
              {slides.slice(0, 8).map((slide, idx) => {
                const isSelected = idx === safeIdx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`View banner ${idx + 1}: ${slide.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      isSelected
                        ? 'w-6 bg-emerald-600 dark:bg-emerald-400'
                        : 'w-2 bg-slate-900/25 hover:bg-slate-900/50 dark:bg-white/35 dark:hover:bg-white/60'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};