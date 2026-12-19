import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Landmark,
  ShieldCheck,
  TrendingUp,
  FileText,
  ReceiptText,
  ArrowUpRight,
  Copy,
  Check,
  Eye,
  EyeOff,
  Wallet,
  Globe,
  RefreshCw,
  QrCode,
  Camera,
  Coins,
  Building2,
  Sparkles,
  CreditCard,
  Gift,
  Award,
  Dice5,
  Headphones,
  Printer,
  ShoppingBag,
  Zap,
  PhoneCall,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Download,
  Share2,
  Lock,
  ChevronRight,
  Star,
  Flame,
  CheckCircle,
  X
} from "lucide-react";
import { usePrefersReducedMotion } from "./BannerBackdropEngine";
import { OfficialAssetBadge } from "./OfficialAssetBadge";
import financialSkylineBg from "../src/assets/images/fpb_headquarters_facade_1797031912169.jpg";
import privateBankVaultBg from "../src/assets/images/fpb_vault_door_emblem_1797031910943.jpg";
import treasuryMarbleBg from "../src/assets/images/fpb_marble_lobby_plaque_1797031909831.jpg";
import vaultBlurBg from "../src/assets/images/fpb_brass_plaque_seal_1797031912168.jpg";
import {
  Account,
  UserProfile,
  AccountType,
  CryptoAsset,
  TransactionStatus,
} from "../types";
import { useCurrency } from "../contexts/CurrencyContext";
import { useTheme } from "../contexts/ThemeContext";

const NET_WORTH_CENTER_BACKGROUNDS: string[] = [
  financialSkylineBg,
  treasuryMarbleBg,
  privateBankVaultBg,
  vaultBlurBg,
];
import { AnimatedCounter } from "./AnimatedCounter";
import { VerifiedBadgeIcon, BrandLogo, getBankIcon } from "./Icons";
import { getFlagUrl } from "../utils/flags";
import {
  US_CORRESPONDENT_BANKS,
  CorrespondentBankDetails,
  LetterheadModal,
  CustomerServiceModal,
  ChristmasPresentsModal,
  StaffAwardsModal,
  BettingCorridorModal,
} from "./NetWorthBankFeaturesModals";

export interface NetWorthCenterProps {
  userProfile: UserProfile;
  totalNetWorth: number;
  portfolioChange24h?: number;
  displayCurrency?: string;
  isVisible: boolean;
  onToggle: () => void;
  onOpenCurrencyConverter?: () => void;
  accounts: Account[];
  onUpdateAccount?: (id: string, updates: Partial<Account>) => void;
  onOpenSendMoneyFlow?: (mode?: any) => void;
  onOpenReceive?: () => void;
  btcBalance?: number;
  cryptoAssets?: CryptoAsset[];
  isAccountsLoading?: boolean;
  onOpenScanReceipt?: () => void;
  onOpenQrPay?: () => void;
  onAddTransaction?: (transaction: any) => void;
}

export const NetWorthCenter: React.FC<NetWorthCenterProps> = ({
  userProfile,
  totalNetWorth,
  portfolioChange24h = 2.45,
  isVisible,
  onToggle,
  onOpenCurrencyConverter,
  accounts,
  onUpdateAccount,
  onOpenSendMoneyFlow,
  btcBalance = 5.0397,
  isAccountsLoading = false,
  onOpenScanReceipt,
  onOpenQrPay,
  onAddTransaction,
}) => {
  const {
    formatCurrency,
    displayCurrency: currentCurrency,
    setDisplayCurrency,
    rates,
  } = useCurrency();
  const { ultraModernBankFeatures } = useTheme();
  const parsedYield = parseFloat(String(ultraModernBankFeatures?.sovereignYieldApy ?? "5.25"));
  const activeYieldApy = Number.isFinite(parsedYield) && parsedYield > 0 ? parsedYield : 5.25;
  const activeYieldRate = activeYieldApy / 100;
  const fdicSweepLimitM =
    Number(ultraModernBankFeatures?.fdicCoverageLimitMillions) || 25;
  const showAlphabeticalMonograms =
    ultraModernBankFeatures?.showAlphabeticalBadges !== false;

  const [now, setNow] = useState(new Date());
  const [selectedAccIndex, setSelectedAccIndex] = useState(0);
  const [selectedBankId, setSelectedBankId] = useState<string>("jpm");
  const [showAccountNum, setShowAccountNum] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);

  // Automated Liquidity Sweep State
  const [isSweepRunning, setIsSweepRunning] = useState(false);

  // Real-Time Correspondent Banking Operational States
  const [bettingBalance, setBettingBalance] = useState<number>(12450.00);
  const [hasClaimedChristmasPresent, setHasClaimedChristmasPresent] = useState<boolean>(false);

  // Modals
  const [isWireModalOpen, setIsWireModalOpen] = useState(false);
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);
  const [isLetterheadModalOpen, setIsLetterheadModalOpen] = useState(false);
  const [isCustomerServiceModalOpen, setIsCustomerServiceModalOpen] = useState(false);
  const [isChristmasPresentsModalOpen, setIsChristmasPresentsModalOpen] = useState(false);
  const [isStaffAwardsModalOpen, setIsStaffAwardsModalOpen] = useState(false);
  const [isBettingModalOpen, setIsBettingModalOpen] = useState(false);

  // Realistic Audio Chime (Web Audio API)
  const playCardChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // AudioContext unavailable
    }
  };

  const handleUnwrapChristmasPresent = () => {
    if (hasClaimedChristmasPresent) {
      showNotice("Annual Christmas Gift Box already claimed for this holiday season.");
      return;
    }
    const giftBonus = 500;
    const checkingAcc = accounts.find((a) => a.type === AccountType.CHECKING) || activeAccount;
    if (checkingAcc && onUpdateAccount) {
      onUpdateAccount(checkingAcc.id, { balance: (checkingAcc.balance || 0) + giftBonus });
    }

    playCardChime();
    setHasClaimedChristmasPresent(true);

    if (onAddTransaction) {
      onAddTransaction({
        id: `gift_${Date.now()}`,
        sender: "First Pacific Sovereign Banking Trust",
        recipient: {
          id: "client_self",
          fullName: userProfile.name,
          bankName: "First Pacific Private Bank",
          accountNumber: `•••• ${checkingAcc?.accountNumber.slice(-4) || '3811'}`,
          country: { name: 'United States', code: 'US', currency: 'USD' }
        },
        sendAmount: giftBonus,
        receiveAmount: giftBonus,
        fee: 0,
        exchangeRate: 1,
        date: new Date().toISOString(),
        status: TransactionStatus.COMPLETED,
        description: "Annual Sovereign Christmas Client Present & Holiday Bonus",
        category: "Rewards"
      });
    }

    showNotice(`🎄 Merry Christmas! $${giftBonus}.00 Holiday Present credited directly to your Operating Checking balance.`);
  };

  const handleDepositToBetting = (amt: number) => {
    if (activeAccount.balance < amt) {
      showNotice(`Insufficient balance in ${activeAccount.nickname || activeAccount.type} to fund betting corridor.`);
      return;
    }
    const nextBalance = activeAccount.balance - amt;
    if (onUpdateAccount) {
      onUpdateAccount(activeAccount.id, { balance: nextBalance });
    }
    setBettingBalance((prev) => prev + amt);
    playCardChime();

    if (onAddTransaction) {
      onAddTransaction({
        id: `bet_dep_${Date.now()}`,
        sender: userProfile.name,
        recipient: {
          id: "sportsbook_corridor",
          fullName: "DraftKings & Sovereign Sportsbook Liquidity",
          bankName: activeCorrespondent.name,
          accountNumber: `•••• 7701`,
          country: { name: 'United States', code: 'US', currency: 'USD' }
        },
        sendAmount: amt,
        receiveAmount: amt,
        fee: 0,
        exchangeRate: 1,
        date: new Date().toISOString(),
        status: TransactionStatus.COMPLETED,
        description: `Regulated Gaming & Sports Liquidity Funding · $${amt.toFixed(2)}`,
        category: "Entertainment"
      });
    }
    showNotice(`Deducted $${amt.toFixed(2)} from Checking into Regulated Sportsbook Wallet.`);
  };

  const handleWithdrawFromBetting = (amt: number) => {
    if (bettingBalance < amt) {
      showNotice(`Insufficient betting wallet balance ($${bettingBalance.toFixed(2)}).`);
      return;
    }
    setBettingBalance((prev) => prev - amt);
    const nextBalance = activeAccount.balance + amt;
    if (onUpdateAccount) {
      onUpdateAccount(activeAccount.id, { balance: nextBalance });
    }
    playCardChime();

    if (onAddTransaction) {
      onAddTransaction({
        id: `bet_payout_${Date.now()}`,
        sender: "DraftKings & Sovereign Sportsbook Settlement",
        recipient: {
          id: "client_self",
          fullName: userProfile.name,
          bankName: activeCorrespondent.name,
          accountNumber: `•••• ${activeAccount.accountNumber.slice(-4)}`,
          country: { name: 'United States', code: 'US', currency: 'USD' }
        },
        sendAmount: amt,
        receiveAmount: amt,
        fee: 0,
        exchangeRate: 1,
        date: new Date().toISOString(),
        status: TransactionStatus.COMPLETED,
        description: `Sports Betting Corridor Payout Settlement · $${amt.toFixed(2)}`,
        category: "Income"
      });
    }
    showNotice(`Settled $${amt.toFixed(2)} betting winnings directly into your Checking Account.`);
  };

  const quickCurrencies = useMemo(
    () => [
      { code: "USD", symbol: "$", label: "USD", countryCode: "us", name: "US Dollar" },
      { code: "EUR", symbol: "€", label: "EUR", countryCode: "eu", name: "Euro" },
      { code: "GBP", symbol: "£", label: "GBP", countryCode: "gb", name: "British Pound" },
      { code: "JPY", symbol: "¥", label: "JPY", countryCode: "jp", name: "Japanese Yen" },
    ],
    []
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const showNotice = (msg: string) => {
    setLocalNotice(msg);
    setTimeout(() => setLocalNotice(null), 3500);
  };

  const activeCorrespondent = useMemo(
    () =>
      US_CORRESPONDENT_BANKS.find((b) => b.id === selectedBankId) ||
      US_CORRESPONDENT_BANKS[3],
    [selectedBankId]
  );

  // Active account resolution
  const activeAccount = accounts[selectedAccIndex] ||
    accounts[0] || {
      id: "acc_checking",
      type: AccountType.CHECKING,
      accountNumber: "**** 3811",
      fullAccountNumber: "98402913811",
      routingNumber: activeCorrespondent.abaRouting,
      swiftBic: activeCorrespondent.swiftBic,
      balance: totalNetWorth * 0.45,
      features: ["FedNow Instant", "ACH Priority", "Direct Fedwire"],
    };

  const fullAccNum =
    activeAccount.fullAccountNumber ||
    activeAccount.accountNumber ||
    "98402913811";
  const maskedAccNum = `•••• ${String(activeAccount.accountNumber).slice(-4)}`;
  const routingNum = activeCorrespondent.abaRouting;
  const swiftBic = activeCorrespondent.swiftBic;

  // Deterministic Reconciled Balance Categorization
  const checkingBalance = useMemo(() => {
    if (!accounts || accounts.length === 0) return totalNetWorth * 0.45;
    return accounts
      .filter(
        (a) =>
          a.type === AccountType.CHECKING || a.type === AccountType.BUSINESS
      )
      .reduce((sum, a) => sum + (a.balance || 0), 0);
  }, [accounts, totalNetWorth]);

  const savingsBalance = useMemo(() => {
    if (!accounts || accounts.length === 0) return totalNetWorth * 0.35;
    return accounts
      .filter(
        (a) =>
          a.type === AccountType.SAVINGS ||
          a.type === AccountType.GLOBAL_MULTI_CURRENCY
      )
      .reduce((sum, a) => sum + (a.balance || 0), 0);
  }, [accounts, totalNetWorth]);

  const externalLinkedBalance = useMemo(() => {
    if (!accounts || accounts.length === 0) return 0;
    return accounts
      .filter(
        (a) =>
          a.type !== AccountType.CHECKING &&
          a.type !== AccountType.BUSINESS &&
          a.type !== AccountType.SAVINGS &&
          a.type !== AccountType.GLOBAL_MULTI_CURRENCY
      )
      .reduce((sum, a) => sum + (a.balance || 0), 0);
  }, [accounts]);

  const totalAccountsBalance =
    checkingBalance + savingsBalance + externalLinkedBalance;

  const cryptoHoldingsUsd = useMemo(() => {
    if (totalNetWorth > totalAccountsBalance) {
      return parseFloat((totalNetWorth - totalAccountsBalance).toFixed(2));
    }
    return 0;
  }, [totalNetWorth, totalAccountsBalance]);

  const custodialAndExternalUsd = cryptoHoldingsUsd + externalLinkedBalance;

  const safeNetWorthBase = Math.max(
    1,
    checkingBalance + savingsBalance + custodialAndExternalUsd
  );
  const checkingPct = Math.round((checkingBalance / safeNetWorthBase) * 100);
  const savingsPct = Math.round((savingsBalance / safeNetWorthBase) * 100);
  const custodialPct = Math.max(0, 100 - checkingPct - savingsPct);

  const handleCopy = (key: string, text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showNotice(`${label} (${text}) copied to clipboard.`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Real One-Click Excess Liquidity Sweep
  const handleExecuteSweep = async () => {
    const checkingAcc = accounts.find((a) => a.type === AccountType.CHECKING);
    const savingsAcc = accounts.find((a) => a.type === AccountType.SAVINGS);
    const sweepBuffer = 25000;

    if (!checkingAcc || !savingsAcc) {
      showNotice(
        "Both Checking and High-Yield Reserve accounts are required for an automated sweep."
      );
      return;
    }

    if (checkingAcc.balance <= sweepBuffer) {
      showNotice(
        `Operating balance (${formatCurrency(
          checkingAcc.balance
        )}) is already within the ${formatCurrency(sweepBuffer)} target buffer.`
      );
      return;
    }

    const sweepAmount = checkingAcc.balance - sweepBuffer;
    setIsSweepRunning(true);

    await new Promise((resolve) => setTimeout(resolve, 900));

    if (onUpdateAccount) {
      onUpdateAccount(checkingAcc.id, {
        balance: checkingAcc.balance - sweepAmount,
      });
      onUpdateAccount(savingsAcc.id, {
        balance: savingsAcc.balance + sweepAmount,
      });
    }

    if (onAddTransaction) {
      onAddTransaction({
        id: `sweep_${Date.now()}`,
        accountId: checkingAcc.id,
        type: "debit",
        sendAmount: sweepAmount,
        receiveAmount: sweepAmount,
        receiveCurrency: "USD",
        fee: 0,
        exchangeRate: 1,
        estimatedArrival: new Date(),
        description: `Automated Treasury Sweep via ${activeCorrespondent.name} (${activeYieldApy.toFixed(2)}% APY)`,
        status: "COMPLETED",
        recipient: {
          id: savingsAcc.id,
          fullName: "Treasury Yield Reserve",
          accountNumber: savingsAcc.accountNumber,
          bankName: activeCorrespondent.name,
          isFavorite: true,
          country: {
            code: "US",
            name: "United States",
            currency: "USD",
            symbol: "$",
          },
        },
      });
    }

    setIsSweepRunning(false);
    showNotice(
      `Swept ${formatCurrency(sweepAmount)} to ${activeYieldApy.toFixed(2)}% APY Reserve via ${
        activeCorrespondent.name
      }.`
    );
  };

  const getGreeting = () => {
    const hour = now.getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const { isDark } = useTheme();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [heroBgIndex, setHeroBgIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || NET_WORTH_CENTER_BACKGROUNDS.length <= 1) return;
    const timer = setInterval(() => {
      setHeroBgIndex((prev) => (prev + 1) % NET_WORTH_CENTER_BACKGROUNDS.length);
    }, 9500);
    return () => clearInterval(timer);
  }, [prefersReducedMotion]);

  const activeHeroBg =
    NET_WORTH_CENTER_BACKGROUNDS[heroBgIndex % NET_WORTH_CENTER_BACKGROUNDS.length];

  return (
    <>
      <div className="bank-widget-card bank-frame-premium relative h-full flex flex-col justify-between overflow-hidden text-slate-900 dark:text-white p-6 sm:p-7 font-sans rounded-3xl bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 shadow-widget">
        {/* Subtle Institutional Photography Backdrop */}
        <div
          data-native-theme="true"
          aria-hidden="true"
          className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none"
        >
          <AnimatePresence mode="sync" initial={false}>
            <motion.img
              key={`nwc-bg-${heroBgIndex}`}
              src={activeHeroBg}
              alt=""
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{
                opacity: isDark ? 0.36 : 0.28,
                scale: prefersReducedMotion ? 1.02 : 1.08,
              }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 1.3, ease: [0.22, 1, 0.36, 1] },
                scale: { duration: 10.5, ease: "easeInOut" },
              }}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          </AnimatePresence>
          <div
            className={`absolute inset-0 transition-colors duration-500 ${
              isDark
                ? "bg-gradient-to-br from-[#0B0F19]/90 via-[#0B0F19]/75 to-[#060911]/90"
                : "bg-gradient-to-br from-white/90 via-white/78 to-slate-100/88"
            }`}
          />
        </div>
        {/* Inline Toast Notification */}
        <AnimatePresence>
          {localNotice && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-white dark:bg-slate-900/95 border border-amber-500/40 text-amber-800 dark:text-amber-200 text-xs font-medium shadow-xl backdrop-blur-md flex items-center gap-2"
            >
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{localNotice}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 1. TOP EXECUTIVE BAR: Client Profile & Alphabetical US Correspondent Banks */}
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <img
                src={userProfile.profilePictureUrl}
                alt={userProfile.name}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-xl border border-amber-500/40 dark:border-amber-400/40 object-cover shadow-md"
              />
              <div className="absolute -bottom-0.5 -right-0.5 bg-emerald-500 border-2 border-white dark:border-[#0B0F19] rounded-full w-3 h-3" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="text-slate-700 dark:text-slate-200 font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                  FDIC Sweep (${fdicSweepLimitM}M) · SIPC
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  {activeCorrespondent.railFeature}
                </span>
                {ultraModernBankFeatures?.fedNowInstantRailEnabled !== false && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-300 uppercase">
                    FedNow® Instant
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-white font-serif">
                  {getGreeting()}, {userProfile.name.split(" ")[0]}
                </h2>
                <OfficialAssetBadge
                  assetKey="verifiedBlueBadge"
                  surface={isDark ? "dark" : "light"}
                  sizeClass="w-6 h-6 sm:w-7 sm:h-7"
                  title="Certified KYC Verified Account"
                />
              </div>
            </div>
          </div>

          {/* Interactive Alphabetical US Correspondent Banks Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1 hidden sm:inline">
              US Clearing Partner:
            </span>
            {US_CORRESPONDENT_BANKS.map((bank) => {
              const isSelected = bank.id === activeCorrespondent.id;
              return (
                <button
                  key={bank.id}
                  type="button"
                  onClick={() => {
                    setSelectedBankId(bank.id);
                    showNotice(
                      `Switched active US clearing rail to ${bank.name} (${bank.division} · ABA ${bank.abaRouting}).`
                    );
                  }}
                  title={`${bank.name} — ${bank.division} (${bank.city})`}
                  className={`px-2 py-1.5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 border ${
                    isSelected
                      ? "bg-amber-500/15 border-amber-500/60 dark:border-amber-400/60 text-slate-900 dark:text-white shadow-sm"
                      : "bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.07]"
                  }`}
                >
                  <BrandLogo
                    name={bank.name}
                    fallback={getBankIcon(bank.name)}
                    className="w-5 h-5 object-contain shrink-0"
                  />
                  {showAlphabeticalMonograms && (
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center font-mono font-black text-[10px] ${
                        isSelected
                          ? "bg-amber-400 text-slate-950"
                          : "bg-slate-200 dark:bg-white/10 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {bank.letter}
                    </span>
                  )}
                  <span className="hidden md:inline text-[11px] tracking-tight">
                    <strong className="font-black text-amber-600 dark:text-amber-400">
                      {bank.name.charAt(0)}
                    </strong>
                    <strong className="font-bold text-slate-900 dark:text-white">
                      {bank.name.slice(1)}
                    </strong>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. MINIMALIST CONSOLIDATED NET WORTH HERO */}
        <div className="relative z-10 py-6 flex-1 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            {/* Title Kicker + Multi-Currency Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200 tracking-tight flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                  Total Consolidated Net Worth
                </span>
                <OfficialAssetBadge
                  assetKey="verifiedBlueBadge"
                  surface={isDark ? "dark" : "light"}
                  sizeClass="w-7 h-7 sm:w-8 sm:h-8"
                  title="Certified KYC & Ledger Verified"
                />
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                  ·
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />+
                  {portfolioChange24h.toFixed(2)}% (30d)
                </span>
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-600 hidden sm:inline">
                  ·
                </span>
                <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                  <strong className="font-bold text-slate-800 dark:text-slate-200">
                    {activeCorrespondent.name.charAt(0)}
                  </strong>
                  {activeCorrespondent.name.slice(1)} ({activeCorrespondent.division})
                </span>
              </div>

              {/* Reporting Currency Switcher */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-white/10">
                {quickCurrencies.map((curr) => {
                  const isSelected = currentCurrency === curr.code;
                  return (
                    <button
                      key={curr.code}
                      type="button"
                      onClick={() => setDisplayCurrency(curr.code)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? "bg-amber-400 text-slate-950 shadow-sm"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-white dark:hover:bg-white/5"
                      }`}
                      title={`View in ${curr.name} (${curr.symbol})`}
                    >
                      <img
                        src={getFlagUrl(curr.countryCode)}
                        alt={curr.code}
                        referrerPolicy="no-referrer"
                        className="w-3.5 h-2.5 object-cover rounded-xs"
                      />
                      <span>{curr.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Balance Display */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {isAccountsLoading ? (
                  <div className="w-72 h-12 bg-slate-200 dark:bg-slate-800/50 border border-slate-300 dark:border-white/10 rounded-xl animate-pulse" />
                ) : (
                  <h1
                    className="text-3xl sm:text-4xl lg:text-5xl leading-none font-bold tracking-tight whitespace-nowrap truncate text-slate-900 dark:text-white tabular-nums font-serif"
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {isVisible ? (
                      <AnimatedCounter
                        value={totalNetWorth}
                        formatCurrency={formatCurrency}
                        highlightOnUpdate={false}
                      />
                    ) : (
                      <span className="tracking-widest text-slate-400 dark:text-slate-300 font-sans">
                        $••••••••••
                      </span>
                    )}
                  </h1>
                )}
                <button
                  type="button"
                  onClick={onToggle}
                  className="bank-btn-secondary p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors shrink-0 cursor-pointer"
                  title={isVisible ? "Mask Balances" : "Reveal Balances"}
                >
                  {isVisible ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Projected Yield & Value Date Readout */}
              {isVisible && (
                <div className="flex items-center gap-4 text-xs">
                  <div className="text-left sm:text-right">
                    <span className="text-slate-400 block">
                      Annualized Reserve Yield ({activeYieldApy.toFixed(2)}% APY)
                    </span>
                    <span className="text-emerald-400 font-mono font-bold tabular-nums">
                      +{formatCurrency(totalNetWorth * activeYieldRate)}/yr · +
                      {formatCurrency((totalNetWorth * activeYieldRate) / 365)}/day
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Foreign Currency Spot Conversion Banner when non-USD */}
            {isVisible && currentCurrency !== "USD" && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-amber-200 bg-amber-500/10 border border-amber-400/25 px-3.5 py-2 rounded-xl">
                <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="tabular-nums">
                  Base USD Valuation:{" "}
                  <strong>
                    $
                    {totalNetWorth.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Interbank Spot: 1 USD ={" "}
                  {(rates[currentCurrency] || 1).toFixed(
                    currentCurrency === "JPY" ? 2 : 4
                  )}{" "}
                  {currentCurrency}
                </span>
                <button
                  type="button"
                  onClick={() => setDisplayCurrency("USD")}
                  className="ml-auto text-xs font-semibold text-amber-300 hover:text-white underline underline-offset-2 cursor-pointer"
                >
                  Reset to USD
                </button>
              </div>
            )}

            {/* Minimalist Single-Line Segmented Portfolio Allocation Bar */}
            <div className="pt-2 space-y-2.5">
              <div className="w-full h-2 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden flex gap-0.5 p-0.5">
                <div
                  className="h-full bg-emerald-500 dark:bg-emerald-400 rounded-l-full transition-all duration-500"
                  style={{ width: `${Math.max(4, checkingPct)}%` }}
                  title={`Operating Cash: ${checkingPct}%`}
                />
                <div
                  className="h-full bg-amber-500 dark:bg-amber-400 transition-all duration-500"
                  style={{ width: `${Math.max(4, savingsPct)}%` }}
                  title={`Treasury Reserve: ${savingsPct}%`}
                />
                <div
                  className="h-full bg-sky-500 dark:bg-sky-400 rounded-r-full transition-all duration-500"
                  style={{ width: `${Math.max(2, custodialPct)}%` }}
                  title={`Custodial & External: ${custodialPct}%`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                <div className="flex items-center justify-between sm:justify-start gap-2">
                  <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
                    <span>Operating Cash ({checkingPct}%)</span>
                  </span>
                  <strong className="text-slate-900 dark:text-white font-mono tabular-nums">
                    {isVisible ? formatCurrency(checkingBalance) : "••••••"}
                  </strong>
                </div>

                <div className="flex items-center justify-between sm:justify-start gap-2">
                  <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400 shrink-0" />
                    <span>Treasury Reserve ({savingsPct}%)</span>
                  </span>
                  <strong className="text-slate-900 dark:text-white font-mono tabular-nums">
                    {isVisible ? formatCurrency(savingsBalance) : "••••••"}
                  </strong>
                </div>

                <div className="flex items-center justify-between sm:justify-start gap-2">
                  <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-sky-500 dark:bg-sky-400 shrink-0" />
                    <span>
                      Custodial ({btcBalance.toFixed(2)} BTC · {custodialPct}%)
                    </span>
                  </span>
                  <strong className="text-slate-900 dark:text-white font-mono tabular-nums">
                    {isVisible
                      ? formatCurrency(custodialAndExternalUsd)
                      : "••••••"}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* 3. REAL-TIME DEPOSITORY ACCOUNTS & DIRECT US ROUTING STRIP */}
          <div className="relative rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/70 p-4 sm:p-5 overflow-hidden">
            <div className="relative z-10 space-y-5">
              {/* Account Selector Pills + One-Click Excess Sweep */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {accounts.map((acc, idx) => {
                    const isSelected = selectedAccIndex === idx;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedAccIndex(idx)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                          isSelected
                            ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm"
                            : "bg-white dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10"
                        }`}
                      >
                        <Landmark className="w-3.5 h-3.5" />
                        <span>{acc.nickname || acc.type}</span>
                        <span className="font-mono text-[11px] opacity-75 tabular-nums">
                          •••• {String(acc.accountNumber).slice(-4)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExecuteSweep}
                    disabled={isSweepRunning}
                    className="bank-btn-secondary px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    title={`Sweep excess operating checking balance above $25,000 into ${activeYieldApy.toFixed(2)}% APY Reserve`}
                  >
                    {isSweepRunning ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    )}
                    <span>
                      {isSweepRunning
                        ? "Sweeping..."
                        : `Sweep Excess to ${activeYieldApy.toFixed(2)}% APY`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Selected Account Live Credentials Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">
                    Selected Account Balance
                  </span>
                  <p className="text-base font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {isVisible
                      ? formatCurrency(activeAccount.balance || 0)
                      : "••••••"}
                  </p>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                    Available Immediately
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Account Number</span>
                    <button
                      type="button"
                      onClick={() => setShowAccountNum(!showAccountNum)}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      title={
                        showAccountNum
                          ? "Mask Account Number"
                          : "Reveal Full Account Number"
                      }
                    >
                      {showAccountNum ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy("acc", fullAccNum, "Account Number")
                      }
                      className="text-amber-600 dark:text-amber-300 hover:text-amber-700 dark:hover:text-amber-200 cursor-pointer"
                      title="Copy Account Number"
                    >
                      {copiedKey === "acc" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="text-base font-mono font-bold text-slate-900 dark:text-white mt-1 tracking-wider tabular-nums">
                    {showAccountNum ? fullAccNum : maskedAccNum}
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Direct ACH & Wire Enabled
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400">ABA Routing (US)</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy("routing", routingNum, "ABA Routing Number")
                      }
                      className="text-amber-600 dark:text-amber-300 hover:text-amber-700 dark:hover:text-amber-200 cursor-pointer"
                      title="Copy ABA Routing Number"
                    >
                      {copiedKey === "routing" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="text-base font-mono font-bold text-slate-900 dark:text-white mt-1 tracking-wider tabular-nums">
                    {routingNum}
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activeCorrespondent.name} Fedwire
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400">SWIFT / BIC Code</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy("swift", swiftBic, "SWIFT / BIC Code")
                      }
                      className="text-amber-600 dark:text-amber-300 hover:text-amber-700 dark:hover:text-amber-200 cursor-pointer"
                      title="Copy SWIFT / BIC Code"
                    >
                      {copiedKey === "swift" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="text-base font-mono font-bold text-slate-900 dark:text-white mt-1 tracking-wider">
                    {swiftBic}
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activeCorrespondent.city}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. BOTTOM EXECUTIVE ACTION BAR */}
        <div className="relative z-10 pt-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onOpenSendMoneyFlow && onOpenSendMoneyFlow("send")
              }
              className="bank-btn-gold px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Transfer & Pay</span>
            </button>

            <Link
              to="/wire-transfer"
              className="bank-btn-secondary px-3.5 py-2.5 text-slate-800 dark:text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              <span>Fedwire & SWIFT</span>
            </Link>

            <button
              type="button"
              onClick={() =>
                onOpenSendMoneyFlow && onOpenSendMoneyFlow("deposit")
              }
              className="bank-btn-secondary px-3.5 py-2.5 text-slate-800 dark:text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Deposit Funds</span>
            </button>

            <button
              type="button"
              onClick={onOpenScanReceipt}
              className="bank-btn-secondary px-3.5 py-2.5 text-slate-800 dark:text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
              <span>Check Deposit</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenQrPay && onOpenQrPay()}
              className="bank-btn-secondary px-3.5 py-2.5 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Merchant QR Payment"
            >
              <QrCode className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              <span>QR Pay</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onOpenCurrencyConverter && onOpenCurrencyConverter()
              }
              className="bank-btn-secondary px-3.5 py-2.5 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Foreign Exchange"
            >
              <Coins className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>FX Exchange</span>
            </button>

            <button
              type="button"
              onClick={() => setIsWireModalOpen(true)}
              className="bank-btn-secondary px-3 py-2.5 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Domestic & International Wire Instructions"
            >
              <ReceiptText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              <span className="hidden sm:inline">Wire Sheet</span>
            </button>

            <button
              type="button"
              onClick={() => setIsProofModalOpen(true)}
              className="bank-btn-secondary px-3 py-2.5 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Verification of Deposit / Proof of Funds"
            >
              <FileText className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
              <span className="hidden sm:inline">Proof of Funds</span>
            </button>

            <button
              type="button"
              onClick={() => setIsLetterheadModalOpen(true)}
              className="bank-btn-secondary px-3 py-2.5 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Official Bank Letterhead Statement"
            >
              <Printer className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              <span className="hidden sm:inline">Letterhead</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCustomerServiceModalOpen(true)}
              className="bank-btn-secondary px-3 py-2.5 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="24/7 Priority Concierge"
            >
              <Headphones className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span className="hidden sm:inline">Concierge</span>
            </button>

            <button
              type="button"
              onClick={() => setIsChristmasPresentsModalOpen(true)}
              className="bank-btn-secondary px-3 py-2.5 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Christmas Presents & Holiday Gifts"
            >
              <Gift className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span className="hidden sm:inline">Holiday Gift</span>
            </button>

            <button
              type="button"
              onClick={() => setIsStaffAwardsModalOpen(true)}
              className="bank-btn-secondary px-3 py-2.5 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Staff Awards & Recognition"
            >
              <Award className="w-3.5 h-3.5 text-amber-600 dark:text-yellow-400" />
              <span className="hidden sm:inline">Awards</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBettingModalOpen(true)}
              className="bank-btn-secondary px-3 py-2.5 text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Regulated Sportsbook & Betting Corridor"
            >
              <Dice5 className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span className="hidden sm:inline">Betting</span>
            </button>
          </div>
        </div>
      </div>

      <WireModalInline
        isOpen={isWireModalOpen}
        onClose={() => setIsWireModalOpen(false)}
        account={activeAccount}
        correspondent={activeCorrespondent}
        userProfile={userProfile}
        onCopyNotice={() =>
          showNotice("Complete wire instructions copied to clipboard.")
        }
      />

      <ProofOfFundsModalInline
        isOpen={isProofModalOpen}
        onClose={() => setIsProofModalOpen(false)}
        userProfile={userProfile}
        correspondent={activeCorrespondent}
        totalNetWorth={totalNetWorth}
        formatCurrency={formatCurrency}
        onCopyNotice={() =>
          showNotice("Verification reference copied to clipboard.")
        }
      />

      <LetterheadModal
        isOpen={isLetterheadModalOpen}
        onClose={() => setIsLetterheadModalOpen(false)}
        correspondent={activeCorrespondent}
        activeAccount={activeAccount}
        userProfile={userProfile}
        totalNetWorth={totalNetWorth}
        formatCurrency={formatCurrency}
        showNotice={showNotice}
      />

      <CustomerServiceModal
        isOpen={isCustomerServiceModalOpen}
        onClose={() => setIsCustomerServiceModalOpen(false)}
        correspondent={activeCorrespondent}
        userProfile={userProfile}
        showNotice={showNotice}
      />

      <ChristmasPresentsModal
        isOpen={isChristmasPresentsModalOpen}
        onClose={() => setIsChristmasPresentsModalOpen(false)}
        correspondent={activeCorrespondent}
        userProfile={userProfile}
        hasClaimed={hasClaimedChristmasPresent}
        onUnwrapPresent={handleUnwrapChristmasPresent}
        formatCurrency={formatCurrency}
      />

      <StaffAwardsModal
        isOpen={isStaffAwardsModalOpen}
        onClose={() => setIsStaffAwardsModalOpen(false)}
        correspondent={activeCorrespondent}
        showNotice={showNotice}
      />

      <BettingCorridorModal
        isOpen={isBettingModalOpen}
        onClose={() => setIsBettingModalOpen(false)}
        correspondent={activeCorrespondent}
        activeAccount={activeAccount}
        bettingBalance={bettingBalance}
        formatCurrency={formatCurrency}
        onDepositToBetting={handleDepositToBetting}
        onWithdrawFromBetting={handleWithdrawFromBetting}
        showNotice={showNotice}
      />
    </>
  );
};

const WireModalInline: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  account: any;
  correspondent: CorrespondentBankDetails;
  userProfile: UserProfile;
  onCopyNotice: () => void;
}> = ({ isOpen, onClose, account, correspondent, userProfile, onCopyNotice }) => {
  if (!isOpen) return null;
  const fullAcc =
    account.fullAccountNumber || account.accountNumber || "98402913811";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 text-slate-900 dark:text-white shadow-2xl relative overflow-hidden">
        <div className="relative z-10 flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ReceiptText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Domestic & International Wire Instructions
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>
        <div className="relative z-10 py-4 space-y-3 text-xs text-slate-700 dark:text-slate-300">
          <div className="p-3.5 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              Receiving US Depository & Correspondent Institution
            </span>
            <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
              {correspondent.name} ({correspondent.division}) ·{" "}
              {correspondent.city}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">ABA Routing (Fedwire / ACH)</span>
              <p className="font-mono font-bold text-amber-700 dark:text-amber-300 mt-0.5 tabular-nums">
                {correspondent.abaRouting}
              </p>
            </div>
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">SWIFT / BIC Code</span>
              <p className="font-mono font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                {correspondent.swiftBic}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Beneficiary Name</span>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {userProfile.name}
              </p>
            </div>
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Beneficiary Account Number</span>
              <p className="font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                {fullAcc}
              </p>
            </div>
          </div>
        </div>
        <div className="relative z-10 flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(
                `Bank: ${correspondent.name} (${correspondent.division})\nABA Routing: ${correspondent.abaRouting}\nSWIFT/BIC: ${correspondent.swiftBic}\nBeneficiary: ${userProfile.name}\nAccount: ${fullAcc}`
              );
              onCopyNotice();
              onClose();
            }}
            className="bank-btn-gold px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            Copy Complete Wire Sheet
          </button>
        </div>
      </div>
    </div>
  );
};

const ProofOfFundsModalInline: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  correspondent: CorrespondentBankDetails;
  totalNetWorth: number;
  formatCurrency: (val: number) => string;
  onCopyNotice: () => void;
}> = ({
  isOpen,
  onClose,
  userProfile,
  correspondent,
  totalNetWorth,
  formatCurrency,
  onCopyNotice,
}) => {
  if (!isOpen) return null;
  const certId = `VOD-${new Date().getFullYear()}-${String(
    Math.abs(userProfile.name.length * 4829)
  ).slice(0, 6)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 text-slate-900 dark:text-white shadow-2xl relative">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Verification of Deposit (Proof of Funds)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="py-5 space-y-4 text-xs text-slate-700 dark:text-slate-300">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-slate-500 dark:text-slate-400">Attestation Reference</span>
              <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                {certId}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500 dark:text-slate-400">Account Holder</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {userProfile.name}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500 dark:text-slate-400">Clearing Institution</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {correspondent.name} ({correspondent.division})
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">
                Verified Consolidated Liquidity
              </span>
              <span className="text-base font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatCurrency(totalNetWorth)}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            This statement certifies that the above-referenced client maintains
            active depository and custodial balances in good standing, cleared
            via {correspondent.name} (ABA {correspondent.abaRouting} · SWIFT{" "}
            {correspondent.swiftBic}).
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(
                `Verification of Deposit (${certId}) — Holder: ${userProfile.name} — Verified Balance: ${formatCurrency(
                  totalNetWorth
                )} — Clearing Partner: ${correspondent.name} (ABA ${
                  correspondent.abaRouting
                })`
              );
              onCopyNotice();
              onClose();
            }}
            className="bank-btn-gold px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            Copy Attestation Summary
          </button>
        </div>
      </div>
    </div>
  );
};
