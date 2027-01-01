import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  ChevronRightIcon,
  ChevronLeftIcon,
  SparklesIcon,
  ShieldCheckIcon,
  GlobeAmericasIcon,
  BriefcaseIcon,
} from './Icons';
import {
  X as XMarkIcon,
  RotateCcw as RotateCcwIcon,
} from 'lucide-react';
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

const SLIDE_INTERVAL_MS = 7000;

export const DEFAULT_BANNERS = [
  {
    id: 'sovereign-treasury-reserves',
    title: 'First Pacific Bank, N.A.',
    subTitle: '45 Rockefeller Plaza · New York, NY',
    badge: 'FDIC Insured',
    description:
      'Flagship depository headquarters offering private wealth custody and same-day FedWire settlement.',
    cta: 'Fund Vault',
    link: '/deposits',
    tooltipText: 'Insured custody with same-day FedWire settlement.',
    icon: ShieldCheckIcon,
    hexColor: '#10b981',
    bgImage: EMAIL_HEADER_BANNERS.skyline,
  },
  {
    id: 'mobile-settlement-desk',
    title: 'Private Advisory & Wire Desk',
    subTitle: '+1 (800) LAWRENCE · 24/7 Desk',
    badge: 'Wire & Mobile',
    description:
      'Send cross-border wires, treasury transfers, and direct settlements with private client support.',
    cta: 'Send Transfer',
    link: '/wire-transfer',
    tooltipText: 'Biometric passkey verification required.',
    icon: SparklesIcon,
    hexColor: '#D4AF37',
    bgImage: EMAIL_HEADER_BANNERS.concierge,
  },
  {
    id: 'abundant-vault-capital',
    title: 'Treasury Custody Vault',
    subTitle: 'Rockefeller Plaza Reserve',
    badge: 'High Liquidity',
    description:
      'Segregated multi-tier reserves built for corporate treasury, escrow, and real-time wire clearing.',
    cta: 'View Accounts',
    link: '/accounts',
    tooltipText: 'Real-time reserve auditing under OCC standards.',
    icon: GlobeAmericasIcon,
    hexColor: '#38bdf8',
    bgImage: EMAIL_HEADER_BANNERS.vault,
  },
  {
    id: 'promo-marble-atrium',
    title: 'Private Multi-Currency Vaults',
    subTitle: '45 Rockefeller Plaza · Member FDIC',
    badge: 'Private Holding',
    description:
      'Dedicated multi-currency custody accounts backed by First Pacific Bank institutional controls.',
    cta: 'View Reserves',
    link: '/accounts',
    tooltipText: 'Subject to KYC and compliance approval.',
    icon: SparklesIcon,
    hexColor: '#D4AF37',
    bgImage: EMAIL_HEADER_BANNERS.marble,
  },
  {
    id: 'promo-monolith-headquarters',
    title: 'Global Wire Settlement',
    subTitle: 'Fedwire · SWIFT BIC: FPACUS33XXX',
    badge: 'ISO-20022',
    description:
      'Real-time domestic and international clearing across 140+ jurisdictions with full receipts.',
    cta: 'Wire Console',
    link: '/wire-transfer',
    tooltipText: 'Direct clearing via First Pacific New York hub.',
    icon: GlobeAmericasIcon,
    hexColor: '#10b981',
    bgImage: EMAIL_HEADER_BANNERS.monolith,
  },
  {
    id: 'promo-brass-seal',
    title: 'Chartered Institutional Custody',
    subTitle: 'OCC Regulated Private Reserve',
    badge: 'Certified',
    description:
      'Hardware-secured client accounts paired with private advisory and automated reconciliation.',
    cta: 'Wealth Center',
    link: '/advisor',
    tooltipText: 'Tailored legal and fiduciary infrastructure.',
    icon: BriefcaseIcon,
    hexColor: '#D4AF37',
    bgImage: EMAIL_HEADER_BANNERS.brassPlaque,
  },
  {
    id: 'promo-flagship-dispatch',
    title: 'Corporate & Metal Card Programs',
    subTitle: 'Virtual & Physical Cards',
    badge: 'Global Cards',
    description:
      'Issue instant virtual or metal cards linked to your custody ledger with granular spend limits.',
    cta: 'Manage Cards',
    link: '/cards',
    tooltipText: 'Multi-currency issuance with 2FA controls.',
    icon: SparklesIcon,
    hexColor: '#6366f1',
    bgImage: '/first_pacific_banner.png',
  },
  {
    id: 'promo-treasury-reserves',
    title: 'Multi-Currency Reserve Access',
    subTitle: 'USD · EUR · GBP · CHF',
    badge: 'Tier-1 Backing',
    description:
      'Track cash reserves and multi-currency balances in real time across your unified ledger.',
    cta: 'View Ledgers',
    link: '/accounts',
    tooltipText: 'Audited reserve backing across accounts.',
    icon: ShieldCheckIcon,
    hexColor: '#10b981',
    bgImage: OFFICIAL_BANKING_MEDIA.treasuryCashStacks.path,
  },
  {
    id: 'promo-mobile-settlement',
    title: 'Executive Clearing Terminal',
    subTitle: 'Direct Treasury Settlements',
    badge: 'Instant Pay',
    description:
      'Approve inbound credits, track live wire status, and dispatch transfers on any device.',
    cta: 'Open Wires',
    link: '/wire-transfer',
    tooltipText: 'Protected by TLS 1.3 and passkey security.',
    icon: GlobeAmericasIcon,
    hexColor: '#38bdf8',
    bgImage: OFFICIAL_BANKING_MEDIA.mobileCashDesk.path,
  },
  {
    id: 'promo-cert-ledger',
    title: 'Escrow & Compliance Ledger',
    subTitle: 'Audited Statements & KYC',
    badge: 'Verified',
    description:
      'Download verifiable statements, wire confirmations, and KYC certificates on demand.',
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
  const [isHovered, setIsHovered] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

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
        subTitle: 'First Pacific Bank, N.A. · New York',
        badge: 'Private Client',
        description:
          typeof totalNetWorth === 'number'
            ? 'Institutional wealth workspace synced and insured under sovereign ledger protocols.'
            : 'Bespoke private wealth portal configured for your First Pacific relationship.',
        cta: 'View Accounts',
        link: '/accounts',
        tooltipText: 'Custom institutional banner configured on your profile.',
        icon: ShieldCheckIcon,
        hexColor: '#10b981',
        bgImage: cleanCustom,
      },
      ...DEFAULT_BANNERS.filter((b) => b.bgImage !== cleanCustom),
    ];
  }, [customBanner, userName, totalNetWorth]);

  const isPaused = isHovered;
  const safeIdx = slides.length > 0 ? ((activeIndex % slides.length) + slides.length) % slides.length : 0;
  const activeSlide = slides[safeIdx] || DEFAULT_BANNERS[0];

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (slides.length === 0) return;
      const wrapped = ((nextIdx % slides.length) + slides.length) % slides.length;
      setActiveIndex(wrapped);
    },
    [slides.length]
  );

  // Preload adjacent slide image for flicker-free transitions
  useEffect(() => {
    if (slides.length <= 1 || typeof Image === 'undefined') return;
    const nextSlide = slides[(safeIdx + 1) % slides.length];
    if (nextSlide?.bgImage) {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = nextSlide.bgImage;
    }
  }, [safeIdx, slides]);

  // Auto-rotate carousel
  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  const eligibleAlerts = useMemo(() => {
    const items: Array<{
      id: string;
      badge: string;
      title: string;
      description: string;
      cta: string;
      link: string;
      tone: 'amber' | 'blue';
    }> = [];

    if (
      verificationLevel === VerificationLevel.UNVERIFIED ||
      verificationLevel === 'Unverified'
    ) {
      items.push({
        id: 'kyc-action',
        badge: 'Compliance',
        title: 'Complete Identity Verification',
        description:
          'Verify your profile to unlock full wire settlement limits and international transfers.',
        cta: 'Verify',
        link: '/security',
        tone: 'amber',
      });
    }

    const pendingTasks = tasks?.filter((t) => !t.completed) || [];
    if (pendingTasks.length > 0) {
      items.push({
        id: 'pending-tasks',
        badge: 'Tasks',
        title: `${pendingTasks.length} Pending Account Action${pendingTasks.length > 1 ? 's' : ''}`,
        description:
          'Review open items to keep card dispatch and compliance standing current.',
        cta: 'Open Tasks',
        link: '/tasks',
        tone: 'blue',
      });
    }

    return items;
  }, [verificationLevel, tasks]);

  const visibleAlerts = useMemo(
    () => eligibleAlerts.filter((a) => !dismissedBanners.includes(a.id)),
    [eligibleAlerts, dismissedBanners]
  );
  const activeAlert = visibleAlerts[0] || null;
  const hasDismissedEligibleAlerts =
    eligibleAlerts.length > 0 && visibleAlerts.length < eligibleAlerts.length;

  const handleDismiss = (id: string) => {
    if (dismissedBanners.includes(id)) return;
    const updated = [...dismissedBanners, id];
    setDismissedBanners(updated);
    try {
      localStorage.setItem('dismissedBanners', JSON.stringify(updated));
    } catch {}
  };

  const handleRestoreAlerts = () => {
    const eligibleIds = new Set(eligibleAlerts.map((a) => a.id));
    const updated = dismissedBanners.filter((id) => !eligibleIds.has(id));
    setDismissedBanners(updated);
    try {
      localStorage.setItem('dismissedBanners', JSON.stringify(updated));
    } catch {}
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(safeIdx - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(safeIdx + 1);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) >= 40) {
      if (delta < 0) goToSlide(safeIdx + 1);
      else goToSlide(safeIdx - 1);
    }
  };

  return (
    <div className="space-y-3 mb-5">
      {/* Compact Account Notice Bar */}
      {activeAlert ? (
        <section
          data-native-theme="true"
          data-dashboard-banner="true"
          aria-label="Account Notice"
          className={`rounded-xl bg-white dark:bg-[#111827] border ${
            activeAlert.tone === 'amber'
              ? 'border-[#FCD34D] dark:border-[#92400E]/60 border-l-[3px] border-l-[#D97706]'
              : 'border-[#BFDBFE] dark:border-[#1E40AF]/60 border-l-[3px] border-l-[#012169] dark:border-l-[#3B82F6]'
          } px-3.5 py-2.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase tracking-[0.08em] leading-none ${
                  activeAlert.tone === 'amber'
                    ? 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] dark:bg-[#78350F]/35 dark:text-[#FCD34D] dark:border-[#92400E]/50'
                    : 'bg-[#EFF6FF] text-[#012169] border border-[#BFDBFE] dark:bg-[#1E3A8A]/40 dark:text-[#93C5FD] dark:border-[#1D4ED8]/50'
                }`}
              >
                {activeAlert.badge}
              </span>
              <h2 className="text-[12.5px] font-bold text-[#111827] dark:text-[#F9FAFB] leading-tight tracking-[-0.01em]">
                {activeAlert.title}
              </h2>
            </div>
            <p className="text-[11px] text-[#4B5563] dark:text-[#CBD5E1] mt-0.5 leading-snug">
              {activeAlert.description}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            <Link
              to={activeAlert.link}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#012169] hover:bg-[#00174A] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white transition-colors whitespace-nowrap"
            >
              <span>{activeAlert.cta}</span>
              <ChevronRightIcon className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => handleDismiss(activeAlert.id)}
              className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] dark:text-[#94A3B8] dark:hover:text-white dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
              aria-label="Dismiss notice"
              title="Dismiss notice"
            >
              <XMarkIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      ) : hasDismissedEligibleAlerts ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleRestoreAlerts}
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#4B5563] hover:text-[#012169] dark:text-[#94A3B8] dark:hover:text-[#93C5FD] transition-colors cursor-pointer"
          >
            <RotateCcwIcon className="w-3 h-3" />
            <span>Show account notices ({eligibleAlerts.length})</span>
          </button>
        </div>
      ) : null}

      {/* Pure Image-Only Rotating Institutional Banner */}
      <section
        data-native-theme="true"
        data-dashboard-banner="true"
        role="region"
        aria-roledescription="carousel"
        aria-label="First Pacific Bank Institutional Banner"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#F3F4F6] dark:bg-[#0B1120] shadow-sm h-[180px] sm:h-[220px] md:h-[250px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#012169] dark:focus-visible:ring-[#3B82F6]"
      >
        <Link
          to={activeSlide.link}
          aria-label={activeSlide.title}
          className="block relative w-full h-full cursor-pointer"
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
            className="w-full h-full object-cover object-center transition-opacity duration-500 select-none"
          />
        </Link>

        {/* Subtle hover-only arrow controls (hidden at rest for pure image display) */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                goToSlide(safeIdx - 1);
              }}
              aria-label="Previous banner"
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 inline-flex items-center justify-center rounded-full bg-black/45 hover:bg-black/65 text-white transition-opacity cursor-pointer"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                goToSlide(safeIdx + 1);
              }}
              aria-label="Next banner"
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 inline-flex items-center justify-center rounded-full bg-black/45 hover:bg-black/65 text-white transition-opacity cursor-pointer"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </>
        )}
      </section>
    </div>
  );
};