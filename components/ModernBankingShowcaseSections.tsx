import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Video,
  Wifi,
  X,
} from 'lucide-react';
import checkingSavingsImg from '../src/assets/images/banking_checking_savings_1798392911880.jpg';
import creditCardsImg from '../src/assets/images/banking_credit_cards_1798392911626.jpg';
import homeLoansImg from '../src/assets/images/banking_home_loans_1798392912715.jpg';
import autoLoansImg from '../src/assets/images/banking_auto_loans_1798392913349.jpg';
import smallBusinessImg from '../src/assets/images/banking_small_business_1798392913640.jpg';
import wealthInvestingImg from '../src/assets/images/banking_wealth_investing_1798392914779.jpg';
import { FirstPacificLogo } from './Icons';

export interface SelectedAccountPlan {
  id: 'plus' | 'safebalance' | 'relationship' | 'savings' | 'wealth' | 'business';
  accountType: 'standard' | 'wealth' | 'business';
  category: 'Checking' | 'Savings' | 'Wealth' | 'Business';
  name: string;
  tagline: string;
  monthlyFee: string;
  apy: string;
  offerApplied: boolean;
  offerTitle?: string;
}

export const CHECKING_TIER_PLANS: Array<{
  id: 'plus' | 'safebalance' | 'relationship';
  kicker: string;
  name: string;
  summary: string;
  feeLine: string;
  feeNote: string;
  highlights: string[];
  apy: string;
}> = [
  {
    id: 'plus',
    kicker: 'Flexible Banking',
    name: 'First Pacific Plus Banking',
    summary: 'Flexible everyday banking designed to adapt as your balance grows.',
    feeLine: '$12 or $0 monthly maintenance fee',
    feeNote: 'Waived with $250+ qualifying direct deposit or $1,500 minimum daily balance.',
    highlights: [
      'Multiple ways to waive your monthly maintenance fee, including direct deposit',
      'Optional overdraft protection linked directly to your savings account',
      'Paper checks, domestic ACH, and mobile check deposit included',
      'No interest earned on standard checking balances',
    ],
    apy: '0.00% APY',
  },
  {
    id: 'safebalance',
    kicker: 'Simple Banking',
    name: 'First Pacific SafeBalance Banking',
    summary: 'Predictable spending with no overdraft item fees for daily peace of mind.',
    feeLine: '$4.95 or $0 monthly maintenance fee',
    feeNote: 'No monthly fee for eligible students and young adults under age 25.',
    highlights: [
      'A straightforward start for students and first-time account holders',
      'Built-in overspending safeguard — zero overdraft item fees',
      'Digital-first debit card with instant freeze and card controls',
      'No paper check writing or surprise maintenance charges',
    ],
    apy: '0.00% APY',
  },
  {
    id: 'relationship',
    kicker: 'Comprehensive Banking',
    name: 'First Pacific Relationship Banking',
    summary: 'Priority service, interest-earning checking, and fee waivers across accounts.',
    feeLine: '$25 or $0 monthly maintenance fee',
    feeNote: 'Waived with $10,000+ combined qualifying deposit and investment balances.',
    highlights: [
      'No fees on select domestic wires, cashier’s checks, and stop payments',
      'Link savings and investment accounts for automatic fee-waiver protection',
      'Dedicated priority phone line and private advisor appointments',
      'Earns variable interest compounded daily and paid monthly',
    ],
    apy: '0.45% APY',
  },
];

interface ModernBankingShowcaseSectionsProps {
  isDark: boolean;
  onSelectPlan: (plan: SelectedAccountPlan) => void;
  onNavigate: (destination?: string) => void;
}

const PRODUCT_SHOWCASE_CARDS: Array<{
  id: string;
  title: string;
  image: string;
  alt: string;
  actionLabel: string;
  description: string;
  variant: 'accent' | 'navy';
}> = [
  {
    id: 'checking',
    title: 'Checking & Savings',
    image: checkingSavingsImg,
    alt: 'Customer smiling while checking mobile banking on a smartphone at home',
    actionLabel: 'Get started',
    description: 'Everyday checking and high-yield reserve savings.',
    variant: 'accent',
  },
  {
    id: 'credit-cards',
    title: 'Credit Cards',
    image: creditCardsImg,
    alt: 'Customer paying effortlessly with a card at a bright neighborhood cafe',
    actionLabel: 'Get started',
    description: 'Cash back, travel rewards, and zero-liability cards.',
    variant: 'accent',
  },
  {
    id: 'home-loans',
    title: 'Home Loans',
    image: homeLoansImg,
    alt: 'Sunlit craftsman family home with welcoming front porch and garden',
    actionLabel: 'Get started',
    description: 'Fixed-rate mortgages, refinancing, and home equity.',
    variant: 'accent',
  },
  {
    id: 'auto-loans',
    title: 'Auto Loans',
    image: autoLoansImg,
    alt: 'Smiling driver inside a bright modern car on a tree-lined street',
    actionLabel: 'Get started',
    description: 'Transparent dealer and private-party vehicle financing.',
    variant: 'accent',
  },
  {
    id: 'small-business',
    title: 'Small Business',
    image: smallBusinessImg,
    alt: 'Two small business co-owners reviewing daily orders on a tablet in their bakery',
    actionLabel: 'Get started',
    description: 'Business checking, payroll rails, and merchant credit.',
    variant: 'accent',
  },
  {
    id: 'investing',
    title: 'Wealth & Investing',
    image: wealthInvestingImg,
    alt: 'Couple walking happily together through a sunlit green park',
    actionLabel: 'Get started',
    description: 'Self-directed brokerage, retirement IRAs, and advisory.',
    variant: 'navy',
  },
];

const FINANCIAL_GUIDES = [
  {
    id: 'emergency-fund',
    topic: 'Saving',
    title: 'Building a 6-month reserve without sacrificing liquidity',
    readTime: '4 min read',
    summary:
      'Split cash between daily checking for 30 days of bills and a high-yield reserve savings account earning variable interest so funds stay FDIC-insured and reachable.',
  },
  {
    id: 'credit-utilization',
    topic: 'Credit',
    title: 'Why keeping utilization below 10% lowers borrowing costs',
    readTime: '3 min read',
    summary:
      'Paying statement balances before the closing date keeps reported credit utilization low, helping qualify for stronger mortgage and auto APR tiers.',
  },
  {
    id: 'home-buying',
    topic: 'Homeownership',
    title: 'Comparing 15-year and 30-year fixed mortgage schedules',
    readTime: '5 min read',
    summary:
      'A 15-year term typically offers a lower interest rate and cuts total interest substantially, while a 30-year term preserves monthly budget flexibility.',
  },
  {
    id: 'direct-deposit',
    topic: 'Cash Flow',
    title: 'How qualifying direct deposits unlock checking bonuses',
    readTime: '2 min read',
    summary:
      'Routing payroll, pension, or government benefit ACH credits directly into a new checking account qualifies for fee waivers and promotional cash offers.',
  },
];

const APPOINTMENT_TOPICS = [
  'Open a checking or savings account',
  'Home loan & mortgage pre-qualification',
  'Small business treasury & credit',
  'Retirement & wealth management review',
  'Card replacement or international wire help',
];

const TIME_SLOTS = ['09:30 AM', '11:00 AM', '01:30 PM', '03:00 PM', '04:30 PM'];

export const ModernBankingShowcaseSections: React.FC<ModernBankingShowcaseSectionsProps> = ({
  isDark: _isDark,
  onSelectPlan,
  onNavigate,
}) => {
  const [activeModal, setActiveModal] = useState<'offer' | 'habits' | 'mobile' | 'appointment' | null>(null);
  const [selectedGuideId, setSelectedGuideId] = useState<string>(FINANCIAL_GUIDES[0].id);

  // Appointment form state
  const [apptTopic, setApptTopic] = useState(APPOINTMENT_TOPICS[0]);
  const [apptFormat, setApptFormat] = useState<'branch' | 'video'>('video');
  const [apptDate, setApptDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [apptTime, setApptTime] = useState(TIME_SLOTS[1]);
  const [apptName, setApptName] = useState('');
  const [apptEmail, setApptEmail] = useState('');
  const [apptError, setApptError] = useState<string | null>(null);
  const [apptConfirmation, setApptConfirmation] = useState<{
    ref: string;
    topic: string;
    format: string;
    date: string;
    time: string;
    email: string;
  } | null>(null);

  const activeGuide = useMemo(
    () => FINANCIAL_GUIDES.find((g) => g.id === selectedGuideId) || FINANCIAL_GUIDES[0],
    [selectedGuideId]
  );

  const handleProductAction = (id: string) => {
    if (id === 'checking') {
      onSelectPlan({
        id: 'relationship',
        accountType: 'standard',
        category: 'Checking',
        name: 'First Pacific Relationship Banking',
        tagline: 'Comprehensive Banking',
        monthlyFee: '$25 or $0',
        apy: '0.45% APY',
        offerApplied: true,
        offerTitle: 'Up to $500 New Checking Offer for Eligible Accounts',
      });
      return;
    }
    if (id === 'small-business') {
      onSelectPlan({
        id: 'business',
        accountType: 'business',
        category: 'Business',
        name: 'First Pacific Commercial Treasury',
        tagline: 'Small Business Banking',
        monthlyFee: '$0 introductory',
        apy: 'Treasury Rates',
        offerApplied: false,
      });
      return;
    }
    if (id === 'investing') {
      onSelectPlan({
        id: 'wealth',
        accountType: 'wealth',
        category: 'Wealth',
        name: 'First Pacific Private Wealth Reserve',
        tagline: 'Guided & Self-Directed Investing',
        monthlyFee: '$0 advisory setup',
        apy: '5.15% APY',
        offerApplied: false,
      });
      return;
    }
    if (id === 'credit-cards') {
      onNavigate('/cards');
      return;
    }
    if (id === 'home-loans' || id === 'auto-loans') {
      onNavigate('/loans');
      return;
    }
  };

  const handleCheckingTierOpen = (tier: (typeof CHECKING_TIER_PLANS)[number]) => {
    onSelectPlan({
      id: tier.id,
      accountType: 'standard',
      category: 'Checking',
      name: tier.name,
      tagline: tier.kicker,
      monthlyFee: tier.id === 'plus' ? '$12 or $0' : tier.id === 'safebalance' ? '$4.95 or $0' : '$25 or $0',
      apy: tier.apy,
      offerApplied: true,
      offerTitle: 'Up to $500 New Checking Offer for Eligible Accounts',
    });
  };

  const handleBookAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptName.trim()) {
      setApptError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(apptEmail.trim())) {
      setApptError('Please enter a valid email address.');
      return;
    }
    setApptError(null);
    const confirmation = {
      ref: `FPB-APT-${Math.floor(100000 + Math.random() * 900000)}`,
      topic: apptTopic,
      format: apptFormat === 'video' ? 'Secure Video Specialist' : 'Financial Center Visit',
      date: apptDate,
      time: apptTime,
      email: apptEmail.trim().toLowerCase(),
    };
    try {
      const existing = JSON.parse(localStorage.getItem('fpb_appointments') || '[]');
      localStorage.setItem('fpb_appointments', JSON.stringify([confirmation, ...existing].slice(0, 10)));
    } catch {
      // ignore storage quota
    }
    setApptConfirmation(confirmation);
  };

  return (
    <div
      data-native-theme="true"
      data-keep-light="true"
      className="relative z-20 w-full bg-[#FFFFFF] text-[#111827]"
    >
      {/* ================================================================ */}
      {/* SECTION 1: OPEN AN ACCOUNT THAT FITS YOUR NEEDS (6 PHOTO CARDS)  */}
      {/* ================================================================ */}
      <section className="w-full py-16 sm:py-20 bg-[#FFFFFF] text-[#111827] border-t border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-12">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-normal tracking-tight leading-tight text-balance text-[#012169]">
              Open an account that fits your needs
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#374151]">
              From setting up everyday checking and savings to finding the right home loan, First Pacific Bank brings personal, business, and investing accounts into one clean, classic portal.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
            {PRODUCT_SHOWCASE_CARDS.map((card) => (
              <article key={card.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => handleProductAction(card.id)}
                  className="relative aspect-[4/3] w-full overflow-hidden rounded-sm bg-[#F3F4F6] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#012169]"
                >
                  <img
                    src={card.image}
                    alt={card.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 px-4 py-3.5 text-center bg-[#FFFFFF]/95 border-t border-[#E5E7EB]">
                    <h3 className="text-xl sm:text-[1.4rem] font-normal tracking-tight leading-snug text-[#012169]">
                      {card.title}
                    </h3>
                  </div>
                </button>

                <p className="mt-2.5 text-center text-xs sm:text-[13px] text-[#4B5563]">
                  {card.description}
                </p>

                <div className="mt-3.5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => handleProductAction(card.id)}
                    className={`w-44 py-2.5 px-5 text-sm font-semibold rounded-[3px] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 text-[#FFFFFF] ${
                      card.variant === 'navy'
                        ? 'bg-[#012169] hover:bg-[#00184d] focus-visible:ring-[#012169]'
                        : 'bg-[#C41230] hover:bg-[#A50E27] focus-visible:ring-[#C41230]'
                    }`}
                  >
                    {card.actionLabel}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* SECTION 2: $500 CHECKING OFFER HERO + 3-TIER COMPARISON GRID     */}
      {/* ================================================================ */}
      <section className="w-full py-16 sm:py-20 bg-[#F3F4F6] text-[#111827] border-t border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-12 space-y-16">
          {/* Promo Hero Banner — classic frameless light grey band */}
          <div className="pb-12 border-b border-[#D1D5DB] grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#C41230]">
                First Pacific Advantage Banking
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-normal tracking-tight leading-[1.1] text-balance text-[#111827]">
                New checking customers <span className="font-bold">earn up to $500</span>
              </h2>
              <p className="text-sm sm:text-base leading-relaxed max-w-lg text-[#374151]">
                Open a new eligible checking account and complete qualifying direct deposits within 90 days to earn your cash bonus. Offer expires January 31, 2027.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleCheckingTierOpen(CHECKING_TIER_PLANS[2])}
                  className="px-7 py-3 rounded-full text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#012169] hover:bg-[#00184d] text-[#FFFFFF]"
                >
                  Open checking account
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('offer')}
                  className="px-6 py-3 rounded-full text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#FFFFFF] hover:bg-[#F9FAFB] border-[#C41230] text-[#C41230]"
                >
                  See offer details
                </button>
              </div>
            </div>

            {/* Right visual: Crisp $500 callout + Realistic First Pacific Crimson Debit Card */}
            <div className="lg:col-span-6 flex flex-col sm:flex-row items-center justify-center lg:justify-end gap-8">
              <div className="text-center sm:text-left">
                <p className="text-sm font-medium text-[#012169]">
                  Cash offer up to
                </p>
                <p className="text-5xl sm:text-6xl font-bold tracking-tight tabular-nums leading-none mt-1 text-[#012169]">
                  $500
                </p>
                <div aria-hidden="true" className="mt-2 h-1.5 w-36 rounded-full mx-auto sm:mx-0 bg-[#C41230]" />
                <p className="mt-3 text-xs text-[#4B5563]">
                  Qualifying direct deposits required
                </p>
              </div>

              <div
                data-keep-dark="true"
                className="relative w-44 h-[17rem] rounded-xl p-4 flex flex-col justify-between text-[#FFFFFF] shadow-[0_22px_45px_-14px_rgba(127,29,29,0.45)] bg-gradient-to-br from-[#DC2626] via-[#B91C1C] to-[#7F1D1D] border border-white/20 shrink-0 select-none overflow-hidden"
              >
                <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/15 blur-xl" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent -rotate-12" />

                <div className="relative flex items-center justify-between">
                  <div className="w-9 h-7 rounded-md bg-gradient-to-br from-[#E5E7EB] via-[#D1D5DB] to-[#9CA3AF] border border-[#6B7280]/40 flex flex-col justify-evenly px-1 shadow-inner">
                    <span className="block h-px bg-[#4B5563]/60" />
                    <span className="block h-px bg-[#4B5563]/60" />
                    <span className="block h-px bg-[#4B5563]/60" />
                  </div>
                  <Wifi className="w-4 h-4 text-[#FFFFFF]/85 rotate-90" />
                </div>

                <div className="relative flex flex-col items-center text-center my-auto">
                  <div className="w-9 h-9 rounded-full bg-white/15 border border-white/25 flex items-center justify-center mb-2">
                    <FirstPacificLogo className="w-5 h-5 text-[#FFFFFF]" />
                  </div>
                  <span className="font-serif text-[10px] tracking-[0.22em] font-bold uppercase text-[#FFFFFF]">
                    First Pacific
                  </span>
                  <span className="text-[9px] tracking-[0.18em] uppercase text-[#FFFFFF]/80 mt-0.5">
                    Advantage Bank
                  </span>
                </div>

                <div className="relative flex items-end justify-between">
                  <span className="text-[10px] font-mono tracking-wider text-[#FFFFFF]/85 tabular-nums">
                    •••• 4829
                  </span>
                  <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FFFFFF]">
                    DEBIT
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Tier Checking Comparison Grid — classic frameless columns */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h3 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#012169]">
                First Pacific Advantage Banking
              </h3>
              <p className="mt-2 text-sm text-[#4B5563]">
                Compare everyday checking options. Every account includes FDIC insurance, zero-liability card protection, and real-time double-entry ledger statements.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#D1D5DB] items-stretch">
              {CHECKING_TIER_PLANS.map((tier) => (
                <div
                  key={tier.id}
                  className="flex flex-col px-2 py-8 lg:py-2 lg:px-8 first:lg:pl-0 last:lg:pr-0"
                >
                  <div className="pb-6 border-b border-[#D1D5DB] text-center space-y-3">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#012169]">
                      {tier.kicker}
                    </p>
                    <h4 className="text-2xl font-normal tracking-tight leading-snug text-balance text-[#9E1B32]">
                      {tier.name}
                    </h4>
                    <p className="text-xs sm:text-sm min-h-[2.5rem] text-[#374151]">
                      {tier.summary}
                    </p>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => handleCheckingTierOpen(tier)}
                        className="w-full max-w-[14rem] py-2.5 px-6 rounded-full text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#C41230] hover:bg-[#A50E27] text-[#FFFFFF]"
                      >
                        Open account
                      </button>
                    </div>
                  </div>

                  <div className="pt-6 flex-1 flex flex-col space-y-5">
                    <div className="pb-4 border-b border-[#D1D5DB]">
                      <p className="text-sm font-semibold tabular-nums text-[#111827]">
                        {tier.feeLine}
                      </p>
                      <p className="text-xs mt-1 leading-relaxed text-[#4B5563]">
                        {tier.feeNote}
                      </p>
                      <p className="text-xs mt-2 font-mono font-semibold tabular-nums text-[#012169]">
                        Rate: {tier.apy}
                      </p>
                    </div>

                    <ul className="space-y-3 text-xs sm:text-sm flex-1">
                      {tier.highlights.map((item) => (
                        <li
                          key={item}
                          className="pb-3 last:pb-0 border-b last:border-b-0 border-[#E5E7EB] flex items-start gap-2.5 text-[#374151]"
                        >
                          <Check className="w-4 h-4 mt-0.5 shrink-0 text-[#012169]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* SECTION 3: SEE WHAT ELSE WE HAVE TO OFFER                        */}
      {/* ================================================================ */}
      <section className="w-full py-16 sm:py-20 bg-[#FFFFFF] text-[#111827] border-t border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-12">
          <h2 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-center mb-12 text-[#012169]">
            See what else we have to offer
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E5E7EB]">
            <div className="px-6 py-8 md:py-4 flex flex-col items-center text-center">
              <BookOpen className="w-6 h-6 mb-4 text-[#012169]" />
              <h3 className="text-xl font-medium text-[#111827]">
                Better Money Habits
              </h3>
              <p className="mt-2.5 text-sm max-w-xs leading-relaxed text-[#4B5563]">
                When it comes to managing liquidity, savings, and credit, practical guidance goes a long way.
              </p>
              <button
                type="button"
                onClick={() => setActiveModal('habits')}
                className="mt-6 w-52 py-2.5 px-5 rounded-[3px] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#012169] text-[#FFFFFF] hover:bg-[#00184d]"
              >
                Explore
              </button>
            </div>

            <div className="px-6 py-8 md:py-4 flex flex-col items-center text-center">
              <Smartphone className="w-6 h-6 mb-4 text-[#012169]" />
              <h3 className="text-xl font-medium text-[#111827]">
                Mobile Banking
              </h3>
              <p className="mt-2.5 text-sm max-w-xs leading-relaxed text-[#4B5563]">
                Take charge of your accounts, transfers, card controls, and alerts at home or on the go.
              </p>
              <button
                type="button"
                onClick={() => setActiveModal('mobile')}
                className="mt-6 w-52 py-2.5 px-5 rounded-[3px] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#012169] text-[#FFFFFF] hover:bg-[#00184d]"
              >
                Get the app
              </button>
            </div>

            <div className="px-6 py-8 md:py-4 flex flex-col items-center text-center">
              <Calendar className="w-6 h-6 mb-4 text-[#012169]" />
              <h3 className="text-xl font-medium text-[#111827]">
                Schedule an appointment
              </h3>
              <p className="mt-2.5 text-sm max-w-xs leading-relaxed text-[#4B5563]">
                Whatever your financial questions are, our banking specialists are ready to meet with you.
              </p>
              <button
                type="button"
                onClick={() => {
                  setApptConfirmation(null);
                  setApptError(null);
                  setActiveModal('appointment');
                }}
                className="mt-6 w-52 py-2.5 px-5 rounded-[3px] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#012169] text-[#FFFFFF] hover:bg-[#00184d]"
              >
                Make an appointment
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* MODALS: Offer Details / Better Money Habits / Mobile / Appt      */}
      {/* ================================================================ */}
      {activeModal === 'offer' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/45 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-xl border border-[#D1D5DB] bg-[#FFFFFF] text-[#111827] p-6 sm:p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Close offer details"
              className="absolute top-5 right-5 p-2 rounded-full text-[#4B5563] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#C41230]">
              Offer Terms &amp; Tiers
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold mt-1 text-[#111827]">
              Up to $500 New Checking Offer
            </h3>
            <p className="text-sm mt-2 leading-relaxed text-[#374151]">
              Open an eligible personal checking account online by January 31, 2027 and receive qualifying direct deposits within 90 calendar days of account opening.
            </p>

            <div className="mt-5 rounded-lg border border-[#E5E7EB] divide-y divide-[#E5E7EB] text-sm bg-[#F9FAFB]">
              {[
                { deposit: '$2,000 – $4,999', bonus: '$100' },
                { deposit: '$5,000 – $9,999', bonus: '$300' },
                { deposit: '$10,000 or more', bonus: '$500' },
              ].map((row) => (
                <div key={row.bonus} className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[#374151]">
                    Qualifying direct deposits of {row.deposit}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#012169]">
                    {row.bonus} bonus
                  </span>
                </div>
              ))}
            </div>

            <p className="text-xs mt-4 leading-relaxed text-[#4B5563]">
              Available to new First Pacific Bank checking customers. Bonus is credited to your open account within 60 days after meeting qualifying direct deposit criteria. Subject to tax reporting (Form 1099-INT).
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  handleCheckingTierOpen(CHECKING_TIER_PLANS[2]);
                }}
                className="px-6 py-2.5 rounded-full text-sm font-semibold cursor-pointer bg-[#012169] text-[#FFFFFF] hover:bg-[#00184d]"
              >
                Apply with $500 offer
              </button>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-5 py-2.5 rounded-full text-sm font-semibold border border-[#D1D5DB] text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'habits' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/45 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-xl border border-[#D1D5DB] bg-[#FFFFFF] text-[#111827] p-6 sm:p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Close guides"
              className="absolute top-5 right-5 p-2 rounded-full text-[#4B5563] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#111827]">
              Better Money Habits
            </h3>
            <p className="text-sm mt-1 text-[#4B5563]">
              Straightforward financial guides written by First Pacific Bank planners.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-5">
              <div className="sm:col-span-5 space-y-2">
                {FINANCIAL_GUIDES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGuideId(g.id)}
                    className={`w-full text-left p-3 rounded-lg border text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      selectedGuideId === g.id
                        ? 'bg-[#F3F4F6] border-[#012169] text-[#012169] font-semibold'
                        : 'bg-[#FFFFFF] border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <span className="truncate">{g.topic} · {g.readTime}</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                ))}
              </div>
              <div className="sm:col-span-7 p-5 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6]">
                <p className="text-xs font-semibold text-[#012169]">
                  {activeGuide.topic} · {activeGuide.readTime}
                </p>
                <h4 className="text-lg font-semibold mt-1.5 leading-snug text-[#111827]">
                  {activeGuide.title}
                </h4>
                <p className="text-sm mt-3 leading-relaxed text-[#374151]">
                  {activeGuide.summary}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null);
                    onNavigate('/advisor');
                  }}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer text-[#012169] hover:underline"
                >
                  <span>Open Financial Planning Desk</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'mobile' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/45 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-[#D1D5DB] bg-[#FFFFFF] text-[#111827] p-6 sm:p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Close mobile banking dialog"
              className="absolute top-5 right-5 p-2 rounded-full text-[#4B5563] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-[#F3F4F6] text-[#012169] border border-[#E5E7EB]">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#111827]">First Pacific Mobile</h3>
                <p className="text-xs text-[#4B5563]">
                  iOS · Android · Progressive Web App
                </p>
              </div>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-[#374151]">
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#012169]" />
                <span>Biometric Face ID / fingerprint sign-in and MFA approvals</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#012169]" />
                <span>Instant mobile check deposit and real-time card freeze</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#012169]" />
                <span>Live global FX transfers with verified payment receipts</span>
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  onNavigate('/mobile');
                }}
                className="px-6 py-2.5 rounded-full text-sm font-semibold cursor-pointer bg-[#012169] text-[#FFFFFF] hover:bg-[#00184d]"
              >
                Launch Mobile Portal
              </button>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-5 py-2.5 rounded-full text-sm font-semibold border border-[#D1D5DB] text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'appointment' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/45 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-[#D1D5DB] bg-[#FFFFFF] text-[#111827] p-6 sm:p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Close appointment scheduler"
              className="absolute top-5 right-5 p-2 rounded-full text-[#4B5563] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {apptConfirmation ? (
              <div className="space-y-4 py-2">
                <div className="w-12 h-12 rounded-full flex items-center justify-center bg-[#F0FDF4] text-[#15803D]">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-2xl font-bold text-[#111827]">Appointment confirmed</h3>
                <p className="text-sm text-[#374151]">
                  Your reference number is{' '}
                  <span className="font-mono font-semibold tabular-nums text-[#111827]">
                    {apptConfirmation.ref}
                  </span>
                  . A calendar invite has been queued for {apptConfirmation.email}.
                </p>
                <div className="rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] p-4 text-sm space-y-1.5 text-[#1F2937]">
                  <p><strong>Topic:</strong> {apptConfirmation.topic}</p>
                  <p><strong>Format:</strong> {apptConfirmation.format}</p>
                  <p className="tabular-nums"><strong>When:</strong> {apptConfirmation.date} at {apptConfirmation.time}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="w-full py-2.5 rounded-full text-sm font-semibold cursor-pointer bg-[#012169] text-[#FFFFFF] hover:bg-[#00184d]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookAppointment} className="space-y-4">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#111827]">Schedule an appointment</h3>
                  <p className="text-xs sm:text-sm mt-1 text-[#4B5563]">
                    Meet with a First Pacific Bank specialist at a financial center or over secure video.
                  </p>
                </div>

                {apptError && (
                  <p className="text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                    {apptError}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">Topic</label>
                  <select
                    value={apptTopic}
                    onChange={(e) => setApptTopic(e.target.value)}
                    className="w-full rounded-lg border border-[#9CA3AF] px-3 py-2.5 text-sm bg-[#FFFFFF] text-[#111827]"
                  >
                    {APPOINTMENT_TOPICS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setApptFormat('video')}
                    className={`py-2.5 px-3 rounded-lg border text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-pointer ${
                      apptFormat === 'video'
                        ? 'bg-[#F3F4F6] border-[#012169] text-[#012169]'
                        : 'bg-[#FFFFFF] border-[#D1D5DB] text-[#374151]'
                    }`}
                  >
                    <Video className="w-4 h-4" />
                    <span>Video call</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setApptFormat('branch')}
                    className={`py-2.5 px-3 rounded-lg border text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-pointer ${
                      apptFormat === 'branch'
                        ? 'bg-[#F3F4F6] border-[#012169] text-[#012169]'
                        : 'bg-[#FFFFFF] border-[#D1D5DB] text-[#374151]'
                    }`}
                  >
                    <MapPin className="w-4 h-4" />
                    <span>In branch</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">Preferred date</label>
                    <input
                      type="date"
                      value={apptDate}
                      onChange={(e) => setApptDate(e.target.value)}
                      className="w-full rounded-lg border border-[#9CA3AF] px-3 py-2 text-sm tabular-nums bg-[#FFFFFF] text-[#111827]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">Time slot</label>
                    <select
                      value={apptTime}
                      onChange={(e) => setApptTime(e.target.value)}
                      className="w-full rounded-lg border border-[#9CA3AF] px-3 py-2 text-sm tabular-nums bg-[#FFFFFF] text-[#111827]"
                    >
                      {TIME_SLOTS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">Full name</label>
                    <input
                      type="text"
                      value={apptName}
                      onChange={(e) => setApptName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-[#9CA3AF] px-3 py-2 text-sm bg-[#FFFFFF] text-[#111827]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">Email</label>
                    <input
                      type="email"
                      value={apptEmail}
                      onChange={(e) => setApptEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-lg border border-[#9CA3AF] px-3 py-2 text-sm bg-[#FFFFFF] text-[#111827]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer bg-[#012169] text-[#FFFFFF] hover:bg-[#00184d]"
                >
                  <Clock className="w-4 h-4" />
                  <span>Confirm appointment</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
