import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  UserCircle,
  Wallet,
} from 'lucide-react';
import { Account, Recipient, Transaction } from '../types';
import { SELF_RECIPIENT, STANDARD_FEE, EXCHANGE_RATES } from './constants';
import { ComplianceHaltModal } from './ComplianceHaltModal';
import { RealTimePaymentVerification } from './RealTimePaymentVerification';
import { TransactionSuccessAnimation, TransactionSuccessData } from './TransactionSuccessAnimation';
import { CurrencyFlightTransferVisual } from './CurrencyFlightTransferVisual';
import { useCurrency } from '../contexts/CurrencyContext';
import { useSystemOptions } from '../hooks/useSystemOptions';
import { Haptics } from '../utils/haptics';

interface QuickTransferProps {
  accounts: Account[];
  recipients: Recipient[];
  createTransaction: (
    transaction: Omit<Transaction, 'id' | 'status' | 'statusTimestamps' | 'type'>
  ) => Promise<Transaction | null>;
  onContactSupport?: () => void;
  isAccountsLoading?: boolean;
}

type RailNetworkId = 'FedNow' | 'Fedwire' | 'SWIFT' | 'ACH' | 'Internal Book';

interface TransferRailShowcaseItem {
  id: string;
  shortLabel: string;
  name: string;
  category: string;
  network: RailNetworkId;
  speedLabel: string;
  availability: string;
  whyUseNote: string;
  feeNote: string;
  etaMs: number;
  logoBg: string;
  logoRing: string;
  renderLogo: (className: string) => React.ReactNode;
}

/** Crisp, self-contained vector banking & payment-rail marks (zero external dependencies) */
const BankLogoMark = {
  fednow: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <path d="M9 12.5L22 12.5L18.5 20L27 20L14 31L17.2 22.2H9L12.5 12.5Z" fill="#34D399" />
      <path d="M22.5 9.5H31L26.5 17H21.2L22.5 9.5Z" fill="#ffffff" fillOpacity="0.92" />
    </svg>
  ),
  fedwire: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <path d="M7 15.5L20 8L33 15.5H7Z" fill="#E2E8F0" />
      <rect x="10" y="18" width="3.5" height="11" rx="0.8" fill="#FFFFFF" />
      <rect x="18.25" y="18" width="3.5" height="11" rx="0.8" fill="#FFFFFF" />
      <rect x="26.5" y="18" width="3.5" height="11" rx="0.8" fill="#FFFFFF" />
      <rect x="7" y="30.5" width="26" height="2.6" rx="1" fill="#FBBF24" />
    </svg>
  ),
  swift: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="11.5" stroke="#FFFFFF" strokeWidth="2.1" />
      <ellipse cx="20" cy="20" rx="5.5" ry="11.5" stroke="#FFFFFF" strokeWidth="1.7" />
      <path d="M9.5 16H30.5M9.5 24H30.5" stroke="#FDBA74" strokeWidth="1.7" />
    </svg>
  ),
  chase: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <path d="M14.5 9H25.5L29 12.5V16H14.5V9Z" fill="#FFFFFF" />
      <path d="M24 14.5H31V25.5L27.5 29H24V14.5Z" fill="#FFFFFF" fillOpacity="0.92" />
      <path d="M25.5 31H14.5L11 27.5V24H25.5V31Z" fill="#FFFFFF" />
      <path d="M16 25.5H9V14.5L12.5 11H16V25.5Z" fill="#FFFFFF" fillOpacity="0.92" />
    </svg>
  ),
  bofa: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <path d="M8 24.5C13 21 19 19 25 18L22 15.5C17 16.5 12 18.2 8 21V24.5Z" fill="#FFFFFF" />
      <path d="M13 28.5C19 24.2 26 21.6 32.5 20.5L29.5 18C23.5 19.3 17.5 21.8 11.8 25.8L13 28.5Z" fill="#FCA5A5" />
      <path d="M18.5 13C21.5 12.3 25 11.8 28.5 11.6L32 14.4C28.2 14.6 24.4 15.2 21 16L18.5 13Z" fill="#FFFFFF" />
      <path d="M25 18C27.4 17.5 29.8 17.2 32 17V14.8C29.4 15 26.8 15.4 24.2 16L25 18Z" fill="#FCA5A5" />
    </svg>
  ),
  citi: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <path d="M11 16.5C15.5 10.5 24.5 10.5 29 16.5" stroke="#EF4444" strokeWidth="3.2" strokeLinecap="round" />
      <text
        x="20"
        y="27"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="13.5"
        fontWeight="700"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="0.5"
      >
        citi
      </text>
    </svg>
  ),
  wellsfargo: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <text
        x="20"
        y="24.5"
        textAnchor="middle"
        fill="#FFCD41"
        fontSize="12.5"
        fontWeight="800"
        fontFamily="Georgia, serif"
        letterSpacing="0.6"
      >
        WF
      </text>
      <path d="M10 29H30" stroke="#FFCD41" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  hsbc: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <path d="M20 20L12.5 12.5V27.5L20 20Z" fill="#FFFFFF" />
      <path d="M20 20L27.5 12.5V27.5L20 20Z" fill="#FFFFFF" />
      <path d="M12.5 12.5H27.5L20 20L12.5 12.5Z" fill="#EF4444" />
      <path d="M12.5 27.5H27.5L20 20L12.5 27.5Z" fill="#EF4444" />
    </svg>
  ),
  barclays: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <path
        d="M20 11L13.5 16L8 14L12.5 22L18 20.5L16.5 28L20 30.5L23.5 28L22 20.5L27.5 22L32 14L26.5 16L20 11Z"
        fill="#FFFFFF"
      />
    </svg>
  ),
  sepa: (cls: string) => (
    <svg viewBox="0 0 40 40" className={cls} fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="10.5" stroke="#FACC15" strokeWidth="1.6" strokeDasharray="2 3.4" />
      <text
        x="20"
        y="24.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="14"
        fontWeight="700"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        €
      </text>
    </svg>
  ),
};

const TRANSFER_RAIL_ITEMS: TransferRailShowcaseItem[] = [
  {
    id: 'fednow',
    shortLabel: 'FedNow',
    name: 'FedNow Instant Rail',
    category: 'Federal Reserve Real-Time Clearing',
    network: 'FedNow',
    speedLabel: 'Seconds · 24/7',
    availability: 'Includes weekends & holidays',
    whyUseNote:
      'Settles urgent domestic USD transfers immediately with irrevocable finality—ideal for time-sensitive payroll, closing deposits, and emergency family support when traditional banks are closed.',
    feeNote: 'Standard book fee applies',
    etaMs: 1000 * 60,
    logoBg: 'radial-gradient(circle at 30% 25%, #065f46 0%, #064e3b 70%, #022c22 100%)',
    logoRing: 'ring-emerald-500/30 dark:ring-emerald-400/35',
    renderLogo: BankLogoMark.fednow,
  },
  {
    id: 'fedwire',
    shortLabel: 'Fedwire',
    name: 'Fedwire Funds Service',
    category: 'High-Value US Wire Clearing',
    network: 'Fedwire',
    speedLabel: 'Same-day finality',
    availability: 'Business days · Central Bank RTGS',
    whyUseNote:
      'Moves high-value USD payments directly across Federal Reserve bank accounts with legally final, irreversible settlement for property purchases, vendor invoices, and treasury sweeps.',
    feeNote: 'Full wire advice & federal ref included',
    etaMs: 1000 * 60 * 30,
    logoBg: 'radial-gradient(circle at 30% 25%, #1e3a5f 0%, #0f172a 75%, #020617 100%)',
    logoRing: 'ring-slate-400/35 dark:ring-slate-400/30',
    renderLogo: BankLogoMark.fedwire,
  },
  {
    id: 'swift',
    shortLabel: 'SWIFT',
    name: 'SWIFT Global Network',
    category: 'ISO 20022 Cross-Border Wire',
    network: 'SWIFT',
    speedLabel: '1–2 business days',
    availability: '200+ countries & territories',
    whyUseNote:
      'Connects directly to over 11,000 financial institutions worldwide using verified BIC/SWIFT routing and traceable UETR payment references for international suppliers, tuition, and family transfers.',
    feeNote: 'Live FX rate preview before confirmation',
    etaMs: 1000 * 60 * 60 * 24,
    logoBg: 'radial-gradient(circle at 30% 25%, #c2410c 0%, #7c2d12 72%, #431407 100%)',
    logoRing: 'ring-orange-400/35 dark:ring-orange-300/30',
    renderLogo: BankLogoMark.swift,
  },
  {
    id: 'chase',
    shortLabel: 'Chase',
    name: 'JPMorgan Chase Clearing',
    category: 'US Correspondent Bank',
    network: 'FedNow',
    speedLabel: 'Instant · RTP / FedNow',
    availability: 'Consumer & commercial checking',
    whyUseNote:
      'Delivers fast domestic clearing directly to JPMorgan Chase accounts with verified routing numbers, cutting payment delays for everyday household bills and B2B vendor payouts.',
    feeNote: 'Instant confirmation receipt',
    etaMs: 1000 * 60 * 5,
    logoBg: 'radial-gradient(circle at 30% 25%, #1d4ed8 0%, #1e3a8a 72%, #0b1c48 100%)',
    logoRing: 'ring-blue-400/35 dark:ring-blue-300/30',
    renderLogo: BankLogoMark.chase,
  },
  {
    id: 'bofa',
    shortLabel: 'BofA',
    name: 'Bank of America',
    category: 'US Nationwide Clearing Partner',
    network: 'Fedwire',
    speedLabel: 'Same-day / Instant',
    availability: 'Fedwire, ACH & RTP supported',
    whyUseNote:
      'Reaches nationwide Bank of America personal and business accounts with real-time ledger tracking and automated payment confirmation receipts for every disbursement.',
    feeNote: 'Automated audit trail saved',
    etaMs: 1000 * 60 * 15,
    logoBg: 'radial-gradient(circle at 30% 25%, #1e3a8a 0%, #172554 68%, #450a0a 120%)',
    logoRing: 'ring-blue-400/30 dark:ring-blue-300/30',
    renderLogo: BankLogoMark.bofa,
  },
  {
    id: 'citi',
    shortLabel: 'Citi',
    name: 'Citibank Global Clearing',
    category: 'Global Treasury & FX Partner',
    network: 'SWIFT',
    speedLabel: 'Same-day USD · T+1 FX',
    availability: 'Global institutional corridors',
    whyUseNote:
      'Streamlines USD and multi-currency wire payouts across Citibank branches globally—built for clients paying cross-border contractors, overseas accounts, and international invoices.',
    feeNote: 'Transparent FX conversion shown upfront',
    etaMs: 1000 * 60 * 60 * 12,
    logoBg: 'radial-gradient(circle at 30% 25%, #0369a1 0%, #0c4a6e 72%, #082f49 100%)',
    logoRing: 'ring-sky-400/35 dark:ring-sky-300/30',
    renderLogo: BankLogoMark.citi,
  },
  {
    id: 'wellsfargo',
    shortLabel: 'Wells Fargo',
    name: 'Wells Fargo Clearing',
    category: 'Commercial & Retail Wire Hub',
    network: 'Fedwire',
    speedLabel: 'Same-day wire',
    availability: 'US commercial & escrow accounts',
    whyUseNote:
      'Ideal for mortgage settlements, vendor retainers, and commercial operating disbursements into Wells Fargo accounts with full bank-verified clearing advice.',
    feeNote: 'Reference advice issued immediately',
    etaMs: 1000 * 60 * 30,
    logoBg: 'radial-gradient(circle at 30% 25%, #b91c1c 0%, #991b1b 72%, #450a0a 100%)',
    logoRing: 'ring-amber-400/35 dark:ring-amber-300/30',
    renderLogo: BankLogoMark.wellsfargo,
  },
  {
    id: 'hsbc',
    shortLabel: 'HSBC',
    name: 'HSBC International',
    category: 'Asia-Pacific & UK Corridor',
    network: 'SWIFT',
    speedLabel: 'Same-day / Next-day',
    availability: 'UK, HK, SG, UAE & US hubs',
    whyUseNote:
      'Bridges international accounts across London, Hong Kong, Singapore, and New York seamlessly—giving clients dependable cross-border liquidity and documented SWIFT receipts.',
    feeNote: 'Cross-border corridor tracking',
    etaMs: 1000 * 60 * 60 * 18,
    logoBg: 'radial-gradient(circle at 30% 25%, #334155 0%, #1e293b 70%, #090d16 100%)',
    logoRing: 'ring-rose-400/30 dark:ring-rose-300/30',
    renderLogo: BankLogoMark.hsbc,
  },
  {
    id: 'barclays',
    shortLabel: 'Barclays',
    name: 'Barclays UK & Europe',
    category: 'Sterling & Euro Clearing',
    network: 'SWIFT',
    speedLabel: 'Same-day GBP / SWIFT',
    availability: 'UK & European corridors',
    whyUseNote:
      'Simplifies direct payments to UK and European counterparties, universities, and property managers with real-time FX estimates and compliant beneficiary screening.',
    feeNote: 'ISO 20022 structured reference',
    etaMs: 1000 * 60 * 60 * 16,
    logoBg: 'radial-gradient(circle at 30% 25%, #0284c7 0%, #0369a1 72%, #082f49 100%)',
    logoRing: 'ring-sky-400/35 dark:ring-sky-300/30',
    renderLogo: BankLogoMark.barclays,
  },
  {
    id: 'sepa',
    shortLabel: 'SEPA',
    name: 'SEPA Instant (EUR)',
    category: 'European Union Clearing Rail',
    network: 'ACH',
    speedLabel: 'Instant – Same day',
    availability: '36 European SEPA countries',
    whyUseNote:
      'Enables predictable euro-denominated settlement across Europe without correspondent delays—useful for European payroll, suppliers, and multi-currency treasury balancing.',
    feeNote: 'Standard EUR corridor estimate',
    etaMs: 1000 * 60 * 120,
    logoBg: 'radial-gradient(circle at 30% 25%, #1e40af 0%, #1e3a8a 75%, #0b1c48 100%)',
    logoRing: 'ring-yellow-400/35 dark:ring-yellow-300/30',
    renderLogo: BankLogoMark.sepa,
  },
];

function matchRecipientBankMark(bankName: string): ((cls: string) => React.ReactNode) | null {
  const normalized = String(bankName || '').toLowerCase();
  if (normalized.includes('chase') || normalized.includes('jpmorgan')) return BankLogoMark.chase;
  if (normalized.includes('america') || normalized.includes('bofa')) return BankLogoMark.bofa;
  if (normalized.includes('citi')) return BankLogoMark.citi;
  if (normalized.includes('wells')) return BankLogoMark.wellsfargo;
  if (normalized.includes('hsbc')) return BankLogoMark.hsbc;
  if (normalized.includes('barclays')) return BankLogoMark.barclays;
  if (normalized.includes('sepa') || normalized.includes('euro')) return BankLogoMark.sepa;
  if (normalized.includes('fedwire')) return BankLogoMark.fedwire;
  if (normalized.includes('fednow')) return BankLogoMark.fednow;
  return null;
}

const RailMedallion: React.FC<{
  item: TransferRailShowcaseItem;
  sizeClass: string;
  logoClass: string;
  isActive?: boolean;
}> = ({ item, sizeClass, logoClass, isActive = false }) => (
  <div
    className={`${sizeClass} rounded-full flex items-center justify-center relative select-none ring-1 ${item.logoRing} ${
      isActive
        ? 'shadow-[0_12px_28px_rgba(15,23,42,0.22)] dark:shadow-[0_14px_30px_rgba(0,0,0,0.62)]'
        : 'shadow-[0_6px_14px_rgba(15,23,42,0.1)] dark:shadow-[0_6px_16px_rgba(0,0,0,0.45)]'
    }`}
    style={{ background: item.logoBg }}
  >
    {item.renderLogo(logoClass)}
  </div>
);

export const QuickTransfer: React.FC<QuickTransferProps> = ({
  accounts,
  recipients,
  createTransaction,
  onContactSupport,
  isAccountsLoading = false,
}) => {
  const navigate = useNavigate();
  const { formatCurrency, displayCurrency } = useCurrency();
  const systemOptions = useSystemOptions();

  // Orbital showcase state
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [orbitPhase, setOrbitPhase] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [selectedRailId, setSelectedRailId] = useState<string>('fednow');
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const formRef = useRef<HTMLDivElement | null>(null);

  const availableAccounts = useMemo(
    () =>
      accounts.filter(
        (acc) =>
          acc?.status !== 'Suspended' &&
          acc?.status !== 'Pending Verification' &&
          (acc?.balance || 0) > 0
      ),
    [accounts]
  );

  const quickRecipients = useMemo(() => {
    const uniqueRecipients = [SELF_RECIPIENT, ...recipients].reduce((acc, current) => {
      const exists = acc.find((item) => item.id === current.id);
      return exists ? acc : acc.concat([current]);
    }, [] as Recipient[]);
    return uniqueRecipients.slice(0, 6);
  }, [recipients]);

  const [sourceAccountId, setSourceAccountId] = useState(
    availableAccounts[0]?.id || accounts[0]?.id || ''
  );
  const [selectedRecipientId, setSelectedRecipientId] = useState(quickRecipients[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [status, setStatus] = useState<'idle' | 'compliance' | 'verifying' | 'sending' | 'success'>(
    'idle'
  );
  const [error, setError] = useState('');
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [isSuccessSeqOpen, setIsSuccessSeqOpen] = useState(false);
  const [successSeqData, setSuccessSeqData] = useState<TransactionSuccessData | null>(null);

  // Respect prefers-reduced-motion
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
    if (reducedMotion || isPaused || status !== 'idle') {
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
  }, [isPaused, reducedMotion, status]);

  // Spotlight cycle with disappearing / reappearing transition
  useEffect(() => {
    if (isPaused || reducedMotion || status !== 'idle') return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TRANSFER_RAIL_ITEMS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion, status]);

  useEffect(() => {
    if (!accounts || accounts.length === 0) return;
    const matched = accounts.find(
      (acc) =>
        acc.id === sourceAccountId &&
        acc.status !== 'Suspended' &&
        acc.status !== 'Pending Verification'
    );
    const bestFunded =
      [...availableAccounts].sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0))[0] ||
      accounts[0];
    if (
      !matched ||
      ((Number(matched.balance) || 0) <= 0 && bestFunded && (Number(bestFunded.balance) || 0) > 0)
    ) {
      if (bestFunded?.id) {
        setSourceAccountId(bestFunded.id);
      }
    }
  }, [accounts, availableAccounts, sourceAccountId]);

  const activeSpotlight = TRANSFER_RAIL_ITEMS[activeIndex];
  const activeRail =
    TRANSFER_RAIL_ITEMS.find((item) => item.id === selectedRailId) || TRANSFER_RAIL_ITEMS[0];

  const orbitingRails = useMemo(() => {
    const others = TRANSFER_RAIL_ITEMS.filter((_, idx) => idx !== activeIndex);
    return others.map((item, slotIdx) => {
      const originalIndex = TRANSFER_RAIL_ITEMS.findIndex((x) => x.id === item.id);
      const angle = (slotIdx / others.length) * Math.PI * 2 + orbitPhase;
      const x = Math.cos(angle) * 98;
      const y = Math.sin(angle) * 32;
      const depth = (Math.sin(angle) + 1) / 2;
      const scale = 0.62 + depth * 0.36;
      const opacity = depth < 0.16 ? depth * 1.35 : 0.25 + depth * 0.75;
      const blurPx = depth < 0.24 ? (0.24 - depth) * 6.5 : 0;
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

  const sourceAccount =
    accounts.find((acc) => acc.id === sourceAccountId) || availableAccounts[0] || accounts[0];
  const selectedRecipient =
    quickRecipients.find((rec) => rec.id === selectedRecipientId) || quickRecipients[0];

  const numericAmount = parseFloat(amount.replace(/,/g, '')) || 0;
  const targetCurrency = selectedRecipient?.country?.currency || 'USD';
  const exchangeRate = selectedRecipient ? EXCHANGE_RATES[targetCurrency] || 1 : 1;
  const receiveAmount = numericAmount * exchangeRate;
  const totalCost = numericAmount > 0 ? numericAmount + STANDARD_FEE : 0;
  const effectiveNetwork: RailNetworkId =
    targetCurrency !== 'USD' ? 'SWIFT' : activeRail.network;

  const PRESET_AMOUNTS = ['250', '1000', '2500', '5000'];

  const alternateFundedAccount = useMemo(
    () =>
      availableAccounts.find(
        (acc) => acc.id !== sourceAccount?.id && (Number(acc.balance) || 0) >= totalCost
      ),
    [availableAccounts, sourceAccount, totalCost]
  );

  const amountError = useMemo(() => {
    if (numericAmount <= 0 && amount.trim() !== '') return 'Enter a valid amount';
    if (!sourceAccount) return 'Select a funding account';
    if (totalCost > (sourceAccount?.balance || 0)) return 'Insufficient available balance';
    return null;
  }, [numericAmount, amount, sourceAccount, totalCost]);

  const isAmountInvalid = amountError !== null || numericAmount <= 0;

  const handleUseSpotlightRail = (item: TransferRailShowcaseItem) => {
    Haptics.selection();
    setSelectedRailId(item.id);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleSendClick = () => {
    if (isAmountInvalid || !selectedRecipient || !sourceAccount) return;
    setStatus('compliance');
  };

  const handleComplianceVerified = () => {
    setStatus('verifying');
    setError('');
  };

  const executeQuickTransfer = async () => {
    setStatus('sending');
    setError('');

    const transferDesc = memo.trim()
      ? `${activeRail.shortLabel} · ${memo.trim()} (${selectedRecipient!.nickname || selectedRecipient!.fullName})`
      : `${effectiveNetwork} transfer to ${selectedRecipient!.nickname || selectedRecipient!.fullName}`;

    setTimeout(async () => {
      const newTransaction = await createTransaction({
        accountId: sourceAccount!.id,
        recipient: selectedRecipient!,
        sendAmount: numericAmount,
        receiveAmount,
        receiveCurrency: targetCurrency,
        fee: STANDARD_FEE,
        exchangeRate,
        originalInputAmount: numericAmount,
        originalInputCurrencyCode: 'USD',
        description: transferDesc,
        purpose: memo.trim() || `${activeRail.name} Transfer`,
        estimatedArrival: new Date(Date.now() + activeRail.etaMs),
      });

      if (newTransaction) {
        Haptics.medium().catch(() => {});
        setStatus('success');
        const animData: TransactionSuccessData = {
          amount: numericAmount,
          currency: displayCurrency,
          targetCurrency,
          receiveAmount,
          exchangeRate,
          sourceAccountName: sourceAccount?.nickname || sourceAccount?.type || 'Checking Account',
          sourceAccountType: sourceAccount?.type || 'Checking',
          sourceAccountNumber: `•••• ${sourceAccount?.accountNumber ? sourceAccount.accountNumber.slice(-4) : '4821'}`,
          sourceInitialBalance: sourceAccount?.balance || 25000,
          recipientName: selectedRecipient?.fullName || 'Recipient',
          recipientBank: selectedRecipient?.bankName || activeRail.name,
          recipientAccountNumber: `•••• ${selectedRecipient?.accountNumber ? selectedRecipient.accountNumber.slice(-4) : '9102'}`,
          recipientInitialBalance: 3200,
          referenceId:
            newTransaction.id || `TX-${Math.floor(10000000 + Math.random() * 90000000)}`,
          network: effectiveNetwork === 'SWIFT' ? 'SWIFT' : 'FedNow',
        };
        setSuccessSeqData(animData);
        setIsSuccessSeqOpen(true);

        setTimeout(() => {
          setStatus('idle');
          setAmount('');
          setMemo('');
        }, 3000);
      } else {
        setError('Transfer could not be completed. Please try again.');
        setStatus('idle');
      }
    }, 1400);
  };

  return (
    <section
      id="quick-transfer-container"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="h-full flex flex-col pt-5 pb-4 border-t border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
    >
      {status === 'compliance' && (
        <ComplianceHaltModal
          isOpen={true}
          amount={numericAmount}
          onVerified={handleComplianceVerified}
          onCancel={() => setStatus('idle')}
          onContactSupport={onContactSupport || (() => {})}
        />
      )}

      {/* Minimal Frameless Header */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            Instant Book &amp; Wire Transfer
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Direct settlement via FedNow, Fedwire, SWIFT, and major clearing banks
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs shrink-0">
          <button
            type="button"
            onClick={() => navigate('/recipients')}
            className="text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Beneficiaries
          </button>
          <button
            type="button"
            onClick={() => navigate('/wire-transfer')}
            className="inline-flex items-center gap-1 font-medium text-slate-900 dark:text-white hover:opacity-75 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <span>Wire Desk</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Frameless Real Banking Logos Orbit + Popped-Out Chat Note */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-[248px_1fr] items-center gap-5">
        {/* Orbiting Bank & Clearing Rail Logos */}
        <div className="relative h-[122px] w-full max-w-[248px] mx-auto flex items-center justify-center shrink-0">
          <div
            aria-hidden="true"
            className="absolute w-[198px] h-[66px] rounded-[50%] border border-slate-300/60 dark:border-white/10 pointer-events-none"
          />

          {orbitingRails.map(({ item, originalIndex, x, y, scale, opacity, blurPx, zIndex }) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveIndex(originalIndex);
                setSelectedRailId(item.id);
              }}
              aria-label={`Inspect ${item.name}`}
              title={item.name}
              className="absolute left-1/2 top-1/2 -ml-4 -mt-4 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              style={{
                transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                opacity: Number(opacity.toFixed(3)),
                filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none',
                zIndex,
                transition: reducedMotion ? 'opacity 0.2s ease' : undefined,
              }}
            >
              <RailMedallion item={item} sizeClass="w-8 h-8" logoClass="w-5 h-5" />
            </button>
          ))}

          {/* Disappearing / Reappearing Center Spotlight */}
          <div className="relative z-30">
            <AnimatePresence mode="wait">
              <motion.button
                key={activeSpotlight.id}
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev + 1) % TRANSFER_RAIL_ITEMS.length)
                }
                aria-label={`${activeSpotlight.name} — click for next clearing rail`}
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.62, rotate: -14, filter: 'blur(5px)' }
                }
                animate={{ opacity: 1, scale: 1, rotate: 0, filter: 'blur(0px)' }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.58, rotate: 14, filter: 'blur(5px)' }
                }
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-full focus:outline-none cursor-pointer"
              >
                <RailMedallion
                  item={activeSpotlight}
                  sizeClass="w-14 h-14"
                  logoClass="w-8 h-8"
                  isActive
                />
              </motion.button>
            </AnimatePresence>
          </div>
        </div>

        {/* Tiny Floating Chat Note Explaining Why Customers Use This Rail/Bank */}
        <div className="min-w-0 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSpotlight.id}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 5, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.985 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/45 px-4 py-3"
            >
              <span
                aria-hidden="true"
                className="hidden md:block absolute -left-[5px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 border-l border-b border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0f141e]"
              />

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {activeSpotlight.name}
                </span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                  {activeSpotlight.speedLabel}
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
                {activeSpotlight.whyUseNote}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeSpotlight.category}
                  <span aria-hidden="true"> · </span>
                  {activeSpotlight.availability}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono">
                    {activeIndex + 1}/{TRANSFER_RAIL_ITEMS.length}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => handleUseSpotlightRail(activeSpotlight)}
                  className="text-xs font-semibold text-slate-900 dark:text-white hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  Use {activeSpotlight.shortLabel} →
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Minimal Underline Rail Selector Strip */}
      <div className="mt-4 flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-slate-200/80 dark:border-slate-800/80">
        {TRANSFER_RAIL_ITEMS.map((item, idx) => {
          const isSpotlight = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                setSelectedRailId(item.id);
              }}
              className={`pb-2 text-xs whitespace-nowrap shrink-0 border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                isSpotlight
                  ? 'border-slate-900 dark:border-white text-slate-950 dark:text-white font-semibold'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Frameless Live Transfer Composer */}
      <div ref={formRef} className="flex-grow flex flex-col pt-5 space-y-4">
        {isAccountsLoading ? (
          <div
            role="status"
            aria-label="Loading quick transfer"
            className="flex-grow flex flex-col justify-between space-y-4 animate-pulse py-2"
          >
            <div className="flex gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-14 h-12 rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
              ))}
            </div>
            <div className="h-12 w-full rounded-lg bg-slate-200/70 dark:bg-slate-800/70" />
            <div className="h-11 w-full rounded-lg bg-slate-200/70 dark:bg-slate-800/70" />
            <div className="h-11 w-full rounded-lg bg-slate-200/70 dark:bg-slate-800/70 mt-auto" />
          </div>
        ) : status === 'success' ? (
          <div className="flex-grow flex flex-col items-center justify-center text-center py-4 space-y-4">
            <CurrencyFlightTransferVisual
              senderName={sourceAccount?.nickname || sourceAccount?.type || 'Source Account'}
              senderMask={
                sourceAccount?.accountNumber
                  ? `•••• ${sourceAccount.accountNumber.slice(-4)}`
                  : undefined
              }
              senderCurrency={displayCurrency}
              receiverName={selectedRecipient?.fullName || 'Recipient'}
              receiverBank={selectedRecipient?.bankName || activeRail.name}
              receiverMask={
                selectedRecipient?.accountNumber
                  ? `•••• ${selectedRecipient.accountNumber.slice(-4)}`
                  : undefined
              }
              receiverCurrency={targetCurrency}
              amount={numericAmount}
              receiveAmount={receiveAmount}
              exchangeRate={exchangeRate}
              rail={effectiveNetwork === 'SWIFT' ? 'SWIFT Global Corridor' : `${activeRail.name}`}
              status="completed"
              variant="compact"
              className="w-full text-left"
            />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Transfer dispatched
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-sm">
                <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(numericAmount)}
                </span>{' '}
                routed via {activeRail.name} to{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedRecipient?.fullName}
                </span>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatus('idle');
                setAmount('');
                setMemo('');
              }}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              Send another transfer
            </button>
          </div>
        ) : status === 'sending' ? (
          <div className="flex-grow flex flex-col items-center justify-center py-4 space-y-3">
            <CurrencyFlightTransferVisual
              senderName={sourceAccount?.nickname || sourceAccount?.type || 'Source Account'}
              senderMask={
                sourceAccount?.accountNumber
                  ? `•••• ${sourceAccount.accountNumber.slice(-4)}`
                  : undefined
              }
              senderCurrency={displayCurrency}
              receiverName={selectedRecipient?.fullName || 'Recipient'}
              receiverBank={selectedRecipient?.bankName || activeRail.name}
              receiverMask={
                selectedRecipient?.accountNumber
                  ? `•••• ${selectedRecipient.accountNumber.slice(-4)}`
                  : undefined
              }
              receiverCurrency={targetCurrency}
              amount={numericAmount}
              receiveAmount={receiveAmount}
              exchangeRate={exchangeRate}
              rail={effectiveNetwork === 'SWIFT' ? 'SWIFT Global Corridor' : activeRail.name}
              status="sending"
              variant="compact"
              className="w-full"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Transmitting settlement instructions via {activeRail.name}...
            </p>
          </div>
        ) : status === 'verifying' ? (
          <div className="flex-grow flex items-center justify-center -mx-2">
            <RealTimePaymentVerification
              amount={numericAmount}
              currency={targetCurrency}
              recipientName={selectedRecipient?.fullName || ''}
              complianceFee={
                numericAmount *
                ((systemOptions?.complianceFeeRate !== undefined
                  ? systemOptions.complianceFeeRate
                  : 17) /
                  100)
              }
              networkFee={STANDARD_FEE}
              accountBalance={sourceAccount?.balance || 0}
              onVerificationComplete={(success) => {
                if (success) {
                  executeQuickTransfer();
                } else {
                  setError('Verification cancelled');
                  setStatus('idle');
                }
              }}
            />
          </div>
        ) : (
          <>
            {/* Beneficiary Row (Inline Vector Bank Marks) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">Recipient</span>
                {selectedRecipient && (
                  <span className="text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
                    {selectedRecipient.bankName} · {targetCurrency}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
                {quickRecipients.map((recipient) => {
                  const isSelected = recipient.id === selectedRecipient?.id;
                  const customBankMark = matchRecipientBankMark(recipient.bankName);
                  const matchedBankMeta = customBankMark
                    ? TRANSFER_RAIL_ITEMS.find((r) =>
                        recipient.bankName.toLowerCase().includes(r.shortLabel.toLowerCase()) ||
                        (r.id === 'chase' && recipient.bankName.toLowerCase().includes('jpmorgan')) ||
                        (r.id === 'bofa' && recipient.bankName.toLowerCase().includes('america')) ||
                        (r.id === 'wellsfargo' && recipient.bankName.toLowerCase().includes('wells'))
                      )
                    : undefined;
                  return (
                    <button
                      key={recipient.id}
                      type="button"
                      onClick={() => {
                        Haptics.selection();
                        setSelectedRecipientId(recipient.id);
                      }}
                      aria-label={`Select ${recipient.fullName}`}
                      aria-pressed={isSelected}
                      className="group flex flex-col items-center gap-1.5 min-w-[60px] shrink-0 cursor-pointer focus:outline-none"
                    >
                      <div
                        className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-150 ${
                          matchedBankMeta
                            ? isSelected
                              ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-slate-950 shadow-sm'
                              : 'ring-1 ring-slate-200 dark:ring-white/15 opacity-90 group-hover:opacity-100'
                            : isSelected
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 ring-2 ring-slate-900/20 dark:ring-white/30'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                        style={matchedBankMeta ? { background: matchedBankMeta.logoBg } : undefined}
                      >
                        {recipient.id === SELF_RECIPIENT.id ? (
                          <UserCircle className="w-5 h-5" />
                        ) : matchedBankMeta ? (
                          matchedBankMeta.renderLogo('w-6 h-6')
                        ) : (
                          <Building2 className="w-5 h-5" />
                        )}
                        {isSelected && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center ring-2 ring-white dark:ring-slate-950">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] truncate max-w-[64px] ${
                          isSelected
                            ? 'font-semibold text-slate-950 dark:text-white'
                            : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200'
                        }`}
                      >
                        {recipient.nickname?.split(' ')[0] || recipient.fullName.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => navigate('/recipients/add')}
                  className="flex flex-col items-center gap-1.5 min-w-[60px] shrink-0 cursor-pointer group focus:outline-none"
                  aria-label="Add beneficiary"
                >
                  <div className="w-11 h-11 rounded-full border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:border-slate-500 dark:group-hover:border-slate-500 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                    <Plus className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white">
                    Add
                  </span>
                </button>
              </div>
            </div>

            {/* Clean Two-Column Hairline Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Amount */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="qt-amount" className="font-medium text-slate-700 dark:text-slate-300">
                    Amount (USD)
                  </label>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Fee {formatCurrency(STANDARD_FEE)}
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 text-xl font-medium text-slate-400 pointer-events-none">
                    $
                  </span>
                  <input
                    id="qt-amount"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setError('');
                      Haptics.selection();
                    }}
                    placeholder="0.00"
                    className="w-full bg-transparent border-b border-slate-300 dark:border-slate-700 py-2 pl-5 pr-2 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none focus:border-slate-900 dark:focus:border-white transition-colors"
                  />
                </div>
                <div className="flex items-center gap-3 pt-1">
                  {PRESET_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        Haptics.tap();
                        setAmount(preset);
                        setError('');
                      }}
                      className={`text-[11px] tabular-nums transition-colors cursor-pointer ${
                        numericAmount === Number(preset)
                          ? 'font-semibold text-slate-950 dark:text-white underline underline-offset-4'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      ${Number(preset).toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Funding Account Dropdown */}
              <div className="space-y-1.5 relative">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  From account
                </label>
                <button
                  type="button"
                  onClick={() => {
                    Haptics.tap();
                    setShowAccountDropdown((prev) => !prev);
                  }}
                  className="w-full flex items-center justify-between gap-2 border-b border-slate-300 dark:border-slate-700 py-2.5 text-left hover:border-slate-500 dark:hover:border-slate-500 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Wallet className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {sourceAccount?.nickname || sourceAccount?.type || 'Select account'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {sourceAccount ? formatCurrency(sourceAccount.balance || 0) : '—'} available
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      showAccountDropdown ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showAccountDropdown && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-30">
                    {availableAccounts.length === 0 ? (
                      <p className="p-3 text-xs text-slate-500 dark:text-slate-400">
                        No funded accounts available.
                      </p>
                    ) : (
                      availableAccounts.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            Haptics.selection();
                            setSourceAccountId(acc.id);
                            setShowAccountDropdown(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-900 border-b border-slate-100 dark:border-slate-800/80 last:border-0 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {acc.nickname || acc.type}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatCurrency(acc.balance || 0)}
                            </p>
                          </div>
                          {acc.id === sourceAccount?.id && (
                            <Check className="w-3.5 h-3.5 text-slate-900 dark:text-white shrink-0" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Optional Reference Memo + Live FX / Error Readout */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                maxLength={80}
                placeholder={`Reference note (routed via ${activeRail.shortLabel})`}
                aria-label="Transfer reference note"
                className="flex-1 bg-transparent border-b border-slate-200 dark:border-slate-800 py-1.5 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-500"
              />
              {numericAmount > 0 && targetCurrency !== 'USD' && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                  Est. {receiveAmount.toLocaleString('en-US', { maximumFractionDigits: 2 })}{' '}
                  {targetCurrency} @ {exchangeRate.toFixed(4)}
                </span>
              )}
            </div>

            {(amountError || error) && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-400">
                <span>{error || amountError}</span>
                {amountError === 'Insufficient available balance' && alternateFundedAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      Haptics.selection();
                      setSourceAccountId(alternateFundedAccount.id);
                    }}
                    className="font-semibold underline underline-offset-4 text-slate-900 dark:text-white cursor-pointer"
                  >
                    Switch to {alternateFundedAccount.nickname || alternateFundedAccount.type} (
                    {formatCurrency(alternateFundedAccount.balance)})
                  </button>
                )}
              </div>
            )}

            {/* Single Calm Primary CTA */}
            <div className="mt-auto pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                Clearing via <span className="font-medium text-slate-700 dark:text-slate-200">{activeRail.name}</span>
                <span aria-hidden="true"> · </span>
                {activeRail.speedLabel}
              </p>

              <button
                type="button"
                onClick={async () => {
                  await Haptics.heavy();
                  handleSendClick();
                }}
                disabled={isAmountInvalid}
                className={`h-11 px-5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap tabular-nums ${
                  isAmountInvalid
                    ? 'bg-slate-200/80 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    : 'bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 cursor-pointer'
                }`}
              >
                <span>
                  Authorize {activeRail.shortLabel}
                  {numericAmount > 0 ? ` · ${formatCurrency(numericAmount)}` : ''}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}
      </div>

      {successSeqData && (
        <TransactionSuccessAnimation
          isOpen={isSuccessSeqOpen}
          data={successSeqData}
          onClose={() => setIsSuccessSeqOpen(false)}
        />
      )}
    </section>
  );
};
