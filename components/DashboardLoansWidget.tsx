import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Briefcase,
  Calculator,
  Car,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  HeartPulse,
  Home,
  Layers,
  Plane,
  ShieldAlert,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import {
  Account,
  LoanApplication,
  LoanApplicationStatus,
  LoanProduct,
  NotificationType,
} from '../types';

export interface DashboardLoansWidgetProps {
  accounts: Account[];
  totalNetWorth: number;
  loanApplications?: LoanApplication[];
  onApplyLoan?: (
    application: Omit<LoanApplication, 'id' | 'submittedDate' | 'status'> & {
      status?: LoanApplicationStatus;
    }
  ) => void;
  addNotification?: (
    type: NotificationType,
    title: string,
    message: string
  ) => void;
}

interface LoanShowcaseItem {
  id: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  category: string;
  dailyHelpNote: string;
  aprLabel: string;
  defaultAmount: number;
  defaultTerm: number;
  defaultApr: number;
  product: LoanProduct;
}

const LOAN_ITEMS: LoanShowcaseItem[] = [
  {
    id: 'personal',
    shortLabel: 'Personal',
    icon: Wallet,
    accent: '#0F766E',
    category: 'Everyday cash flow',
    dailyHelpNote:
      'Covers planned household expenses or unexpected bills with one predictable fixed monthly payment instead of revolving card interest.',
    aprLabel: '6.99% – 15.49% APR',
    defaultAmount: 15000,
    defaultTerm: 36,
    defaultApr: 9.99,
    product: {
      id: 'fpb_personal_fixed',
      name: 'Personal Fixed-Rate Loan',
      description: 'Unsecured fixed-rate financing for everyday expenses and planned purchases.',
      benefits: ['No collateral required', 'Fixed monthly payment', 'No prepayment penalty'],
      interestRate: { min: 6.99, max: 15.49 },
      maxAmount: 100000,
      collateralRequired: false,
    },
  },
  {
    id: 'home',
    shortLabel: 'Home',
    icon: Home,
    accent: '#1D4ED8',
    category: 'Property & repairs',
    dailyHelpNote:
      'Spreads major roof, plumbing, kitchen, or remodeling costs over time so your daily savings and emergency reserve stay intact.',
    aprLabel: '6.25% – 9.85% APR',
    defaultAmount: 45000,
    defaultTerm: 84,
    defaultApr: 7.25,
    product: {
      id: 'fpb_home_equity',
      name: 'Home Improvement & Equity Loan',
      description: 'Longer-term financing for renovations, repairs, and home value upgrades.',
      benefits: ['Lower secured rates', 'Extended repayment terms', 'Fixed payment schedule'],
      interestRate: { min: 6.25, max: 9.85 },
      maxAmount: 250000,
      collateralRequired: true,
    },
  },
  {
    id: 'auto',
    shortLabel: 'Auto',
    icon: Car,
    accent: '#334155',
    category: 'Commute & mobility',
    dailyHelpNote:
      'Helps finance a dependable daily vehicle or EV with clear dealer-free terms, keeping work commutes and family errands moving.',
    aprLabel: '5.89% – 11.49% APR',
    defaultAmount: 28000,
    defaultTerm: 60,
    defaultApr: 6.89,
    product: {
      id: 'fpb_auto_fixed',
      name: 'Auto & EV Financing',
      description: 'Direct fixed-rate financing for new, certified used, and electric vehicles.',
      benefits: ['Pre-qualification before dealership visit', 'Autopay rate discount', 'Refinance options'],
      interestRate: { min: 5.89, max: 11.49 },
      maxAmount: 150000,
      collateralRequired: true,
    },
  },
  {
    id: 'business',
    shortLabel: 'Business',
    icon: Briefcase,
    accent: '#B45309',
    category: 'Working capital',
    dailyHelpNote:
      'Smooths seasonal revenue gaps, funds payroll, or stocks essential inventory and tools without slowing daily operations.',
    aprLabel: '7.50% – 14.25% APR',
    defaultAmount: 50000,
    defaultTerm: 48,
    defaultApr: 8.75,
    product: {
      id: 'fpb_small_business',
      name: 'Small Business Term Loan',
      description: 'Working capital and equipment financing built for operating businesses.',
      benefits: ['Dedicated underwriting review', 'Flexible use of proceeds', 'Clear amortization'],
      interestRate: { min: 7.5, max: 14.25 },
      maxAmount: 250000,
      collateralRequired: false,
    },
  },
  {
    id: 'education',
    shortLabel: 'Education',
    icon: GraduationCap,
    accent: '#4338CA',
    category: 'Skills & tuition',
    dailyHelpNote:
      'Breaks down tuition, certifications, and licensing fees into calm monthly payments while investing in higher earning potential.',
    aprLabel: '5.75% – 10.90% APR',
    defaultAmount: 20000,
    defaultTerm: 60,
    defaultApr: 6.95,
    product: {
      id: 'fpb_education',
      name: 'Education & Career Loan',
      description: 'Financing for degrees, trade certifications, and executive training.',
      benefits: ['Fixed predictable payments', 'Grace period options', 'No origination fee'],
      interestRate: { min: 5.75, max: 10.9 },
      maxAmount: 120000,
      collateralRequired: false,
    },
  },
  {
    id: 'medical',
    shortLabel: 'Medical',
    icon: HeartPulse,
    accent: '#BE123C',
    category: 'Health & care',
    dailyHelpNote:
      'Converts sudden hospital, dental, or specialist bills into structured monthly payments rather than high-rate credit cards.',
    aprLabel: '6.49% – 13.75% APR',
    defaultAmount: 8500,
    defaultTerm: 24,
    defaultApr: 8.49,
    product: {
      id: 'fpb_medical_care',
      name: 'Healthcare Payment Loan',
      description: 'Structured personal financing for out-of-pocket medical and dental care.',
      benefits: ['Predictable payoff date', 'Covers family care expenses', 'Direct deposit funding'],
      interestRate: { min: 6.49, max: 13.75 },
      maxAmount: 50000,
      collateralRequired: false,
    },
  },
  {
    id: 'emergency',
    shortLabel: 'Emergency',
    icon: ShieldAlert,
    accent: '#9A3412',
    category: 'Urgent bridge',
    dailyHelpNote:
      'Provides disciplined short-term relief for sudden appliance failure, urgent travel, or essential home fixes during a tight month.',
    aprLabel: '7.95% – 15.99% APR',
    defaultAmount: 5000,
    defaultTerm: 24,
    defaultApr: 10.49,
    product: {
      id: 'fpb_emergency_bridge',
      name: 'Emergency Reserve Loan',
      description: 'Rapid fixed-rate bridge financing for urgent, essential household expenses.',
      benefits: ['Fast digital review', 'Transparent total cost', 'Repay early with no fee'],
      interestRate: { min: 7.95, max: 15.99 },
      maxAmount: 25000,
      collateralRequired: false,
    },
  },
  {
    id: 'consolidation',
    shortLabel: 'Consolidate',
    icon: Layers,
    accent: '#0369A1',
    category: 'Debt simplification',
    dailyHelpNote:
      'Rolls multiple high-APR card balances into one simpler monthly payment, helping clear debt faster with less daily stress.',
    aprLabel: '6.75% – 14.96% APR',
    defaultAmount: 18000,
    defaultTerm: 36,
    defaultApr: 9.25,
    product: {
      id: 'fpb_debt_consolidation',
      name: 'Debt Consolidation Loan',
      description: 'Combine existing balances into a single fixed-rate installment loan.',
      benefits: ['One monthly due date', 'Potential interest savings', 'Clear debt-free date'],
      interestRate: { min: 6.75, max: 14.96 },
      maxAmount: 100000,
      collateralRequired: false,
    },
  },
  {
    id: 'green',
    shortLabel: 'Green',
    icon: Sun,
    accent: '#15803D',
    category: 'Lower utility bills',
    dailyHelpNote:
      'Finances rooftop solar, insulation, or high-efficiency HVAC upgrades designed to reduce everyday monthly electricity bills.',
    aprLabel: '5.99% – 9.95% APR',
    defaultAmount: 22000,
    defaultTerm: 60,
    defaultApr: 6.75,
    product: {
      id: 'fpb_green_energy',
      name: 'Clean Energy & Solar Loan',
      description: 'Preferred-rate financing for home energy efficiency and solar upgrades.',
      benefits: ['Preferred green APR', 'Lowers recurring utility costs', 'Flexible payoff'],
      interestRate: { min: 5.99, max: 9.95 },
      maxAmount: 100000,
      collateralRequired: false,
    },
  },
  {
    id: 'relocation',
    shortLabel: 'Relocation',
    icon: Plane,
    accent: '#475569',
    category: 'Moves & transitions',
    dailyHelpNote:
      'Covers moving logistics, rental security deposits, and milestone transitions smoothly while keeping everyday paycheck budgets balanced.',
    aprLabel: '7.25% – 14.50% APR',
    defaultAmount: 10000,
    defaultTerm: 24,
    defaultApr: 9.49,
    product: {
      id: 'fpb_relocation',
      name: 'Relocation & Life Event Loan',
      description: 'Simple installment financing for moves, deposits, and planned milestones.',
      benefits: ['Fixed monthly budget', 'No collateral needed', 'Clear upfront disclosures'],
      interestRate: { min: 7.25, max: 14.5 },
      maxAmount: 50000,
      collateralRequired: false,
    },
  },
];

function calculateAmortization(principal: number, annualApr: number, months: number) {
  const safePrincipal = Math.max(0, Number(principal) || 0);
  const safeMonths = Math.max(1, Math.floor(Number(months) || 1));
  const monthlyRate = Math.max(0, Number(annualApr) || 0) / 100 / 12;
  if (monthlyRate === 0) {
    const monthlyPayment = safePrincipal / safeMonths;
    return { monthlyPayment, totalPayment: safePrincipal, totalInterest: 0 };
  }
  const factor = Math.pow(1 + monthlyRate, safeMonths);
  const monthlyPayment = (safePrincipal * (monthlyRate * factor)) / (factor - 1);
  const totalPayment = monthlyPayment * safeMonths;
  return {
    monthlyPayment,
    totalPayment,
    totalInterest: Math.max(0, totalPayment - safePrincipal),
  };
}

function formatUsd(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 10000 ? 0 : 2,
  }).format(amount);
}

const LoanMedallion: React.FC<{
  item: LoanShowcaseItem;
  sizeClass: string;
  iconClass: string;
  isActive?: boolean;
}> = ({ item, sizeClass, iconClass, isActive = false }) => {
  const Icon = item.icon;
  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center relative select-none transition-shadow ${
        isActive
          ? 'ring-2 ring-slate-900/20 dark:ring-white/35 shadow-[0_10px_28px_rgba(15,23,42,0.18)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.55)]'
          : 'ring-1 ring-slate-200/90 dark:ring-white/15 shadow-[0_6px_14px_rgba(15,23,42,0.08)] dark:shadow-[0_6px_16px_rgba(0,0,0,0.4)]'
      }`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${item.accent}ee, ${item.accent}cc 62%, #0f172a 130%)`,
      }}
    >
      <Icon className={`${iconClass} text-white`} />
    </div>
  );
};

export const DashboardLoansWidget: React.FC<DashboardLoansWidgetProps> = ({
  loanApplications = [],
  onApplyLoan,
  addNotification,
}) => {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [orbitPhase, setOrbitPhase] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  // Compact inline calculator state
  const [calcAmount, setCalcAmount] = useState(15000);
  const [calcTerm, setCalcTerm] = useState(36);
  const [calcApr, setCalcApr] = useState(9.99);

  // Application Modal state
  const [selectedItem, setSelectedItem] = useState<LoanShowcaseItem | null>(null);
  const [applyAmount, setApplyAmount] = useState(15000);
  const [applyTerm, setApplyTerm] = useState(36);
  const [applyPurpose, setApplyPurpose] = useState('Everyday household expense');
  const [annualIncome, setAnnualIncome] = useState('85000');
  const [monthlyDebt, setMonthlyDebt] = useState('1400');
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Continuous smooth orbital motion (compositor-only transform/opacity/filter)
  useEffect(() => {
    if (reducedMotion || isPaused || selectedItem) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTimeRef.current === null) lastTimeRef.current = now;
      const dt = Math.min(now - lastTimeRef.current, 64);
      lastTimeRef.current = now;
      setOrbitPhase((prev) => (prev + (dt * Math.PI * 2) / 24000) % (Math.PI * 2));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
    };
  }, [isPaused, reducedMotion, selectedItem]);

  // Spotlight cycle with disappearing / reappearing transition
  useEffect(() => {
    if (isPaused || reducedMotion || selectedItem) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % LOAN_ITEMS.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion, selectedItem]);

  const activeLoan = LOAN_ITEMS[activeIndex];

  const orbitingLoans = useMemo(() => {
    const others = LOAN_ITEMS.filter((_, idx) => idx !== activeIndex);
    return others.slice(0, 8).map((item, slotIdx) => {
      const originalIndex = LOAN_ITEMS.findIndex((x) => x.id === item.id);
      const angle = (slotIdx / 8) * Math.PI * 2 + orbitPhase;
      const x = Math.cos(angle) * 102;
      const y = Math.sin(angle) * 34;
      const depth = (Math.sin(angle) + 1) / 2;
      const scale = 0.64 + depth * 0.34;
      const opacity = depth < 0.16 ? depth * 1.35 : 0.26 + depth * 0.74;
      const blurPx = depth < 0.26 ? (0.26 - depth) * 7 : 0;
      return {
        item,
        originalIndex,
        x,
        y,
        scale,
        opacity,
        blurPx,
        zIndex: Math.round(depth * 20),
      };
    });
  }, [activeIndex, orbitPhase]);

  const calcResult = useMemo(
    () => calculateAmortization(calcAmount, calcApr, calcTerm),
    [calcAmount, calcApr, calcTerm]
  );

  const openApplyModal = (item: LoanShowcaseItem, overrideAmount?: number, overrideTerm?: number) => {
    setSelectedItem(item);
    setApplyAmount(overrideAmount ?? item.defaultAmount);
    setApplyTerm(overrideTerm ?? item.defaultTerm);
    setApplyPurpose(item.category);
    setAcceptedPolicy(false);
    setFormError(null);
    setSubmittedRef(null);
  };

  const closeApplyModal = () => {
    setSelectedItem(null);
    setFormError(null);
    setSubmittedRef(null);
  };

  const estimatedMonthlyForModal = useMemo(() => {
    if (!selectedItem) return 0;
    return calculateAmortization(applyAmount, selectedItem.defaultApr, applyTerm).monthlyPayment;
  }, [selectedItem, applyAmount, applyTerm]);

  const estimatedDti = useMemo(() => {
    const monthlyIncome = (parseFloat(annualIncome) || 0) / 12;
    if (monthlyIncome <= 0) return 0;
    const totalDebt = (parseFloat(monthlyDebt) || 0) + estimatedMonthlyForModal;
    return Math.round((totalDebt / monthlyIncome) * 100);
  }, [annualIncome, monthlyDebt, estimatedMonthlyForModal]);

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const maxAllowed = selectedItem.product.maxAmount || 100000;
    if (applyAmount < 1000 || applyAmount > maxAllowed) {
      setFormError(`Enter an amount between $1,000 and ${formatUsd(maxAllowed)}.`);
      return;
    }
    if ((parseFloat(annualIncome) || 0) < 12000) {
      setFormError('Minimum annual gross income of $12,000 is required for review.');
      return;
    }
    if (!acceptedPolicy) {
      setFormError('Confirm the TILA, ECOA, and responsible-lending disclosures to submit.');
      return;
    }

    const refId = `FPB-LN-${Date.now().toString().slice(-6)}`;
    onApplyLoan?.({
      loanProduct: selectedItem.product,
      amount: applyAmount,
      term: applyTerm,
      collateralAsset: selectedItem.product.collateralRequired ? 'Collateral Verified' : undefined,
      status: LoanApplicationStatus.PENDING,
    });

    addNotification?.(
      NotificationType.LOAN,
      'Loan Application Submitted',
      `${selectedItem.product.name} for ${formatUsd(applyAmount)} (${applyTerm} mo) submitted under ref ${refId}.`
    );

    setFormError(null);
    setSubmittedRef(refId);
  };

  return (
    <section
      id="dashboard-loans-widget"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="pt-6 pb-4 border-t border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
    >
      {/* Minimal Frameless Header */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            Loans
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {LOAN_ITEMS.length} everyday financing options
            <span aria-hidden="true"> · </span>
            Illustrative fixed APR from 5.75%
            {loanApplications.length > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span>{loanApplications.length} active application{loanApplications.length === 1 ? '' : 's'}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs shrink-0">
          <button
            type="button"
            onClick={() => {
              setCalcAmount(activeLoan.defaultAmount);
              setCalcTerm(activeLoan.defaultTerm);
              setCalcApr(activeLoan.defaultApr);
              setShowCalculator((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{showCalculator ? 'Hide calculator' : 'Calculator'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/loans')}
            className="inline-flex items-center gap-1 font-medium text-slate-900 dark:text-white hover:opacity-75 transition-opacity whitespace-nowrap"
          >
            <span>Loan Center</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Frameless 3D Orbit Stage + Tiny Popped-Out Chat Note */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-[260px_1fr] items-center gap-6">
        {/* Orbiting Loan Icons */}
        <div className="relative h-[126px] w-full max-w-[260px] mx-auto flex items-center justify-center shrink-0">
          <div
            aria-hidden="true"
            className="absolute w-[206px] h-[70px] rounded-[50%] border border-slate-300/60 dark:border-white/10 pointer-events-none"
          />

          {orbitingLoans.map(({ item, originalIndex, x, y, scale, opacity, blurPx, zIndex }) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(originalIndex)}
              aria-label={`Inspect ${item.product.name}`}
              title={item.product.name}
              className="absolute left-1/2 top-1/2 -ml-4 -mt-4 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              style={{
                transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                opacity: Number(opacity.toFixed(3)),
                filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none',
                zIndex,
                transition: reducedMotion ? 'opacity 0.2s ease' : undefined,
              }}
            >
              <LoanMedallion item={item} sizeClass="w-8 h-8" iconClass="w-3.5 h-3.5" />
            </button>
          ))}

          {/* Disappearing / Reappearing Center Spotlight */}
          <div className="relative z-30">
            <AnimatePresence mode="wait">
              <motion.button
                key={activeLoan.id}
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % LOAN_ITEMS.length)}
                aria-label={`${activeLoan.product.name} — click for next loan`}
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.64, rotate: -14, filter: 'blur(5px)' }
                }
                animate={{ opacity: 1, scale: 1, rotate: 0, filter: 'blur(0px)' }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.6, rotate: 14, filter: 'blur(5px)' }
                }
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-full focus:outline-none cursor-pointer"
              >
                <LoanMedallion
                  item={activeLoan}
                  sizeClass="w-14 h-14"
                  iconClass="w-6 h-6"
                  isActive
                />
              </motion.button>
            </AnimatePresence>
          </div>
        </div>

        {/* Tiny Floating Chat Note */}
        <div className="min-w-0 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeLoan.id}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 5, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.985 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/50 px-4 py-3.5 max-w-2xl"
            >
              {/* Speech bubble tail pointing to active loan medallion */}
              <span
                aria-hidden="true"
                className="hidden md:block absolute -left-[5px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 border-l border-b border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0f141e]"
              />

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {activeLoan.product.name}
                </div>
                <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                  {activeLoan.aprLabel}
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5">
                {activeLoan.dailyHelpNote}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeLoan.category}
                  <span aria-hidden="true"> · </span>
                  Up to {formatUsd(activeLoan.product.maxAmount || 100000)}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono">
                    {activeIndex + 1}/{LOAN_ITEMS.length}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={() => openApplyModal(activeLoan)}
                  className="text-xs font-semibold text-slate-900 dark:text-white hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  Apply for {activeLoan.shortLabel} →
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Minimal Underline Selector Strip (Zero Filled Pills) */}
      <div className="mt-5 flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-slate-200/70 dark:border-slate-800/80">
        {LOAN_ITEMS.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`pb-2.5 text-xs whitespace-nowrap shrink-0 border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                active
                  ? 'border-slate-900 dark:border-white text-slate-950 dark:text-white font-semibold'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Optional Minimal Inline Payment Calculator */}
      <AnimatePresence>
        {showCalculator && (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="pt-5 pb-2 border-b border-slate-200/70 dark:border-slate-800/80 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Amount ({formatUsd(calcAmount)})
              </label>
              <input
                type="range"
                min={1000}
                max={100000}
                step={1000}
                value={calcAmount}
                onChange={(e) => setCalcAmount(Number(e.target.value))}
                className="w-full accent-slate-900 dark:accent-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Term (months)
              </label>
              <select
                value={calcTerm}
                onChange={(e) => setCalcTerm(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-white"
              >
                {[12, 24, 36, 48, 60, 84].map((m) => (
                  <option key={m} value={m} className="bg-white dark:bg-slate-900">
                    {m} months
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Illustrative APR ({calcApr.toFixed(2)}%)
              </label>
              <input
                type="range"
                min={5.75}
                max={16.5}
                step={0.25}
                value={calcApr}
                onChange={(e) => setCalcApr(Number(e.target.value))}
                className="w-full accent-slate-900 dark:accent-white"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Est. monthly</p>
                <p className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatUsd(calcResult.monthlyPayment)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openApplyModal(activeLoan, calcAmount, calcTerm)}
                className="h-9 px-3.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
              >
                Apply
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Applications (frameless hairline rows) */}
      {loanApplications.length > 0 && (
        <div className="mt-4 divide-y divide-slate-200/70 dark:divide-slate-800/80">
          {loanApplications.slice(0, 3).map((app) => (
            <div
              key={app.id}
              className="py-2.5 flex items-center justify-between gap-4 text-xs"
            >
              <div className="min-w-0">
                <span className="font-medium text-slate-900 dark:text-white">
                  {app.loanProduct.name}
                </span>
                <span className="text-slate-500 dark:text-slate-400 ml-2 font-mono tabular-nums">
                  {formatUsd(app.amount)} · {app.term} mo
                </span>
              </div>
              <span className="text-amber-700 dark:text-amber-400 font-medium shrink-0">
                {app.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Functional Loan Application Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-[1000] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeApplyModal}
        >
          <div
            className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  First Pacific Bank · Loan Application
                </p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {selectedItem.product.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeApplyModal}
                aria-label="Close application"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submittedRef ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    Application Received
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                    Reference{' '}
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {submittedRef}
                    </span>{' '}
                    · {formatUsd(applyAmount)} for {applyTerm} months (Est.{' '}
                    {formatUsd(estimatedMonthlyForModal)}/mo)
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    Status: Pending underwriting review. Final terms require approval under TILA &amp; ECOA guidelines.
                  </p>
                </div>
                <div className="flex gap-2 justify-center pt-2">
                  <button
                    type="button"
                    onClick={closeApplyModal}
                    className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeApplyModal();
                      navigate('/loans');
                    }}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    View in Loan Center
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitApplication} className="p-5 space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {selectedItem.dailyHelpNote}
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Requested Amount ($)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      max={selectedItem.product.maxAmount || 100000}
                      step={500}
                      value={applyAmount}
                      onChange={(e) => setApplyAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Term (Months)
                    </label>
                    <select
                      value={applyTerm}
                      onChange={(e) => setApplyTerm(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    >
                      {[12, 24, 36, 48, 60, 84, 120].map((m) => (
                        <option key={m} value={m}>
                          {m} months
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Primary Purpose
                  </label>
                  <input
                    type="text"
                    value={applyPurpose}
                    onChange={(e) => setApplyPurpose(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Annual Gross Income ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={annualIncome}
                      onChange={(e) => setAnnualIncome(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Monthly Housing / Debt ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={monthlyDebt}
                      onChange={(e) => setMonthlyDebt(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      Est. Payment
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatUsd(estimatedMonthlyForModal)}/mo
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      Illustrative APR
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {selectedItem.defaultApr.toFixed(2)}%
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      Est. DTI Ratio
                    </span>
                    <span
                      className={`font-bold ${
                        estimatedDti <= 36
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : estimatedDti <= 43
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {estimatedDti}%
                    </span>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedPolicy}
                    onChange={(e) => setAcceptedPolicy(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 dark:border-slate-600"
                  />
                  <span>
                    I acknowledge the TILA (Reg Z) cost disclosures, ECOA fair-lending rights, and soft-pull pre-qualification notice. Final APR requires formal underwriting approval.
                  </span>
                </label>

                {formError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {formError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeApplyModal}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Submit Application
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
