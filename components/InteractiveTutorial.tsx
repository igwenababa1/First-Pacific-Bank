import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  X,
  Sun,
  Moon,
  Check,
  Eye,
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  Lock,
  CreditCard,
  FileText,
  QrCode,
  ShieldCheck,
  Landmark,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useTheme } from '../contexts/ThemeContext';

type StepVisualId = 'overview' | 'accounts' | 'transfer' | 'vault' | 'cards';

interface ClickCue {
  label: string;
  actionHint: string;
  icon: 'eye' | 'send' | 'deposit' | 'withdraw' | 'qr' | 'bank' | 'lock' | 'shield' | 'card' | 'statement';
}

interface TourStep {
  id: StepVisualId;
  targetId: string;
  route: string;
  stepLabel: string;
  title: string;
  subtitle: string;
  description: string;
  clickSpotLabel: string;
  clickTargetOffset?: { xPct: number; yPct: number };
  clickCues: ClickCue[];
  primaryLinkLabel?: string;
  primaryLinkRoute?: string;
}

const TOUR_STORAGE_KEY = 'fpb_seen_onboarding_tour';

const TOUR_STEPS: TourStep[] = [
  {
    id: 'overview',
    targetId: 'dashboard-networth-card',
    route: '/dashboard',
    stepLabel: '01 · Account Summary',
    title: 'Balances, Privacy & Quick Actions',
    subtitle: 'FDIC-Insured Consolidated Portfolio',
    description:
      'Review your total available liquidity across Checking, Savings, and Treasury reserves. Use the action bar to send a transfer, deposit funds, or toggle balance privacy in public.',
    clickSpotLabel: 'Click Send, Deposit, or the Eye icon to mask balances',
    clickTargetOffset: { xPct: 72, yPct: 78 },
    clickCues: [
      { label: 'Hide / Show Balance', actionHint: 'Eye toggle in card header', icon: 'eye' },
      { label: 'Send or Deposit', actionHint: 'Primary action row below balance', icon: 'send' },
      { label: 'Quick QR Pay', actionHint: 'Scan & pay in header or card bar', icon: 'qr' },
    ],
  },
  {
    id: 'accounts',
    targetId: 'dashboard-accounts-widget',
    route: '/dashboard',
    stepLabel: '02 · Checking & Savings',
    title: 'Routing Details, Deposits & Withdrawals',
    subtitle: 'US Domestic & Multi-Account Ledgers',
    description:
      'Open any account card to inspect your ABA routing number, account number, and wire instructions, or select Deposit and Withdraw for direct ACH funding.',
    clickSpotLabel: 'Click Deposit, Withdraw, or an account row',
    clickTargetOffset: { xPct: 32, yPct: 30 },
    clickCues: [
      { label: 'Deposit Funds', actionHint: 'Top-left tile inside Ledgability Accounts', icon: 'deposit' },
      { label: 'Withdraw Funds', actionHint: 'Top-right tile inside Ledgability Accounts', icon: 'withdraw' },
      { label: 'Copy Account #', actionHint: 'Tap account number badge on any row', icon: 'bank' },
    ],
    primaryLinkLabel: 'View All Accounts',
    primaryLinkRoute: '/accounts',
  },
  {
    id: 'transfer',
    targetId: 'quick-transfer-container',
    route: '/dashboard',
    stepLabel: '03 · Instant Payments',
    title: 'Send via FedNow® & ACH Rails',
    subtitle: 'Three-Click Beneficiary Settlement',
    description:
      'Select a verified recipient, enter a USD dollar amount or quick preset, and dispatch funds immediately. Compliance screening and ledger settlement run automatically.',
    clickSpotLabel: 'Click a recipient avatar, enter amount, then Send',
    clickTargetOffset: { xPct: 50, yPct: 86 },
    clickCues: [
      { label: '1. Select Beneficiary', actionHint: 'Row of verified contact avatars', icon: 'bank' },
      { label: '2. Enter USD Amount', actionHint: 'Amount field or $100 / $500 presets', icon: 'deposit' },
      { label: '3. Dispatch Transfer', actionHint: 'Primary Send button at bottom', icon: 'send' },
    ],
  },
  {
    id: 'vault',
    targetId: 'digital-vault-widget',
    route: '/dashboard',
    stepLabel: '04 · Digital Vault',
    title: 'Ring-Fenced Reserves & Cold Custody',
    subtitle: '2-of-3 Quorum Vault Protection',
    description:
      'Switch between Reserves and Custody views, seal outbound vault withdrawals behind hardware quorum approval, or enable automated inbound reserve sweeps.',
    clickSpotLabel: 'Click Reserves / Custody tabs or Seal Vault',
    clickTargetOffset: { xPct: 76, yPct: 16 },
    clickCues: [
      { label: 'Switch View', actionHint: 'Reserves | Custody segmented control', icon: 'shield' },
      { label: 'Seal / Unlock Vault', actionHint: 'Lock button next to reserve balance', icon: 'lock' },
    ],
  },
  {
    id: 'cards',
    targetId: 'dashboard-cards-widget',
    route: '/dashboard',
    stepLabel: '05 · Cards & Statements',
    title: 'Card Controls & Certified PDF Statements',
    subtitle: 'Real-Time Freeze, PIN & Official Audit Exports',
    description:
      'Lock or reveal your debit card details directly from My Cards, and open Activity History anytime to download certified PDF statements with official bank seals.',
    clickSpotLabel: 'Click Freeze, Reveal Details, or open Statements',
    clickTargetOffset: { xPct: 52, yPct: 84 },
    clickCues: [
      { label: 'Lock / Reveal Card', actionHint: 'Controls directly beneath card preview', icon: 'card' },
      { label: 'Export PDF Statement', actionHint: 'Available inside Activity & Statements', icon: 'statement' },
    ],
    primaryLinkLabel: 'Open Statements',
    primaryLinkRoute: '/history',
  },
];

/**
 * Custom hand-drawn minimalist line-art click cursor icon.
 */
const DrawnClickCursor: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M6.5 3.5L18.5 11.2L12.7 13.1L15.8 18.8L13.5 20L10.4 14.3L6.5 18.2V3.5Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
    />
    <path
      d="M3.5 3.5L5 5M2.5 8H4.5M8 2.5V4.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Custom hand-drawn minimalist banking launcher mark.
 */
const WalkthroughGuideMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <rect x="3" y="4" width="18" height="16" rx="3.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M7 9H12.5M7 13H10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path
      d="M14.2 11.2L19.5 14.6L16.8 15.5L18.1 18.2L16.8 18.8L15.5 16.1L14.2 17.7V11.2Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Custom hand-drawn architectural SVG diagrams showing new users exact click targets per step.
 */
const DrawnStepDiagram: React.FC<{ stepId: StepVisualId }> = ({ stepId }) => {
  switch (stepId) {
    case 'overview':
      return (
        <svg viewBox="0 0 280 96" fill="none" aria-hidden="true" className="w-full h-24">
          <rect
            x="8"
            y="8"
            width="264"
            height="80"
            rx="12"
            className="stroke-slate-300 dark:stroke-slate-700 fill-slate-50/70 dark:fill-slate-900/60"
            strokeWidth="1.25"
          />
          {/* Account balance bar + Eye privacy toggle */}
          <rect x="22" y="20" width="76" height="8" rx="4" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="22" y="34" width="112" height="14" rx="4" className="fill-slate-900 dark:fill-slate-100" fillOpacity="0.85" />
          <circle cx="152" cy="41" r="10" className="stroke-emerald-600 dark:stroke-emerald-400 fill-emerald-500/10" strokeWidth="1.4" />
          <path d="M146.5 41C148 38.4 150 37.3 152 37.3C154 37.3 156 38.4 157.5 41C156 43.6 154 44.7 152 44.7C150 44.7 148 43.6 146.5 41Z" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="1.3" />
          <circle cx="152" cy="41" r="1.6" className="fill-emerald-600 dark:fill-emerald-400" />

          {/* Action buttons strip */}
          <rect x="22" y="58" width="68" height="20" rx="6" className="fill-emerald-600 dark:fill-emerald-500" />
          <path d="M36 68H44M44 68L41 65M44 68L41 71" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="50" y="66" width="28" height="4" rx="2" fill="white" fillOpacity="0.9" />

          <rect x="98" y="58" width="68" height="20" rx="6" className="stroke-slate-300 dark:stroke-slate-700 fill-white dark:fill-slate-800" strokeWidth="1.2" />
          <rect x="112" y="66" width="38" height="4" rx="2" className="fill-slate-500 dark:fill-slate-400" />

          <rect x="174" y="58" width="84" height="20" rx="6" className="stroke-slate-300 dark:stroke-slate-700 fill-white dark:fill-slate-800" strokeWidth="1.2" />
          <rect x="188" y="66" width="54" height="4" rx="2" className="fill-slate-500 dark:fill-slate-400" />

          {/* Hand-drawn pointer arrow clicking Send */}
          <circle cx="78" cy="64" r="9" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
          <path
            d="M78 65L91 73L85.5 75L88.5 81L86 82.2L83 76.2L78 80V65Z"
            className="fill-slate-900 dark:fill-white stroke-white dark:stroke-slate-950"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'accounts':
      return (
        <svg viewBox="0 0 280 96" fill="none" aria-hidden="true" className="w-full h-24">
          <rect
            x="8"
            y="8"
            width="264"
            height="80"
            rx="12"
            className="stroke-slate-300 dark:stroke-slate-700 fill-slate-50/70 dark:fill-slate-900/60"
            strokeWidth="1.25"
          />
          {/* Deposit & Withdraw action tiles */}
          <rect x="22" y="18" width="112" height="32" rx="8" className="stroke-emerald-600 dark:stroke-emerald-400 fill-emerald-500/10" strokeWidth="1.35" />
          <path d="M40 31V39M40 39L36.5 35.5M40 39L43.5 35.5" className="stroke-emerald-700 dark:stroke-emerald-300" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="52" y="32" width="58" height="5" rx="2.5" className="fill-emerald-700 dark:fill-emerald-300" />

          <rect x="146" y="18" width="112" height="32" rx="8" className="stroke-slate-300 dark:stroke-slate-700 fill-white dark:fill-slate-800" strokeWidth="1.25" />
          <path d="M164 39V31M164 31L160.5 34.5M164 31L167.5 34.5" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="176" y="32" width="58" height="5" rx="2.5" className="fill-slate-500 dark:fill-slate-400" />

          {/* Account row with copyable routing/account badge */}
          <rect x="22" y="57" width="236" height="22" rx="7" className="stroke-slate-300 dark:stroke-slate-700 fill-white dark:fill-slate-800" strokeWidth="1.2" />
          <rect x="32" y="65" width="70" height="6" rx="3" className="fill-slate-700 dark:fill-slate-200" />
          <rect x="112" y="64" width="54" height="8" rx="4" className="fill-slate-200 dark:fill-slate-700" />
          <rect x="206" y="65" width="42" height="6" rx="3" className="fill-emerald-600 dark:fill-emerald-400" />

          {/* Click pointer */}
          <path
            d="M116 39L129 47L123.5 49L126.5 55L124 56.2L121 50.2L116 54V39Z"
            className="fill-slate-900 dark:fill-white stroke-white dark:stroke-slate-950"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'transfer':
      return (
        <svg viewBox="0 0 280 96" fill="none" aria-hidden="true" className="w-full h-24">
          <rect
            x="8"
            y="8"
            width="264"
            height="80"
            rx="12"
            className="stroke-slate-300 dark:stroke-slate-700 fill-slate-50/70 dark:fill-slate-900/60"
            strokeWidth="1.25"
          />
          {/* Step 1: Beneficiary */}
          <circle cx="48" cy="40" r="14" className="stroke-emerald-600 dark:stroke-emerald-400 fill-emerald-500/10" strokeWidth="1.5" />
          <circle cx="48" cy="36" r="4" className="stroke-emerald-700 dark:stroke-emerald-300" strokeWidth="1.4" />
          <path d="M41 47C42.5 44 45 43 48 43C51 43 53.5 44 55 47" className="stroke-emerald-700 dark:stroke-emerald-300" strokeWidth="1.4" strokeLinecap="round" />
          <text x="48" y="69" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9px] font-semibold">1. Pick</text>

          <path d="M70 40H96" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="1.4" strokeDasharray="3 3" />

          {/* Step 2: USD Amount */}
          <rect x="102" y="25" width="74" height="30" rx="8" className="stroke-slate-300 dark:stroke-slate-700 fill-white dark:fill-slate-800" strokeWidth="1.4" />
          <text x="139" y="44" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[12px] font-bold font-mono">$250.00</text>
          <text x="139" y="69" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9px] font-semibold">2. Amount</text>

          <path d="M182 40H206" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="1.4" strokeDasharray="3 3" />

          {/* Step 3: Send Button */}
          <rect x="210" y="25" width="48" height="30" rx="8" className="fill-emerald-600 dark:fill-emerald-500" />
          <path d="M225 40H242M242 40L237 35M242 40L237 45" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <text x="234" y="69" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[9px] font-semibold">3. Send</text>

          {/* Click pointer on Send */}
          <path
            d="M242 44L254 52L249 54L252 60L249.5 61L246.5 55L242 58.5V44Z"
            className="fill-slate-900 dark:fill-white stroke-white dark:stroke-slate-950"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'vault':
      return (
        <svg viewBox="0 0 280 96" fill="none" aria-hidden="true" className="w-full h-24">
          <rect
            x="8"
            y="8"
            width="264"
            height="80"
            rx="12"
            className="stroke-slate-300 dark:stroke-slate-700 fill-slate-50/70 dark:fill-slate-900/60"
            strokeWidth="1.25"
          />
          {/* Vault aperture emblem */}
          <circle cx="54" cy="48" r="22" className="stroke-emerald-600 dark:stroke-emerald-400 fill-emerald-500/10" strokeWidth="1.5" />
          <circle cx="54" cy="48" r="10" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="1.4" />
          <path d="M54 26V38M54 58V70M32 48H44M64 48H76" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="54" cy="48" r="3" className="fill-emerald-600 dark:fill-emerald-400" />

          {/* Segmented switch */}
          <rect x="96" y="22" width="156" height="22" rx="7" className="stroke-slate-300 dark:stroke-slate-700 fill-white dark:fill-slate-800" strokeWidth="1.2" />
          <rect x="100" y="25" width="74" height="16" rx="5" className="fill-slate-900 dark:fill-slate-100" />
          <text x="137" y="36" textAnchor="middle" className="fill-white dark:fill-slate-950 text-[9px] font-semibold">Reserves</text>
          <text x="212" y="36" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-semibold">Custody</text>

          {/* Seal Vault & Auto-Sweep toggles */}
          <rect x="96" y="52" width="76" height="22" rx="7" className="stroke-emerald-600 dark:stroke-emerald-400 fill-emerald-500/10" strokeWidth="1.3" />
          <rect x="106" y="61" width="10" height="7" rx="1.5" className="stroke-emerald-700 dark:stroke-emerald-300" strokeWidth="1.3" />
          <path d="M108.5 61V59C108.5 57.6 109.6 56.5 111 56.5C112.4 56.5 113.5 57.6 113.5 59V61" className="stroke-emerald-700 dark:stroke-emerald-300" strokeWidth="1.3" />
          <text x="145" y="66" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300 text-[9px] font-semibold">Sealed</text>

          <rect x="178" y="52" width="74" height="22" rx="7" className="stroke-slate-300 dark:stroke-slate-700 fill-white dark:fill-slate-800" strokeWidth="1.2" />
          <text x="215" y="66" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[9px] font-semibold">Auto-Sweep</text>

          {/* Click pointer on Custody / Seal */}
          <path
            d="M158 58L170 66L165 68L168 74L165.5 75L162.5 69L158 72.5V58Z"
            className="fill-slate-900 dark:fill-white stroke-white dark:stroke-slate-950"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'cards':
      return (
        <svg viewBox="0 0 280 96" fill="none" aria-hidden="true" className="w-full h-24">
          <rect
            x="8"
            y="8"
            width="264"
            height="80"
            rx="12"
            className="stroke-slate-300 dark:stroke-slate-700 fill-slate-50/70 dark:fill-slate-900/60"
            strokeWidth="1.25"
          />
          {/* Minimalist US Bank Card */}
          <rect x="22" y="20" width="94" height="56" rx="8" className="fill-slate-900 dark:fill-slate-800 stroke-slate-700 dark:stroke-slate-600" strokeWidth="1.2" />
          <rect x="32" y="34" width="14" height="10" rx="2" className="fill-amber-400/90" />
          <rect x="32" y="54" width="46" height="4" rx="2" fill="white" fillOpacity="0.8" />
          <circle cx="96" cy="60" r="5" fill="#EB001B" fillOpacity="0.9" />
          <circle cx="102" cy="60" r="5" fill="#F79E1B" fillOpacity="0.85" />

          {/* Statement PDF Document */}
          <rect x="134" y="20" width="122" height="56" rx="8" className="stroke-slate-300 dark:stroke-slate-700 fill-white dark:fill-slate-800" strokeWidth="1.2" />
          <rect x="146" y="30" width="54" height="5" rx="2.5" className="fill-slate-800 dark:fill-slate-200" />
          <rect x="146" y="41" width="96" height="4" rx="2" className="fill-slate-300 dark:fill-slate-600" />
          <rect x="146" y="49" width="76" height="4" rx="2" className="fill-slate-300 dark:fill-slate-600" />
          <rect x="146" y="60" width="64" height="10" rx="4" className="fill-emerald-600 dark:fill-emerald-500" />
          <text x="178" y="67.5" textAnchor="middle" className="fill-white text-[7.5px] font-bold">Export PDF</text>

          <path
            d="M196 58L208 66L203 68L206 74L203.5 75L200.5 69L196 72.5V58Z"
            className="fill-slate-900 dark:fill-white stroke-white dark:stroke-slate-950"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

const renderCueIcon = (icon: ClickCue['icon']) => {
  const cls = 'w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-400';
  switch (icon) {
    case 'eye':
      return <Eye className={cls} />;
    case 'send':
      return <Send className={cls} />;
    case 'deposit':
      return <ArrowDownLeft className={cls} />;
    case 'withdraw':
      return <ArrowUpRight className={cls} />;
    case 'qr':
      return <QrCode className={cls} />;
    case 'bank':
      return <Landmark className={cls} />;
    case 'lock':
      return <Lock className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'card':
      return <CreditCard className={cls} />;
    case 'statement':
      return <FileText className={cls} />;
  }
};

export const InteractiveTutorial: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  const { isDark, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    try {
      const seen = localStorage.getItem(TOUR_STORAGE_KEY);
      if (!seen) {
        const timer = setTimeout(() => {
          setIsOpen(true);
        }, 1200);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const activeStep = TOUR_STEPS[currentStep];

  const updateTargetGeometry = useCallback(() => {
    if (!isOpen || !activeStep) {
      setTargetRect(null);
      return;
    }
    const el = document.getElementById(activeStep.targetId);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setTargetRect(rect);
    } else {
      setTargetRect(null);
    }
  }, [isOpen, activeStep]);

  const focusStepTarget = useCallback(
    (step: TourStep, shouldNavigate: boolean = true) => {
      if (
        shouldNavigate &&
        step.route &&
        location.pathname !== step.route &&
        !(step.route === '/dashboard' && location.pathname === '/')
      ) {
        navigate(step.route);
      }
      setTimeout(() => {
        const el = document.getElementById(step.targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(updateTargetGeometry, 280);
        } else {
          setTargetRect(null);
        }
      }, 120);
    },
    [location.pathname, navigate, updateTargetGeometry]
  );

  useEffect(() => {
    if (!isOpen) return;
    const step = TOUR_STEPS[currentStep];
    if (step) {
      focusStepTarget(step, true);
    }
    // Only run on tour open or explicit step change so manual navigation isn't hijacked
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentStep]);

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('resize', updateTargetGeometry);
    window.addEventListener('scroll', updateTargetGeometry, true);
    const interval = setInterval(updateTargetGeometry, 350);
    return () => {
      window.removeEventListener('resize', updateTargetGeometry);
      window.removeEventListener('scroll', updateTargetGeometry, true);
      clearInterval(interval);
    };
  }, [isOpen, updateTargetGeometry]);

  const handleComplete = useCallback(() => {
    setIsOpen(false);
    setTargetRect(null);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleNext = useCallback(() => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleComplete();
    }
  }, [currentStep, handleComplete]);

  const handleBack = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleComplete();
      else if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handleBack();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleComplete, handleNext, handleBack]);

  const handleStartTour = () => {
    setCurrentStep(0);
    setIsOpen(true);
  };

  const handleToggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  const handleJumpToRoute = (route: string) => {
    handleComplete();
    navigate(route);
  };

  // Spotlight cutout geometry (keeps highlighted widget crisp and clickable)
  const spotlightPad = 8;
  const hasVisibleSpotlight =
    Boolean(targetRect) &&
    targetRect!.bottom > 0 &&
    targetRect!.top < window.innerHeight &&
    targetRect!.right > 0 &&
    targetRect!.left < window.innerWidth;

  const spotTop = targetRect ? Math.max(0, targetRect.top - spotlightPad) : 0;
  const spotLeft = targetRect ? Math.max(0, targetRect.left - spotlightPad) : 0;
  const spotRight = targetRect ? Math.min(window.innerWidth, targetRect.right + spotlightPad) : 0;
  const spotBottom = targetRect ? Math.min(window.innerHeight, targetRect.bottom + spotlightPad) : 0;
  const spotWidth = Math.max(0, spotRight - spotLeft);
  const spotHeight = Math.max(0, spotBottom - spotTop);

  // Position walkthrough card away from highlighted region on large viewports when possible
  const placeTopHalf =
    hasVisibleSpotlight &&
    typeof window !== 'undefined' &&
    window.innerWidth >= 1024 &&
    targetRect!.top > window.innerHeight * 0.48;

  const clickOffset = activeStep.clickTargetOffset || { xPct: 50, yPct: 50 };
  const clickBubbleX = spotLeft + (spotWidth * clickOffset.xPct) / 100;
  const clickBubbleY = spotTop + (spotHeight * clickOffset.yPct) / 100;

  return (
    <>
      {/* Subtle Light/Dark Adaptive Walkthrough Launcher */}
      {!isOpen && (
        <div data-native-theme="true" className="fixed bottom-5 right-5 z-40">
          <button
            type="button"
            onClick={handleStartTour}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/95 dark:bg-[#0F172A]/95 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 shadow-md hover:border-emerald-600/50 dark:hover:border-emerald-400/50 hover:text-emerald-700 dark:hover:text-emerald-300 text-xs font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 whitespace-nowrap shrink-0 backdrop-blur-sm"
            title="Open Guided Banking Walkthrough"
          >
            <WalkthroughGuideMark className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>Banking Guide</span>
          </button>
        </div>
      )}

      <AnimatePresence>
        {isOpen && (
          <div
            data-native-theme="true"
            role="dialog"
            aria-modal="true"
            aria-labelledby="walkthrough-step-title"
            className="fixed inset-0 z-[100] pointer-events-none"
          >
            {/* Spotlight Scrim Panels (keeps real target widget crisp & interactive) */}
            {hasVisibleSpotlight ? (
              <>
                <div
                  onClick={handleComplete}
                  className="fixed left-0 right-0 top-0 bg-slate-950/35 dark:bg-black/65 pointer-events-auto transition-opacity duration-200"
                  style={{ height: `${spotTop}px` }}
                />
                <div
                  onClick={handleComplete}
                  className="fixed left-0 right-0 bottom-0 bg-slate-950/35 dark:bg-black/65 pointer-events-auto transition-opacity duration-200"
                  style={{ top: `${spotBottom}px` }}
                />
                <div
                  onClick={handleComplete}
                  className="fixed left-0 bg-slate-950/35 dark:bg-black/65 pointer-events-auto transition-opacity duration-200"
                  style={{ top: `${spotTop}px`, height: `${spotHeight}px`, width: `${spotLeft}px` }}
                />
                <div
                  onClick={handleComplete}
                  className="fixed right-0 bg-slate-950/35 dark:bg-black/65 pointer-events-auto transition-opacity duration-200"
                  style={{ top: `${spotTop}px`, height: `${spotHeight}px`, left: `${spotRight}px` }}
                />

                {/* Clean Focus Ring around Active Banking Widget */}
                <div
                  aria-hidden="true"
                  className="fixed rounded-3xl border-2 border-emerald-600 dark:border-emerald-400 shadow-[0_0_0_1px_rgba(255,255,255,0.45)] dark:shadow-[0_0_0_1px_rgba(15,23,42,0.75)] pointer-events-none transition-all duration-300"
                  style={{
                    top: `${spotTop}px`,
                    left: `${spotLeft}px`,
                    width: `${spotWidth}px`,
                    height: `${spotHeight}px`,
                  }}
                />

                {/* Floating Drawn Click-Target Indicator on the Real Widget */}
                <motion.div
                  key={`cue-${activeStep.id}`}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.18 }}
                  className="fixed z-[101] hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F172A] text-slate-900 dark:text-slate-100 border border-emerald-600/60 dark:border-emerald-400/60 shadow-lg text-xs font-medium pointer-events-none whitespace-nowrap"
                  style={{
                    top: `${Math.max(16, Math.min(window.innerHeight - 56, clickBubbleY - 18))}px`,
                    left: `${Math.max(16, Math.min(window.innerWidth - 290, clickBubbleX - 24))}px`,
                  }}
                >
                  <DrawnClickCursor className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>{activeStep.clickSpotLabel}</span>
                </motion.div>
              </>
            ) : (
              <div
                onClick={handleComplete}
                className="fixed inset-0 bg-slate-950/35 dark:bg-black/65 backdrop-blur-[2px] pointer-events-auto"
              />
            )}

            {/* Minimalist US Institutional Walkthrough Card */}
            <div
              className={`fixed inset-x-0 z-[102] flex justify-center sm:justify-end px-4 sm:px-6 pointer-events-none ${
                placeTopHalf ? 'top-6' : 'bottom-5'
              }`}
            >
              <motion.div
                key={`walkthrough-card-${activeStep.id}`}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto w-full max-w-[440px] rounded-2xl bg-white dark:bg-[#0B111E] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
              >
                {/* Top Header Bar */}
                <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2 min-w-0">
                    <WalkthroughGuideMark className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate tabular-nums">
                      First Pacific Guided Tour · {activeStep.stepLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleToggleTheme}
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    >
                      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={handleComplete}
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      aria-label="Close walkthrough"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Interactive Step Selector Rail */}
                <div className="flex items-center gap-1.5 px-5 pt-3">
                  {TOUR_STEPS.map((step, idx) => {
                    const isActive = idx === currentStep;
                    const isCompleted = idx < currentStep;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => setCurrentStep(idx)}
                        className={`h-1.5 flex-1 rounded-full transition-all duration-200 cursor-pointer ${
                          isActive
                            ? 'bg-emerald-700 dark:bg-emerald-400'
                            : isCompleted
                            ? 'bg-emerald-600/40 dark:bg-emerald-500/45'
                            : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
                        }`}
                        aria-label={`Go to step ${idx + 1}: ${step.title}`}
                        title={step.title}
                      />
                    );
                  })}
                </div>

                {/* Body Content */}
                <div className="px-5 py-4 space-y-4">
                  {/* Drawn Minimalist Step Diagram */}
                  <DrawnStepDiagram stepId={activeStep.id} />

                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {activeStep.subtitle}
                    </p>
                    <h3
                      id="walkthrough-step-title"
                      className="text-lg font-bold tracking-tight text-slate-950 dark:text-white font-serif"
                    >
                      {activeStep.title}
                    </h3>
                    <p className="text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                      {activeStep.description}
                    </p>
                  </div>

                  {/* Where to Click Visual Guide List */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <DrawnClickCursor className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      <span>Where to click</span>
                    </div>

                    <div className="space-y-1.5">
                      {activeStep.clickCues.map((cue) => (
                        <div
                          key={cue.label}
                          className="flex items-center justify-between gap-3 py-1 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/70 flex items-center justify-center shrink-0">
                              {renderCueIcon(cue.icon)}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {cue.label}
                            </span>
                          </div>
                          <span className="text-slate-500 dark:text-slate-400 text-right truncate">
                            {cue.actionHint}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-slate-50/80 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    Step {currentStep + 1} of {TOUR_STEPS.length}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    {activeStep.primaryLinkLabel && activeStep.primaryLinkRoute && (
                      <button
                        type="button"
                        onClick={() => handleJumpToRoute(activeStep.primaryLinkRoute!)}
                        className="px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {activeStep.primaryLinkLabel}
                      </button>
                    )}

                    {currentStep > 0 && (
                      <button
                        type="button"
                        onClick={handleBack}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {currentStep === TOUR_STEPS.length - 1 ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Finish Tour</span>
                        </>
                      ) : (
                        <>
                          <span>Next</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
