import React, { useState, useMemo, useEffect, useRef } from "react";
import { Link, useNavigate, Link as RouterLink } from "react-router-dom";
import { motion, AnimatePresence, useMotionValue, useTransform } from "motion/react";
import { db } from "../services/database";
import { authFetch } from "../services/authSession";
import {
  Transaction,
  Account,
  UserProfile,
  Card,
  CryptoAsset,
  Recipient,
  AccountType,
  Task,
  TransactionStatus,
  Notification,
  NotificationType
} from "../types";
import { useRealTimeLedger } from "../hooks/useRealTimeLedger";
import { PaymentProofScannerModal } from "./PaymentProofScannerModal";
import { SecurityHealthGaugeWidget } from "./SecurityHealthGaugeWidget";
import { KycProgressCard } from "./KycProgressCard";
import { OfficialAssetBadge } from "./OfficialAssetBadge";
import {
  ArrowDownLeft as LucideArrowDownLeft,
  ArrowUpRight as LucideArrowUpRight,
  ShieldCheck as LucideShieldCheck,
  Cpu as LucideCpu,
  RefreshCw as LucideRefreshCw,
  ChevronRight as LucideChevronRight,
  TrendingDown as LucideTrendingDown,
} from "lucide-react";
import {
  EyeIcon,
  EyeSlashIcon,
  MapPinIcon,
  TrendingUpIcon,
  ArrowUpCircleIcon,
  ArrowDownCircleIcon,
  VerifiedBadgeIcon,
  SunIcon,
  VisaIcon,
  MastercardIcon,
  ChartBarIcon,
  PremiumReservedBankLogo,
  ArrowsRightLeftIcon,
  WifiIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SparklesIcon,
  GlobeAmericasIcon,
  ServerIcon,
  CloudArrowUpIcon,
  Cog8ToothIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  ClockIcon,
  PiggyBankIcon,
  BuildingOfficeIcon,
  BankIcon,
  CreditCardIcon,
  WalletIcon,
  EmvChipIcon,
  BtcIcon,
  AppleIcon,
  BrandLogo,
  CheckCircleIcon,
  SpinnerIcon,
  GiftIcon,
  TvIcon,
  XIcon,
  ArrowRightIcon,
  ClipboardDocumentIcon,
  ActivityIcon,
  QrCodeIcon,
  FlagIcon,
  PlusIcon,
} from "./Icons";
import { useLanguage } from "../contexts/LanguageContext";
import { useCurrency } from "../contexts/CurrencyContext";
import { EXCHANGE_RATES } from "./constants";
import { GlobalBankingNetwork } from "./GlobalBankingNetwork";
import { QuickTransfer } from "./QuickTransfer";
import { SavingsVaults } from "./SavingsVaults";
import { SavingsGoalTracker } from "./SavingsGoalTracker";
import { DigitalVaultWidget } from "./DigitalVaultWidget";
import { DigitalHub } from "./DigitalHub";
import { ComplianceHaltModal } from "./ComplianceHaltModal";
import { PremiumCard, CARD_BACKGROUNDS } from "./CardManagement";
import { AccountDetailModal } from "./Accounts";
import { HistoricalNetWorthWidget } from "./HistoricalNetWorthWidget";
import { ScanReceiptModal } from "./ScanReceiptModal";
import { BudgetingGoalsWidget } from "./BudgetingGoalsWidget";
import { QrScanner } from "./QrScanner";
import { QrSuccessOverlay } from "./QrSuccessOverlay";
import { QrContactPrompt } from "./QrContactPrompt";
import { DashboardBanners } from "./DashboardBanners";
import { CelebrationBanner } from "./CelebrationBanner";
import { LinkedExternalAccountsWidget } from "./LinkedExternalAccountsWidget";
import { DashboardInsuranceWidget } from "./DashboardInsuranceWidget";
import { AnimatedCounter as SharedAnimatedCounter } from "./AnimatedCounter";
import { ComplianceRecordsWidget } from "./ComplianceRecordsWidget";
import { VisualExpenseBreakdown } from "./VisualExpenseBreakdown";
import { OfficialPaymentHub, OfficialPaymentResult } from "./OfficialPaymentHub";
import { Camera as LucideCamera } from "lucide-react";
import { 
  NetWorthCardSkeleton,
  AccountsWidgetSkeleton,
  RecentActivityWidgetSkeleton,
  HistoricalNetWorthSkeleton,
  SpendingAnalyticsSkeleton,
  MyCardsWidgetSkeleton,
  SavingsVaultsSkeleton,
  LinkedExternalAccountsSkeleton 
} from "./DashboardSkeletons";
import { useTheme } from "../contexts/ThemeContext";
import { usePrefersReducedMotion } from "./BannerBackdropEngine";
import financialSkylineBg from "../src/assets/images/fpb_headquarters_facade_1797031912169.jpg";
import privateBankVaultBg from "../src/assets/images/fpb_vault_door_emblem_1797031910943.jpg";
import treasuryMarbleBg from "../src/assets/images/fpb_marble_lobby_plaque_1797031909831.jpg";
import vaultBlurBg from "../src/assets/images/fpb_brass_plaque_seal_1797031912168.jpg";
import emeraldBg from "../src/assets/images/emerald_bg_1780997179809.png";
import indigoBg from "../src/assets/images/indigo_bg_1780997194146.png";
import roseBg from "../src/assets/images/rose_bg_1780997208452.png";
import platinumBg from "../src/assets/images/platinum_bg_1780997163126.png";

const NET_WORTH_BACKGROUNDS: string[] = [
  financialSkylineBg,
  privateBankVaultBg,
  treasuryMarbleBg,
  vaultBlurBg,
  "/first_pacific_banner.png",
];

interface DashboardProps {
  accounts: Account[];
  transactions: Transaction[];
  userProfile: UserProfile;
  totalNetWorth: number;
  portfolioChange24h: number;
  displayCurrency?: string;
  cards: Card[];
  cryptoAssets: CryptoAsset[];
  onOpenSendMoneyFlow: (initialTab?: "send" | "split" | "deposit" | "scan" | "bridge") => void;
  recipients: Recipient[];
  onAddRecipient?: (recipient: Recipient) => void;
  onDeleteRecipient?: (id: string) => void;
  createTransaction: (
    transaction: Omit<
      Transaction,
      "id" | "status" | "statusTimestamps" | "type"
    >,
  ) => Promise<Transaction | null>;
  onOpenCurrencyConverter?: () => void;
  onOpenReceive?: () => void;
  onContactSupport?: () => void;
  btcBalance?: number;
  tasks?: Task[];
  toggleTask?: (id: string) => void;
  isAccountsLoading?: boolean;
  onUpdateAccount?: (id: string, updates: Partial<Account>) => void;
  onUpdateAccounts?: React.Dispatch<React.SetStateAction<Account[]>>;
  onAddFunds?: (amount: number) => Promise<void>;
  verificationLevel?: number;
  notifications?: Notification[];
  addNotification?: (type: NotificationType, title: string, message: string) => void;
}

// ... DigitalAssetStore component remains unchanged ...
const DigitalAssetStore: React.FC<{
  accounts: Account[];
  createTransaction: any;
  userProfile: UserProfile;
}> = ({ accounts, createTransaction, userProfile }) => {
  // ... (state and effects remain same)
  const [activeTab, setActiveTab] = useState<"apple" | "steam" | "amazon">(
    "apple",
  );
  const [purchaseState, setPurchaseState] = useState<
    "idle" | "gateway" | "processing" | "success"
  >("idle");
  const [selectedMethod, setSelectedMethod] = useState<string>("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [amount, setAmount] = useState("50");
  const [showCompliance, setShowCompliance] = useState(false);
  const [storeNotice, setStoreNotice] = useState<string | null>(null);

  const navigate = useNavigate();

  const handleInitiatePurchase = () => {
    setStoreNotice(null);
    navigate("/digital-store");
  };

  const handleComplianceSuccess = () => {
    setShowCompliance(false);
    setPurchaseState("gateway");
  };

  const executePayment = async (methodId: string) => {
    setStoreNotice(null);
    if (userProfile?.disabledPaymentMethods?.includes(methodId)) {
      setStoreNotice("This payment method is temporarily unavailable for your account due to regulatory compliance checks.");
      setPurchaseState("idle");
      return;
    }

    setSelectedMethod(methodId);
    setPurchaseState("processing");

    const totalAmount = parseFloat(amount);
    const primaryAccount = accounts[0];

    if (methodId === "stripe") {
      try {
        const stored = sessionStorage.getItem("active_user_profile");
        let email = "unknown@example.com";
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed?.email) email = parsed.email;
        }

        const res = await authFetch("/api/stripe/create-checkout-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: totalAmount,
            purpose: `Digital Store: ${activeTab.toUpperCase()}`,
            email: email,
          }),
        });
        const data = await res.json();
        if (res.ok && data.url) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
        } else {
          setStoreNotice(
            data.error ||
              "Server rejected payment: Stripe credentials missing or invalid.",
          );
          setPurchaseState("idle");
          return;
        }
      } catch {
        setStoreNotice("Network error connecting to secure gateway.");
        setPurchaseState("idle");
        return;
      }
    } else {
      // Process other methods
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }

    await createTransaction({
      accountId: primaryAccount.id,
      recipient: {
        id: "store",
        fullName:
          activeTab === "apple"
            ? "Apple Store"
            : activeTab === "steam"
              ? "Steam"
              : "Amazon",
        accountNumber: "DIGITAL",
        bankName: "Digital Store",
        isFavorite: false,
        country: {
          code: "US",
          name: "United States",
          currency: "USD",
          symbol: "$",
        },
      },
      sendAmount: totalAmount,
      receiveAmount: totalAmount,
      fee: 0,
      exchangeRate: 1,
      description: `Digital Store: ${activeTab.toUpperCase()}`,
    });

    if (activeTab === "apple") {
      setGeneratedCode(
        `X${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      );
    } else if (activeTab === "steam") {
      setGeneratedCode(
        `${Math.random().toString(36).substring(2, 7).toUpperCase()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      );
    } else if (activeTab === "amazon") {
      setGeneratedCode(
        `AQ${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      );
    }
    setPurchaseState("success");
  };

  const resetStore = () => {
    setPurchaseState("idle");
    setGeneratedCode("");
    setAmount("50");
    setSelectedMethod("");
  };

  const PAYMENT_METHODS = [
    {
      id: "stripe",
      label: "Credit Card (Stripe)",
      icon: CreditCardIcon,
      color: "bg-[#635BFF]",
      type: "card",
    },
    { id: "paypal", label: "PayPal", domain: "paypal.com", type: "logo" },
    { id: "cashapp", label: "Cash App", domain: "cash.app", type: "logo" },
    { id: "zelle", label: "Zelle", domain: "zellepay.com", type: "logo" },
    { id: "wise", label: "Wise", domain: "wise.com", type: "logo" },
    {
      id: "bank",
      label: "Bank Wire",
      icon: BankIcon,
      color: "bg-slate-100 dark:bg-slate-700",
      type: "card",
    },
  ];

  return (
    <>
      {showCompliance && (
        <ComplianceHaltModal
          isOpen={true}
          amount={parseFloat(amount)}
          onVerified={handleComplianceSuccess}
          onCancel={() => setShowCompliance(false)}
          onContactSupport={() => {}}
        />
      )}

      {purchaseState === "gateway" && (
        <div className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden animate-fade-in-up max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-200 dark:border-white/10 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                  Checkout
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                  Official Multi-Rail Payment Gateway
                </p>
              </div>
              <button
                onClick={() => setPurchaseState("idle")}
                className="p-2 bg-slate-200 dark:bg-slate-700 rounded-full hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
              >
                <XIcon className="w-5 h-5 text-slate-900 dark:text-white" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
              <div className="bg-emerald-50 dark:bg-emerald-500/10 p-4 rounded-2xl flex justify-between items-center border border-emerald-200 dark:border-emerald-500/25">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-widest">
                  Total Due
                </span>
                <span className="text-xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                  ${parseFloat(amount).toFixed(2)}
                </span>
              </div>

              <OfficialPaymentHub
                amount={parseFloat(amount) || 0}
                currency="USD"
                accountId={accounts[0]?.id}
                purpose={`Digital Store: ${activeTab.toUpperCase()}`}
                mode="purchase"
                disabledMethods={userProfile?.disabledPaymentMethods || []}
                onSuccess={async (res: OfficialPaymentResult) => {
                  setSelectedMethod(res.methodLabel);
                  await createTransaction({
                    accountId: accounts[0]?.id,
                    recipient: {
                      id: "store",
                      fullName:
                        activeTab === "apple"
                          ? "Apple Store"
                          : activeTab === "steam"
                            ? "Steam"
                            : "Amazon",
                      accountNumber: "DIGITAL",
                      bankName: res.methodLabel,
                      isFavorite: false,
                      country: { code: "US", name: "United States", currency: "USD", symbol: "$" },
                    },
                    sendAmount: res.amount,
                    receiveAmount: res.amount,
                    fee: 0,
                    exchangeRate: 1,
                    description: `Digital Store: ${activeTab.toUpperCase()} (${res.methodLabel})`,
                  });
                  if (activeTab === "apple") {
                    setGeneratedCode(
                      `X${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
                    );
                  } else if (activeTab === "steam") {
                    setGeneratedCode(
                      `${Math.random().toString(36).substring(2, 7).toUpperCase()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
                    );
                  } else {
                    setGeneratedCode(
                      `AQ${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
                    );
                  }
                  setPurchaseState("success");
                }}
                compact={true}
              />

              {!userProfile?.disabledPaymentMethods?.includes("bank") && (
                <button
                  type="button"
                  onClick={() => executePayment("bank")}
                  className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <BankIcon className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                    <span className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                      Or Pay via Direct Account / Bank Wire
                    </span>
                  </div>
                  <ChevronRightIcon className="w-4 h-4 text-slate-500" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {purchaseState === "processing" && (
        <div className="fixed inset-0 z-[60] bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-4 animate-fade-in">
          <div className="relative w-24 h-24 mb-8">
            <div className="absolute inset-0 border-4 border-slate-200 dark:border-slate-300 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-t-primary border-r-primary border-b-transparent border-l-transparent rounded-full animate-spin"></div>
            <div className="absolute inset-4 bg-white rounded-full flex items-center justify-center shadow-lg overflow-hidden p-2 dark:bg-slate-800">
              {selectedMethod === "stripe" ? (
                <CreditCardIcon className="w-8 h-8 text-[#635BFF]" />
              ) : (
                <GlobeAmericasIcon className="w-8 h-8 text-primary" />
              )}
            </div>
          </div>
          <h3 className="text-2xl font-black text-[#0F172A] dark:text-white uppercase tracking-tight">
            {selectedMethod === "stripe"
              ? "Redirecting to Stripe..."
              : `Contacting ${selectedMethod}...`}
          </h3>
          <p className="text-[#0F172A] dark:text-white text-sm mt-2 uppercase tracking-widest font-bold animate-pulse">
            Securing Payment Channel
          </p>
        </div>
      )}

      <div className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-5 h-full flex flex-col relative overflow-y-auto custom-scrollbar transition-all group hover:border-slate-300 dark:hover:border-white/20 shadow-xl dark:shadow-black/40 hover:shadow-2xl">
        {/* Dynamic Ambient Background Based on Tab */}
        <div className="absolute inset-0 z-0 transition-opacity duration-1000 pointer-events-none">
          <div
            className={`absolute top-0 right-0 w-[300px] h-[300px] -mt-16 -mr-16 rounded-full blur-[80px] pointer-events-none transition-colors duration-1000 ${
              activeTab === "apple"
                ? "bg-indigo-500/10"
                : activeTab === "steam"
                  ? "bg-sky-500/10"
                  : "bg-orange-500/10"
            }`}
          ></div>
        </div>

        <div className="flex justify-between items-center mb-5 relative z-10 w-full">
          <div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span className="p-1.5 bg-slate-100 dark:bg-white/10 rounded-lg border border-slate-200 dark:border-white/10">
                <GiftIcon className="w-4 h-4 text-slate-900 dark:text-white" />
              </span>
              Store & Gifts
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-[0.18em] mt-1">
              Premium Integrations
            </p>
          </div>
          <Link
            to="/digital-store"
            className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-white/10 rounded-full transition-all text-slate-800 dark:text-white shadow-sm group-hover:scale-105"
          >
            <ArrowRightIcon className="w-4 h-4 -rotate-45" />
          </Link>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-white/10 relative z-10 mb-5 shadow-inner gap-1 mx-auto w-full max-w-sm">
          <button
            onClick={() => {
              setActiveTab("apple");
              resetStore();
            }}
            className={`flex-1 py-1.5 px-1 rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeTab === "apple" ? "bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm font-bold" : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"}`}
          >
            <AppleIcon className="w-3.5 h-3.5" />{" "}
            <span className="text-[10px] hidden sm:inline">Apple</span>
          </button>
          <button
            onClick={() => {
              setActiveTab("steam");
              resetStore();
            }}
            className={`flex-1 py-1.5 px-1 rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeTab === "steam" ? "bg-[#1b2838] text-white shadow-sm font-bold" : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"}`}
          >
            <BrandLogo
              domain="steamcommunity.com"
              name="Steam"
              fallback={TvIcon}
              className="w-3.5 h-3.5"
            />{" "}
            <span className="text-[10px] hidden sm:inline">Steam</span>
          </button>
          <button
            onClick={() => {
              setActiveTab("amazon");
              resetStore();
            }}
            className={`flex-1 py-1.5 px-1 rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeTab === "amazon" ? "bg-amber-400 text-slate-950 shadow-sm font-bold" : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"}`}
          >
            <BrandLogo
              domain="amazon.com"
              name="Amazon"
              fallback={TvIcon}
              className="w-3.5 h-3.5"
            />{" "}
            <span className="text-[10px] hidden sm:inline">Amazon</span>
          </button>
        </div>

        <div className="flex-grow w-full relative z-10 flex flex-col justify-center">
          {activeTab === "apple" && (
            <div className="h-full flex flex-col justify-between animate-fade-in gap-4">
              {purchaseState === "success" ? (
                <div className="text-center py-6">
                  <div className="w-20 h-20 bg-slate-900 dark:bg-slate-800 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg relative">
                    <AppleIcon className="w-10 h-10 text-white relative z-10" />
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs uppercase font-black tracking-[0.2em] mb-3">
                    Your Digital Code
                  </p>
                  <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 p-5 rounded-2xl font-mono text-xl text-slate-900 dark:text-white tracking-[0.3em] select-all cursor-pointer transition-colors shadow-inner w-fit mx-auto">
                    {generatedCode}
                  </div>
                  <button
                    onClick={resetStore}
                    className="mt-8 text-xs bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-bold uppercase tracking-widest px-8 py-4 rounded-full hover:shadow-lg transition-all active:scale-95"
                  >
                    Purchase Another
                  </button>
                </div>
              ) : (
                <>
                  {storeNotice && (
                    <div role="alert" className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-semibold text-red-600 dark:text-red-400">
                      {storeNotice}
                    </div>
                  )}
                  <div className="bg-gradient-to-br from-slate-100 via-white to-slate-200 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 border border-slate-200 dark:border-white/10 rounded-[1.5rem] p-5 relative overflow-hidden group shadow-sm h-32 flex items-center justify-center">
                    <div className="relative z-10 w-full flex items-center justify-between">
                      <div className="flex flex-col">
                        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-600 dark:text-slate-400 mb-1">
                          Apple Gift Card
                        </p>
                        <p className="text-xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                          App Store &amp;<br />
                          iTunes
                        </p>
                      </div>
                      <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-white/10 shadow-sm group-hover:scale-105 transition-transform duration-300">
                        <AppleIcon className="w-8 h-8 text-slate-900 dark:text-white" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4 mt-auto">
                    <div className="grid grid-cols-3 gap-2">
                      {["25", "50", "100"].map((val) => (
                        <button
                          key={val}
                          onClick={() => setAmount(val)}
                          className={`py-2 rounded-xl text-xs font-bold transition-all border ${amount === val ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-transparent shadow-sm" : "bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/30"}`}
                        >
                          ${val}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={handleInitiatePurchase}
                      className="w-full py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-black uppercase tracking-[0.18em] text-[11px] rounded-xl shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2"
                    >
                      <AppleIcon className="w-4 h-4" />{" "}
                      <span>Purchase via Pay</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "steam" && (
            <div className="h-full flex flex-col justify-between animate-fade-in gap-4">
              {purchaseState === "success" ? (
                <div className="text-center py-6">
                  <div className="w-20 h-20 bg-[#171a21] rounded-full flex items-center justify-center mx-auto mb-6 border border-sky-500/40 shadow-lg">
                    <BrandLogo
                      domain="steamcommunity.com"
                      name="Steam"
                      fallback={TvIcon}
                      className="w-10 h-10 object-contain"
                    />
                  </div>
                  <p className="text-sky-600 dark:text-sky-400 text-xs uppercase font-black tracking-[0.2em] mb-3">
                    Wallet Code
                  </p>
                  <div className="bg-[#171a21] border border-sky-500/30 p-5 rounded-2xl font-mono text-xl text-sky-300 tracking-[0.2em] select-all w-fit mx-auto shadow-inner" data-keep-dark="true">
                    {generatedCode}
                  </div>
                  <button
                    onClick={resetStore}
                    className="mt-8 text-xs text-sky-700 dark:text-sky-300 font-bold uppercase tracking-widest px-6 py-3 border border-sky-500/30 rounded-full hover:bg-sky-500/10 transition-colors"
                  >
                    Buy More Credit
                  </button>
                </div>
              ) : (
                <div className="h-full flex flex-col gap-4">
                  <div data-keep-dark="true" className="bg-gradient-to-tr from-[#1b2838] via-[#22364d] to-[#2a475e] border border-[#66c0f4]/30 rounded-[1.5rem] p-5 relative overflow-hidden group shadow-md h-32 flex items-center justify-center">
                    <div className="flex gap-4 relative z-10 w-full justify-between items-center">
                      <div>
                        <p className="text-[10px] text-[#66c0f4] uppercase tracking-widest font-bold mb-1">
                          Instant Digital Delivery
                        </p>
                        <p className="text-xl font-black text-white tracking-tight leading-none">
                          Steam Wallet
                        </p>
                      </div>
                      <div className="bg-[#171a21] p-3 rounded-xl shadow-md border border-white/10">
                        <BrandLogo
                          domain="steamcommunity.com"
                          name="Steam"
                          fallback={TvIcon}
                          className="w-8 h-8 object-contain"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4 mt-auto">
                    <div className="grid grid-cols-2 gap-2">
                      {["20", "50", "100", "200"].map((val) => (
                        <button
                          key={val}
                          onClick={() => setAmount(val)}
                          className={`py-2 rounded-xl text-xs font-bold transition-all border ${amount === val ? "bg-sky-600 text-white border-transparent shadow-sm" : "bg-slate-100 dark:bg-[#1b2838] text-slate-900 dark:text-white border-slate-200 dark:border-[#2a475e] hover:border-sky-400"}`}
                        >
                          ${val}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={handleInitiatePurchase}
                      className="w-full py-3 bg-gradient-to-r from-[#1999e3] to-[#0284c7] text-white font-black uppercase tracking-[0.18em] text-[11px] rounded-xl shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2"
                    >
                      <span>Enter Store Gateway</span>{" "}
                      <ArrowRightIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "amazon" && (
            <div className="h-full flex flex-col justify-between animate-fade-in gap-4">
              {purchaseState === "success" ? (
                <div className="text-center py-6">
                  <div className="w-20 h-20 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6 shadow-md border border-slate-200 dark:border-white/10">
                    <BrandLogo
                      domain="amazon.com"
                      name="Amazon"
                      fallback={TvIcon}
                      className="w-12 h-12 object-contain"
                    />
                  </div>
                  <p className="text-amber-700 dark:text-amber-400 text-xs uppercase font-black tracking-[0.2em] mb-3">
                    Amazon Claim Code
                  </p>
                  <div className="bg-slate-50 dark:bg-slate-800 border border-amber-500/40 p-5 rounded-2xl font-mono text-xl text-slate-900 dark:text-amber-300 tracking-[0.2em] select-all w-fit mx-auto shadow-inner">
                    {generatedCode}
                  </div>
                  <button
                    onClick={resetStore}
                    className="mt-8 text-xs bg-amber-500 text-slate-950 font-bold uppercase tracking-widest px-6 py-3 rounded-full hover:bg-amber-400 transition-colors"
                  >
                    Buy Another Card
                  </button>
                </div>
              ) : (
                <div className="h-full flex flex-col gap-4">
                  <div data-keep-dark="true" className="bg-gradient-to-tr from-[#232f3e] via-[#1b2430] to-[#37475a] border border-amber-400/30 rounded-[1.5rem] p-5 relative overflow-hidden group shadow-md h-32 flex items-center justify-center">
                    <div className="flex gap-4 relative z-10 w-full justify-between items-center">
                      <div>
                        <p className="text-[10px] text-amber-300 uppercase tracking-widest font-bold mb-1">
                          Shop Everything
                        </p>
                        <p className="text-xl font-black text-white tracking-tight leading-none">
                          Amazon Gift Card
                        </p>
                      </div>
                      <div className="bg-white p-3 rounded-xl shadow-md border border-slate-200">
                        <BrandLogo
                          domain="amazon.com"
                          name="Amazon"
                          fallback={TvIcon}
                          className="w-8 h-8 object-contain"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4 mt-auto">
                    <div className="grid grid-cols-2 gap-2">
                      {["25", "50", "100", "200"].map((val) => (
                        <button
                          key={val}
                          onClick={() => setAmount(val)}
                          className={`py-2 rounded-xl text-xs font-bold transition-all border ${amount === val ? "bg-amber-500 text-slate-950 border-transparent shadow-sm" : "bg-slate-100 dark:bg-[#1b2838] text-slate-900 dark:text-white border-slate-200 dark:border-[#2a475e] hover:border-amber-400"}`}
                        >
                          ${val}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={handleInitiatePurchase}
                      className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black uppercase tracking-[0.18em] text-[11px] rounded-xl shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2"
                    >
                      <span>Enter Store Gateway</span>{" "}
                      <ArrowRightIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

// ... MyCardsWidget, AccountsWidget, CryptoWatchlistWidget, RecentActivityWidget ...
// (These remain unchanged unless you specifically need them modified for context)

const swipeConfidenceThreshold = 10000;
const swipePower = (offset: number, velocity: number) => {
  return Math.abs(offset) * velocity;
};

const MyCardsWidget: React.FC<{ cards: Card[] }> = ({ cards }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [localFrozen, setLocalFrozen] = useState<Record<string, boolean>>({});
  const [showDetails, setShowDetails] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();

  const toggleFreeze = () => {
    const id = cards[currentIndex]?.id;
    if (!id) return;
    setLocalFrozen((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleDetails = () => {
    const id = cards[currentIndex]?.id;
    if (!id) return;
    setShowDetails((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const paginate = (newDirection: number) => {
    setDirection(newDirection);
    setCurrentIndex(
      (prev) => (prev + newDirection + cards.length) % cards.length,
    );
  };

  const nextCard = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    paginate(1);
  };

  const prevCard = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    paginate(-1);
  };

  return (
    <div id="dashboard-cards-widget" className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 h-full relative overflow-hidden text-[#0F172A] dark:text-white transition-all duration-300 flex flex-col group shadow-xl dark:shadow-black/40 hover:shadow-2xl hover:border-slate-300 dark:hover:border-white/20">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="flex justify-between items-start mb-6 relative z-20">
        <div>
          <Link
            to="/cards"
            className="text-2xl font-black text-[#0F172A] dark:text-white tracking-tight hover:text-primary transition-colors flex items-center gap-2"
          >
            <CreditCardIcon className="w-6 h-6 text-primary" /> My Cards
          </Link>
          <p className="text-[10px] uppercase font-bold tracking-widest text-[#0F172A] dark:text-white mt-1">
            Real-time Management
          </p>
        </div>
        <div className="flex gap-2 items-center">
          {cards.length > 1 && (
            <div className="flex gap-1 mr-2">
              <button
                onClick={prevCard}
                className="p-2 bg-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-all text-[#0F172A] dark:text-white z-30 shadow-md dark:bg-slate-800"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>
              <button
                onClick={nextCard}
                className="p-2 bg-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-all text-[#0F172A] dark:text-white z-30 shadow-md dark:bg-slate-800"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
          )}
          <Link
            to="/cards"
            className="p-2 bg-primary/20 rounded-full hover:bg-primary transition-all text-primary hover:text-[#0F172A] dark:text-white z-30 border border-primary/30"
          >
            <PlusIcon className="w-5 h-5" />
          </Link>
        </div>
      </div>

      <div className="flex-grow w-full flex flex-col justify-center relative z-10 px-4">
        {cards.length > 0 ? (
          <div className="w-full relative min-h-[300px] flex items-center justify-center">
            <AnimatePresence
              initial={false}
              custom={direction}
              mode="popLayout"
            >
              <motion.div
                key={currentIndex}
                custom={direction}
                initial={{
                  opacity: 0,
                  x: direction > 0 ? 200 : -200,
                  zIndex: 0,
                  scale: 0.7,
                  rotateY: direction > 0 ? 60 : -60,
                  rotateZ: direction > 0 ? 10 : -10,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                  zIndex: 10,
                  scale: 1.15,
                  rotateY: 0,
                  rotateZ: 0,
                }}
                exit={{
                  opacity: 0,
                  x: direction > 0 ? -200 : 200,
                  zIndex: 0,
                  scale: 0.7,
                  rotateY: direction > 0 ? -60 : 60,
                  rotateZ: direction > 0 ? -10 : 10,
                }}
                transition={{
                  type: "spring",
                  stiffness: 180,
                  damping: 20,
                  mass: 1.2,
                }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.8}
                onDragEnd={(e, { offset, velocity }) => {
                  const swipe = swipePower(offset.x, velocity.x);
                  if (swipe < -swipeConfidenceThreshold) paginate(1);
                  else if (swipe > swipeConfidenceThreshold) paginate(-1);
                }}
                className="w-full max-w-[420px] absolute perspective-[2500px]"
              >
                <motion.div
                  className="drop-shadow-[0_45px_65px_rgba(0,0,0,0.6)] cursor-grab active:cursor-grabbing relative"
                  whileHover={{ scale: 1.08, translateY: -15, rotateX: 3, rotateY: -3 }}
                  whileTap={{ scale: 0.92, rotateX: 10, rotateY: 5 }}
                  transition={{ type: "spring", stiffness: 350, damping: 25 }}
                >
                  {/* Simulated subtle shine/glare overlay */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/10 to-transparent pointer-events-none rounded-[2.2rem] z-20 transition-opacity duration-300"></div>
                  <PremiumCard
                    card={{
                      ...cards[currentIndex],
                      controls: {
                        ...(cards[currentIndex]?.controls || {
                          isFrozen: false,
                          onlinePurchases: true,
                          internationalTransactions: true,
                          blockedCategories: [],
                        }),
                        isFrozen:
                          localFrozen[cards[currentIndex]?.id] ??
                          cards[currentIndex]?.controls?.isFrozen ??
                          false,
                      },
                    }}
                    backgroundUrl={
                      CARD_BACKGROUNDS[currentIndex % CARD_BACKGROUNDS.length]
                    }
                    forceReveal={showDetails[cards[currentIndex]?.id] || false}
                  />
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex items-center justify-center h-48 w-full border border-dashed border-slate-300 dark:border-white/10 bg-slate-50 dark:bg-slate-800 rounded-3xl text-[#0F172A] dark:text-white text-sm font-bold uppercase tracking-widest">
            No Active Cards
          </div>
        )}

        {/* Active Card Actions */}
        {cards.length > 0 && (
          <motion.div
            key={`actions-${currentIndex}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10 grid grid-cols-3 gap-3 w-full max-w-sm mx-auto"
          >
            <button
              onClick={toggleFreeze}
              className="flex flex-col items-center gap-2 p-3 bg-white hover:bg-slate-50 rounded-2xl transition-all border border-transparent hover:border-slate-200 dark:border-white/10 active:scale-95 dark:bg-slate-800"
            >
              <LockClosedIcon
                className={`w-5 h-5 ${localFrozen[cards[currentIndex]?.id] ? "text-red-500" : "text-emerald-400"}`}
              />
              <span className="text-[10px] font-bold text-[#0F172A] dark:text-white uppercase tracking-widest">
                {localFrozen[cards[currentIndex]?.id]
                  ? "Unfreeze"
                  : "Freeze Card"}
              </span>
            </button>
            <button
              onClick={toggleDetails}
              className="flex flex-col items-center gap-2 p-3 bg-white hover:bg-slate-50 rounded-2xl transition-all border border-transparent hover:border-slate-200 dark:border-white/10 active:scale-95 dark:bg-slate-800"
            >
              {showDetails[cards[currentIndex]?.id] ? (
                <EyeSlashIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <EyeIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              )}
              <span className="text-[10px] font-bold text-[#0F172A] dark:text-white uppercase tracking-widest">
                {showDetails[cards[currentIndex]?.id]
                  ? "Hide Info"
                  : "Show Info"}
              </span>
            </button>
            <button
              onClick={() => navigate("/cards")}
              className="flex flex-col items-center gap-2 p-3 bg-white hover:bg-slate-50 rounded-2xl transition-all border border-transparent hover:border-slate-200 dark:border-white/10 active:scale-95 dark:bg-slate-800"
            >
              <Cog8ToothIcon className="w-5 h-5 text-primary" />
              <span className="text-[10px] font-bold text-[#0F172A] dark:text-white uppercase tracking-widest">
                Settings
              </span>
            </button>
          </motion.div>
        )}
      </div>

      {cards.length > 1 && (
        <div className="flex justify-center gap-2 mt-6 relative z-20">
          {cards.map((_, idx) => (
            <button
              key={idx}
              onClick={(e) => {
                e.preventDefault();
                setDirection(idx > currentIndex ? 1 : -1);
                setCurrentIndex(idx);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentIndex ? "w-6 bg-primary shadow-[0_0_10px_rgba(14,197,242,0.5)]" : "w-2 bg-white hover:bg-slate-50"}`}
            />
          ))}
        </div>
      )}
      <style>{`
                .perspective-1000 { perspective: 1000px; transform-style: preserve-3d; }
            `}</style>
    </div>
  );
};

const MiniAccountCard: React.FC<{
  acc: Account;
  visuals: { img: string; color: string };
  onAccountClick: (acc: Account) => void;
  copiedId: string | null;
  handleCopy: (e: React.MouseEvent, acc: Account) => void;
  formatCurrency: (amount: number) => string;
}> = ({ acc, visuals, onAccountClick, copiedId, handleCopy, formatCurrency }) => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useTransform(mouseY, [-100, 100], [6, -6]);
  const rotateY = useTransform(mouseX, [-100, 100], [-6, 6]);

  const bgTransform = useTransform(
    [rotateX, rotateY],
    ([rx, ry]) => `scale(1.2) translateX(${-(ry as number) * 1.5}px) translateY(${(rx as number) * 1.5}px) translateZ(-15px)`
  );

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    mouseX.set(e.clientX - centerX);
    mouseY.set(e.clientY - centerY);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      onClick={() => onAccountClick(acc)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={{
        scale: 1.02,
        y: -3,
        zIndex: 10,
        boxShadow:
          "0 20px 30px -8px rgba(0,0,0,0.45), 0 0 24px 2px rgba(16,185,129,0.22), 0 0 8px rgba(255,255,255,0.1)",
      }}
      transition={{ type: "spring", stiffness: 380, damping: 22 }}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      data-keep-dark="true"
      className="relative overflow-hidden rounded-2xl group cursor-pointer border border-white/10 hover:border-emerald-400/40 transition-colors duration-300 shadow-md min-h-[90px] flex items-center p-4 transform-gpu text-white"
    >
      {/* Soft Ambient Hover Glow Layer */}
      <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-emerald-400/0 group-hover:ring-emerald-400/35 opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none z-10"></div>

      <motion.div
        className="absolute inset-[-15%] w-[130%] h-[130%] pointer-events-none transition-transform duration-300 ease-out z-0 opacity-60 group-hover:opacity-90 mix-blend-luminosity"
        style={{
          backgroundImage: `url(${visuals.img})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          transform: bgTransform,
        }}
      />
      <div
        className={`absolute inset-0 bg-gradient-to-r ${visuals.color} mix-blend-multiply opacity-90 z-0 pointer-events-none`}
      ></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 z-0 pointer-events-none"></div>

      <div className="relative z-10 w-full flex justify-between items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 bg-white/15 rounded-xl text-white border border-white/20 shadow-inner group-hover:bg-white group-hover:text-slate-900 transition-all shrink-0">
            <BankIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black text-white tracking-wide group-hover:text-emerald-300 truncate">
              {acc.nickname || acc.type}
            </p>
            <div
              className="flex items-center gap-2 mt-1"
              onClick={(e) => handleCopy(e, acc)}
            >
              <p className="text-[10px] text-slate-200 font-mono tabular-nums tracking-widest hover:text-white transition-colors bg-black/35 px-2 py-0.5 rounded-full border border-white/15">
                {acc.accountNumber}
              </p>
              {copiedId === acc.id && (
                <span className="text-[10px] font-black uppercase text-emerald-300">
                  Copied
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="font-mono tabular-nums text-lg font-black text-white">
            <SharedAnimatedCounter value={(acc?.balance || 0)} formatCurrency={formatCurrency} />
          </p>
          <p className="text-[10px] uppercase tracking-widest font-semibold text-slate-300 mt-0.5">
            Available
          </p>
        </div>
      </div>
    </motion.div>
  );
};

const AccountsWidget: React.FC<{
  accounts: Account[];
  onAccountClick: (account: Account) => void;
  isAccountsLoading?: boolean;
}> = ({ accounts, onAccountClick, isAccountsLoading }) => {
  const { formatCurrency } = useCurrency();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const navigate = useNavigate();

  if (isAccountsLoading) {
    return <AccountsWidgetSkeleton />;
  }

  const handleCopy = (e: React.MouseEvent, acc: Account) => {
    e.stopPropagation();
    navigator.clipboard.writeText(acc.accountNumber);
    setCopiedId(acc.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 2500); // Simulate network sync
  };

  const getAccountVisuals = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes("checking") || t.includes("current"))
      return {
        img: financialSkylineBg,
        color: "from-sky-600/85 via-slate-800/90 to-slate-900/95",
      };
    if (t.includes("saving"))
      return {
        img: treasuryMarbleBg || emeraldBg,
        color: "from-emerald-600/85 via-slate-800/90 to-slate-900/95",
      };
    if (t.includes("invest") || t.includes("broker"))
      return {
        img: privateBankVaultBg || indigoBg,
        color: "from-purple-600/85 via-slate-800/90 to-slate-900/95",
      };
    if (t.includes("credit"))
      return {
        img: vaultBlurBg || roseBg,
        color: "from-rose-600/85 via-slate-800/90 to-slate-900/95",
      };
    return {
      img: platinumBg || financialSkylineBg,
      color: "from-slate-700/85 to-slate-900/95",
    };
  };

  return (
    <div id="dashboard-accounts-widget" className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 h-full flex flex-col hover:border-slate-300 dark:hover:border-white/20 transition-all duration-300 shadow-xl dark:shadow-black/40 hover:shadow-2xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
        <BankIcon className="w-32 h-32 text-primary" />
      </div>

      {isSyncing && (
        <div className="absolute inset-0 bg-white dark:bg-slate-900 [2px] z-20 flex flex-col items-center justify-center animate-fade-in">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin shadow-lg"></div>
          <p className="text-[10px] uppercase tracking-widest font-bold text-primary mt-4">
            Syncing Ledger...
          </p>
        </div>
      )}

      <div className="flex justify-between items-center mb-6 relative z-10">
        <div className="flex items-center gap-2">
          <h3 className="text-xl font-black text-[#0F172A] dark:text-white tracking-tight">
            Ledgability Accounts
          </h3>
          <button
            onClick={handleSync}
            className="p-1 hover:bg-slate-200 dark:hover:bg-white rounded-full transition-colors text-[#0F172A] hover:text-primary dark:bg-slate-800"
          >
            <ArrowsRightLeftIcon
              className={`w-3 h-3 ${isSyncing ? "animate-spin" : ""}`}
            />
          </button>
        </div>
        <Link
          to="/accounts"
          className="text-[10px] font-bold text-primary uppercase tracking-widest hover:text-[#0F172A] dark:text-white transition-colors"
        >
          View All
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6 relative z-10">
        <button
          onClick={() => navigate("/deposits")}
          className="flex flex-col items-center justify-center gap-2 p-4 bg-slate-50 dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 border border-slate-200 dark:border-white/10 hover:border-emerald-500/40 rounded-2xl transition-all group shadow-sm text-emerald-600 dark:text-emerald-400 relative overflow-hidden"
        >
          <LucideArrowDownLeft className="w-6 h-6 group-hover:-translate-y-0.5 group-hover:-translate-x-0.5 transition-transform" />
          <div className="text-center">
            <span className="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 block mb-0.5">
              Deposit
            </span>
          </div>
        </button>
        <button
          onClick={() => navigate("/withdrawals")}
          className="flex flex-col items-center justify-center gap-2 p-4 bg-slate-50 dark:bg-slate-900 hover:bg-sky-50 dark:hover:bg-sky-500/10 border border-slate-200 dark:border-white/10 hover:border-sky-500/40 rounded-2xl transition-all group shadow-sm text-sky-600 dark:text-sky-400 relative overflow-hidden"
        >
          <LucideArrowUpRight className="w-6 h-6 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform" />
          <div className="text-center">
            <span className="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 block mb-0.5">
              Withdraw
            </span>
          </div>
        </button>
      </div>

      <div className="space-y-4 flex-grow overflow-y-auto custom-scrollbar pr-2 relative z-10">
        {accounts.slice(0, 3).map((acc) => {
          const visuals = getAccountVisuals(acc.type);
          return (
            <MiniAccountCard
              key={acc.id}
              acc={acc}
              visuals={visuals}
              onAccountClick={onAccountClick}
              copiedId={copiedId}
              handleCopy={handleCopy}
              formatCurrency={formatCurrency}
            />
          );
        })}
      </div>
    </div>
  );
};

const CryptoWatchlistWidget: React.FC<{ cryptoAssets: CryptoAsset[] }> = ({
  cryptoAssets: initialAssets,
}) => {
  const [assets, setAssets] = useState(initialAssets);

  useEffect(() => {
    // Find matching symbols for Binance
    const supportedSymbols = initialAssets.map((a) => a.symbol + "USDT");

    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket("wss://stream.binance.com:9443/ws/!ticker@arr");
      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (Array.isArray(data)) {
          setAssets((prevAssets) => {
            let updated = false;
            const newAssets = prevAssets.map((asset) => {
              const ticker = data.find((t) => t.s === asset.symbol + "USDT");
              if (ticker) {
                updated = true;
                const newPrice = parseFloat(ticker.c);
                const newChange = parseFloat(ticker.P); // price change percent
                const newHistory = [...asset.priceHistory.slice(1), newPrice];
                return {
                  ...asset,
                  price: newPrice,
                  change24h: newChange,
                  priceHistory: newHistory,
                };
              }
              return asset;
            });
            return updated ? newAssets : prevAssets;
          });
        }
      };
    } catch (error) {
      console.error("Binance WS error:", error);
    }

    return () => {
      if (ws) ws.close();
    };
  }, []);

  return (
    <div className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 h-full flex flex-col hover:border-slate-300 dark:hover:border-white/20 transition-all duration-300 shadow-xl dark:shadow-black/40 hover:shadow-2xl relative overflow-hidden">
      <div className="flex justify-between items-center mb-6 relative z-10">
        <h3 className="text-xl font-black text-[#0F172A] dark:text-white tracking-tight">
          Live Watchlist
        </h3>
        <Link
          to="/crypto"
          className="text-[10px] font-bold text-primary uppercase tracking-widest hover:text-[#0F172A] dark:text-white transition-colors"
        >
          Trade
        </Link>
      </div>
      <div className="space-y-4 flex-grow overflow-y-auto custom-scrollbar pr-2 relative z-10">
        {assets.slice(0, 3).map((asset) => (
          <Link
            key={asset.id}
            to="/crypto"
            className="flex justify-between items-center p-3 rounded-xl bg-white border border-slate-100 dark:border-white/10 hover:border-primary/30 hover:bg-white transition-all group cursor-pointer dark:bg-slate-800"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <asset.icon className="w-8 h-8 rounded-full bg-white dark:bg-slate-900 p-1.5 text-[#0F172A] dark:text-white group-hover:scale-110 transition-transform" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                  {asset.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tracking-wider">
                  {asset.symbol}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white">
                $
                {asset.price.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
              <p
                className={`text-[11px] font-bold tabular-nums tracking-wider ${asset.change24h >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}
              >
                {asset.change24h >= 0 ? "+" : ""}
                {asset.change24h.toFixed(2)}%
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

const TasksWidget: React.FC<{
  tasks: Task[];
  toggleTask?: (id: string) => void;
}> = ({ tasks, toggleTask }) => {
  const highPriorityTasks = useMemo(
    () =>
      tasks.filter((t) => t.priority === "High" && !t.completed).slice(0, 3),
    [tasks],
  );

  const completionScore = useMemo(() => {
    if (tasks.length === 0) return 0;
    const completed = tasks.filter((t) => t.completed).length;
    return Math.round((completed / tasks.length) * 100);
  }, [tasks]);

  return (
    <div className="bg-white dark:bg-[#0c121e] border border-slate-200 dark:border-white/10 rounded-[2.5rem] p-8 h-full flex flex-col hover:border-slate-300 dark:hover:border-white/20 transition-all duration-300 shadow-xl dark:shadow-black/40 hover:shadow-2xl relative overflow-hidden">
      {highPriorityTasks.length === 0 && (
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent pointer-events-none" />
      )}
      <div className="flex justify-between items-center mb-6 relative z-10">
        <h3 className="text-xl font-black text-[#0F172A] dark:text-white tracking-tight">
          Priority Tasks
        </h3>
        <div className="flex items-center gap-3">
          <div
            className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-[10px] font-bold text-[#0F172A] dark:text-white"
            title="Completion Score"
          >
            {completionScore}%
          </div>
          <Link
            to="/tasks"
            className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            View All
          </Link>
        </div>
      </div>
      {highPriorityTasks.length > 0 ? (
        <div className="space-y-3 flex-grow overflow-y-auto custom-scrollbar pr-2 relative z-10">
          {highPriorityTasks.map((task) => (
            <div
              key={task.id}
              className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 hover:border-emerald-500/40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all group"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    if (toggleTask) toggleTask(task.id);
                  }}
                  className="p-2 shrink-0 rounded-lg bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/20 hover:bg-red-600 hover:text-white transition-all focus:outline-none"
                  title="Mark as completed"
                >
                  <FlagIcon className="w-4 h-4" />
                </button>
                <Link to="/tasks" className="min-w-0 flex-1 hover:opacity-80">
                  <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors truncate">
                    {task.text}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold flex items-center gap-1">
                    <ClockIcon className="w-3 h-3" />
                    Due:{" "}
                    {task.dueDate
                      ? new Date(task.dueDate).toLocaleDateString()
                      : "No Date"}
                  </p>
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex-grow flex flex-col items-center justify-center text-[#0F172A] text-xs font-bold uppercase tracking-widest gap-2 opacity-70 relative z-10">
          <CheckCircleIcon className="w-8 h-8 text-emerald-400" />
          <span className="text-emerald-500">All Caught Up</span>
        </div>
      )}
    </div>
  );
};

const RecentActivityWidget: React.FC<{ transactions: Transaction[] }> = ({
  transactions,
}) => {
  const { formatCurrency } = useCurrency();
  const [isSyncing, setIsSyncing] = React.useState(false);

  React.useEffect(() => {
    const handleSync = () => {
      setIsSyncing(true);
      const timer = setTimeout(() => setIsSyncing(false), 2500);
      return () => clearTimeout(timer);
    };
    window.addEventListener("BALANCE_ADJUSTMENT_TRIGGERED", handleSync);
    return () => window.removeEventListener("BALANCE_ADJUSTMENT_TRIGGERED", handleSync);
  }, []);

  return (
    <div className={`bg-white dark:bg-[#0c121e] rounded-[2.5rem] p-8 h-full flex flex-col transition-all duration-500 shadow-xl dark:shadow-black/40 hover:shadow-2xl relative overflow-hidden border ${isSyncing ? "border-emerald-500 ring-2 ring-emerald-500/30 scale-[1.01] bg-emerald-500/[0.02] dark:bg-emerald-500/[0.01]" : "border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"}`}>
      <div className="flex justify-between items-center mb-6 relative z-10">
        <h3 className="text-xl font-black text-[#0F172A] dark:text-white tracking-tight">
          Recent Activity
        </h3>
        <Link
          to="/history"
          className="text-[10px] font-bold text-primary uppercase tracking-widest hover:text-[#0F172A] dark:text-white transition-colors"
        >
          Full Ledger
        </Link>
      </div>
      {transactions.length > 0 ? (
        <div className="space-y-3 flex-grow overflow-y-auto custom-scrollbar pr-2 relative z-10">
          {transactions.slice(0, 5).map((tx) => {
            const rawStatusStr = String(tx.status || "").toLowerCase();
            const isCompleted =
              tx.status === TransactionStatus.COMPLETED ||
              tx.status === TransactionStatus.FUNDS_ARRIVED ||
              tx.status === TransactionStatus.CLEARANCE_GRANTED ||
              rawStatusStr === "completed";
            const statusLabel = isCompleted ? "Completed" : "Pending";
            const submittedDate = new Date(
              tx.statusTimestamps?.[TransactionStatus.SUBMITTED] ||
                tx.createdAt ||
                tx.timestamp ||
                Date.now(),
            );
            return (
              <div
                key={tx.id}
                className="flex justify-between items-center gap-3 p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 hover:border-primary/40 transition-all group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`p-2.5 rounded-xl border shrink-0 transition-colors ${
                      tx.type === "credit"
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                        : "bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white border-slate-200 dark:border-white/10"
                    }`}
                  >
                    {tx.type === "credit" ? (
                      <ArrowDownCircleIcon className="w-5 h-5" />
                    ) : (
                      <ArrowUpCircleIcon className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] dark:text-white group-hover:text-primary transition-colors tracking-tight truncate">
                      {tx.description}
                    </p>
                    <div className="flex items-center gap-2.5 mt-1 flex-wrap text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {submittedDate.toLocaleDateString()}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isCompleted
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isCompleted ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                        />
                        {statusLabel}
                      </span>
                      {tx.category && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          · {String(tx.category)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`font-mono tabular-nums text-sm font-bold ${
                      tx.type === "credit"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-[#0F172A] dark:text-white"
                    }`}
                  >
                    {tx.type === "credit" ? "+" : "-"}
                    {formatCurrency(
                      tx.type === "credit"
                        ? tx.sendAmount
                        : tx.sendAmount + (tx.fee || 0),
                    )}
                  </p>
                  <Link
                    to="/history"
                    className="text-[11px] font-semibold text-primary hover:underline mt-0.5 inline-block"
                  >
                    Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex-grow flex flex-col items-center justify-center text-[#0F172A] text-xs font-bold uppercase tracking-widest gap-3 opacity-70 relative z-10">
          <LucideRefreshCw className="w-8 h-8 text-primary" />
          <span>No recent activity</span>
        </div>
      )}
    </div>
  );
};

const AnimatedCounter: React.FC<{
  value: number;
  formatCurrency: (v: number) => string;
  className?: string;
}> = ({ value, formatCurrency, className = "" }) => {
  const [displayValue, setDisplayValue] = useState(0); // Start at 0 to animate fully on load
  const [animKey, setAnimKey] = useState(0);
  const prevValueRef = useRef<number>(value);

  useEffect(() => {
    if (prevValueRef.current !== value) {
      setAnimKey(prev => prev + 1);
      prevValueRef.current = value;
    }

    let startTimestamp: number | null = null;
    let animationFrameId: number;
    const duration = 1200; // 1.2s smooth count up
    const startValue = displayValue;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);

      // easeOutExpo
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

      setDisplayValue(startValue + (value - startValue) * easeProgress);

      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(step);
      }
    };

    animationFrameId = window.requestAnimationFrame(step);

    return () => window.cancelAnimationFrame(animationFrameId);
  }, [value]);

  return (
    <span
      key={animKey}
      className={`inline-block transition-all transform-gpu duration-700 ease-out animate-balance-fade-up animate-in fade-in slide-in-from-bottom-2 ${className}`}
    >
      {formatCurrency(displayValue)}
    </span>
  );
};

const NetWorthCard: React.FC<
  Pick<
    DashboardProps,
    | "userProfile"
    | "totalNetWorth"
    | "portfolioChange24h"
    | "displayCurrency"
    | "onOpenCurrencyConverter"
    | "onOpenReceive"
    | "accounts"
    | "onOpenSendMoneyFlow"
    | "btcBalance"
    | "cryptoAssets"
    | "isAccountsLoading"
  > & {
    isVisible: boolean;
    onToggle: () => void;
    onOpenScanReceipt: () => void;
    onOpenQrPay: () => void;
  }
> = ({
  userProfile,
  totalNetWorth,
  portfolioChange24h,
  displayCurrency = "USD",
  isVisible,
  onToggle,
  onOpenCurrencyConverter,
  onOpenReceive,
  accounts,
  onOpenSendMoneyFlow,
  btcBalance = 0,
  cryptoAssets = [],
  isAccountsLoading,
  onOpenScanReceipt,
  onOpenQrPay,
}) => {
  const {
    formatCurrency,
    displayCurrency: currentCurrency,
    rates,
  } = useCurrency();
  const { isDark } = useTheme();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [now, setNow] = useState(new Date());
  const [tickerIndex, setTickerIndex] = useState(0);
  const [bgIndex, setBgIndex] = useState(0);
  const [showAccountNum, setShowAccountNum] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showCardsLink, setShowCardsLink] = useState(false);
  const [isNetWorthPulsing, setIsNetWorthPulsing] = useState(false);

  const primaryAccount =
    accounts.find((a) => a.type === AccountType.CHECKING) || accounts[0];
  const accountNumber = primaryAccount
    ? primaryAccount.fullAccountNumber || primaryAccount.accountNumber
    : "32881903811";
  const maskedNumber = primaryAccount
    ? `**** ${primaryAccount.accountNumber.slice(-4)}`
    : "**** 3811";
  const TICKER_CURRENCIES = [
    "EUR",
    "GBP",
    "BTC",
    "JPY",
    "CHF",
    "CAD",
    "AUD",
    "CNY",
  ];

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || NET_WORTH_BACKGROUNDS.length <= 1) return;
    const interval = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % NET_WORTH_BACKGROUNDS.length);
    }, 9000);
    return () => clearInterval(interval);
  }, [prefersReducedMotion]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % TICKER_CURRENCIES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!totalNetWorth) return;
    setIsNetWorthPulsing(true);
    const timer = setTimeout(() => setIsNetWorthPulsing(false), 1200);
    return () => clearTimeout(timer);
  }, [totalNetWorth]);

  const getGreeting = () => {
    const hour = now.getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Calculate ticker values
  const targetCode = TICKER_CURRENCIES[tickerIndex];
  const rate = rates[targetCode] || EXCHANGE_RATES[targetCode] || 0;
  const convertedTickerVal = totalNetWorth * rate;

  let displayTickerVal = "";
  if (targetCode === "BTC") {
    displayTickerVal = `₿ ${convertedTickerVal.toFixed(4)}`;
  } else {
    try {
      displayTickerVal = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: targetCode,
      }).format(convertedTickerVal);
    } catch {
      displayTickerVal = `${targetCode} ${convertedTickerVal.toFixed(2)}`;
    }
  }

  const activeNetWorthBg = NET_WORTH_BACKGROUNDS[bgIndex % NET_WORTH_BACKGROUNDS.length];

  return (
    <div
      id="dashboard-networth-card"
      className={`relative h-full flex flex-col justify-between overflow-hidden bg-white dark:bg-[#0B0F19] text-slate-900 dark:text-white font-sans min-h-[500px] xl:min-h-[540px] rounded-3xl transition-colors duration-300 border shadow-sm ${
        isNetWorthPulsing
          ? "border-emerald-500/70 ring-4 ring-emerald-500/15"
          : "border-slate-200 dark:border-slate-800"
      }`}
    >
      {/* Institutional Rotating Photography Backdrop */}
      <div
        data-native-theme="true"
        aria-hidden="true"
        className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none"
      >
        <AnimatePresence mode="sync" initial={false}>
          <motion.img
            key={`nw-bg-${bgIndex}`}
            src={activeNetWorthBg}
            alt=""
            initial={{ opacity: 0, scale: prefersReducedMotion ? 1.02 : 1.02 }}
            animate={{
              opacity: isDark ? 0.42 : 0.34,
              scale: prefersReducedMotion ? 1.02 : 1.09,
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
              ? "bg-gradient-to-br from-[#0B0F19]/88 via-[#0B0F19]/70 to-[#060911]/88"
              : "bg-gradient-to-br from-white/88 via-white/74 to-slate-100/86"
          }`}
        />
        <div
          className={`absolute inset-0 transition-colors duration-500 ${
            isDark
              ? "bg-gradient-to-t from-[#0B0F19]/94 via-transparent to-[#0B0F19]/65"
              : "bg-gradient-to-t from-white/92 via-white/30 to-white/75"
          }`}
        />
      </div>

      {/* Subtle Architectural Top Accent */}
      <div className="relative z-10 top-0 inset-x-0 h-[2px] bg-gradient-to-r from-emerald-600/80 via-slate-400/25 to-transparent" />

      {/* Content Layer */}
      <div className="relative z-10 flex flex-col h-full justify-between overflow-y-auto custom-scrollbar p-6 sm:p-8 lg:p-10">
        {/* Top Row: Clean Unboxed Profile Greeting & Date/Time */}
        <div className="flex flex-wrap justify-between items-start gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <img
                src={userProfile.profilePictureUrl}
                alt={userProfile.name}
                className="w-12 h-12 rounded-full border border-slate-200 dark:border-slate-700 object-cover"
              />
              <div className="absolute -bottom-0.5 -right-0.5 bg-emerald-500 border-2 border-white dark:border-[#0B0F19] rounded-full w-3 h-3" />
            </div>
            {isAccountsLoading ? (
              <div className="w-36 h-10 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
            ) : (
              <div>
                <p className="text-xs font-semibold tracking-wide text-emerald-700 dark:text-emerald-400">
                  {getGreeting()}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white font-serif">
                    {userProfile.name.split(" ")[0]}
                  </p>
                  <OfficialAssetBadge
                    assetKey="verifiedBlueBadge"
                    surface={isDark ? "dark" : "light"}
                    sizeClass="w-6 h-6 sm:w-7 sm:h-7"
                    title="Certified KYC Verified Account"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="text-right">
            <p className="text-lg sm:text-xl font-bold tracking-tight font-mono tabular-nums leading-none text-slate-900 dark:text-white">
              {now.toLocaleTimeString("en-US", { hour12: false })}
            </p>
            <p className="text-xs font-medium mt-1 text-slate-600 dark:text-slate-400">
              {now.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
        </div>

        {/* Balance Section */}
        <div className="mt-7 mb-5 relative">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <p className="text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-emerald-700 dark:text-emerald-400">
                Total Net Worth
              </p>
              <OfficialAssetBadge
                assetKey="verifiedBlueBadge"
                surface={isDark ? "dark" : "light"}
                sizeClass="w-7 h-7 sm:w-8 sm:h-8"
                title="Certified KYC & Sovereign Ledger Verified"
              />
            </div>
            <button
              onClick={onToggle}
              aria-label={isVisible ? "Hide Total Net Worth" : "Show Total Net Worth"}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {isVisible ? (
                <EyeIcon className="w-4 h-4" />
              ) : (
                <EyeSlashIcon className="w-4 h-4" />
              )}
            </button>
          </div>

          {isAccountsLoading ? (
            <div className="w-60 h-12 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse mt-2" />
          ) : (
            <h1
              className={`text-4xl sm:text-5xl md:text-6xl font-black tracking-tight tabular-nums transition-all duration-300 break-words ${
                !isVisible
                  ? "blur-md opacity-60 text-slate-900 dark:text-white"
                  : isNetWorthPulsing
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-slate-950 dark:text-white"
              }`}
            >
              {isVisible ? (
                <AnimatedCounter
                  value={totalNetWorth}
                  formatCurrency={formatCurrency}
                />
              ) : (
                "$ ••••••••"
              )}
            </h1>
          )}

          {/* Clean Multi-Currency Equivalence */}
          {isVisible && !isAccountsLoading && (
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                ≈ {displayTickerVal}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-slate-600 dark:text-slate-400">
                1 USD = {rate.toFixed(targetCode === "BTC" ? 8 : 4)} {targetCode}
              </span>
            </div>
          )}
        </div>

        {/* Action Widgets */}
        <div className="space-y-4 mt-auto">
          {/* BTC Wallet Widget */}
          <div className="bg-white/80 dark:bg-slate-900/75 backdrop-blur-md rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 border border-slate-200/80 dark:border-slate-800 relative overflow-hidden">
            <div className="flex flex-col gap-3 w-full md:w-auto z-10">
              <div className="flex items-center gap-3">
                <div className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm">
                  <BtcIcon className="w-6 h-6 text-[#F7931A]" />
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mb-0.5">
                    Bitcoin Holdings
                  </p>
                  <p className="text-xl font-black tracking-tight tabular-nums text-slate-900 dark:text-white leading-none mb-1.5">
                    5.039701{" "}
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      BTC
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-300 font-bold uppercase tracking-wide bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20 w-fit">
                      ≈{" "}
                      {formatCurrency(
                        5.039701 *
                          (cryptoAssets.find((c) => c.id === "btc")?.price ||
                            64230.5),
                      )}{" "}
                      USD
                    </p>
                    <button
                      onClick={() =>
                        onOpenCurrencyConverter && onOpenCurrencyConverter()
                      }
                      className="px-2.5 py-0.5 bg-white dark:bg-slate-900 rounded text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-1 border border-slate-200 dark:border-white/10 shadow-sm text-slate-800 dark:text-white cursor-pointer"
                    >
                      <ArrowsRightLeftIcon className="w-3 h-3" /> Trade
                    </button>
                  </div>
                </div>
              </div>

              {/* Other Cryptos */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {cryptoAssets
                  .filter((c) => c.id !== "btc")
                  .slice(0, 3)
                  .map((crypto) => {
                    const holdings: Record<string, number> = {
                      eth: 12.45,
                      sol: 145.2,
                      ada: 5000,
                    };
                    const amount = holdings[crypto.id] || 0;
                    if (amount === 0) return null;
                    return (
                      <div
                        key={crypto.id}
                        className="flex items-center gap-2 bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5 border border-slate-200 dark:border-white/10"
                      >
                        <crypto.icon className="w-4 h-4 shrink-0" />
                        <div className="flex flex-col">
                          <span className="text-[11px] font-bold tabular-nums text-slate-900 dark:text-white leading-none">
                            {amount} {crypto.symbol}
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 leading-none mt-1">
                            ≈ {formatCurrency(amount * crypto.price)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="flex gap-2 w-full md:w-auto justify-start md:justify-end z-10 mt-1 md:mt-0 flex-wrap">
              <button
                onClick={() => onOpenQrPay && onOpenQrPay()}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold transition-all flex flex-col items-center gap-1 min-w-[74px] shadow-sm active:scale-95 cursor-pointer"
              >
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5zM13.5 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5z" />
                </svg>
                <span className="whitespace-nowrap text-white">Scan &amp; Pay</span>
              </button>
              <button
                onClick={() => onOpenReceive && onOpenReceive()}
                className="px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-white rounded-xl text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition-all flex flex-col items-center gap-1 min-w-[66px] border border-slate-200 dark:border-white/10 shadow-sm active:scale-95 cursor-pointer"
              >
                <QrCodeIcon className="w-4 h-4" />
                <span className="whitespace-nowrap">Request QR</span>
              </button>
              <button
                onClick={() =>
                  onOpenSendMoneyFlow && onOpenSendMoneyFlow("send")
                }
                className="px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-white rounded-xl text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition-all flex flex-col items-center gap-1 min-w-[60px] border border-slate-200 dark:border-white/10 shadow-sm active:scale-95 cursor-pointer"
              >
                <ArrowUpCircleIcon className="w-4 h-4" />
                <span>Send</span>
              </button>
              <Link
                to="/wire-transfer"
                className="px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-white rounded-xl text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition-all flex flex-col items-center gap-1 min-w-[60px] border border-slate-200 dark:border-white/10 shadow-sm active:scale-95"
              >
                <GlobeAmericasIcon className="w-4 h-4" />
                <span>Wire</span>
              </Link>
              <button
                onClick={() =>
                  onOpenCurrencyConverter && onOpenCurrencyConverter()
                }
                className="px-3 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-white rounded-xl text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition-all flex flex-col items-center gap-1 min-w-[60px] border border-slate-200 dark:border-white/10 shadow-sm active:scale-95 cursor-pointer"
              >
                <ArrowsRightLeftIcon className="w-4 h-4" />
                <span>Swap</span>
              </button>
            </div>
          </div>

          {/* Account Number Widget */}
          <div className="bg-white/80 dark:bg-slate-900/75 backdrop-blur-md rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div
                className="shrink-0 relative cursor-pointer group"
                onClick={() => setShowCardsLink(!showCardsLink)}
              >
                <div
                  className="w-14 h-9 rounded-lg bg-gradient-to-br from-slate-800 via-emerald-700 to-slate-900 shadow-md border border-white/20 rotate-[-6deg] absolute -top-1 -left-1 z-10 flex items-center justify-center group-hover:scale-105 group-hover:rotate-[-3deg] transition-all duration-300"
                >
                  <CreditCardIcon className="w-5 h-5 text-white" />
                </div>
                <div className="w-14 h-9 rounded-lg bg-slate-200 dark:bg-slate-700 shadow-sm border border-slate-300 dark:border-white/10 rotate-[6deg]"></div>

                <AnimatePresence>
                  {showCardsLink && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8, y: 10 }}
                      className="absolute top-12 left-0 z-50 whitespace-nowrap"
                    >
                      <Link
                        to="/cards"
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                        className="bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-3 py-1.5 rounded-lg text-xs font-bold shadow-xl flex items-center gap-1.5 transition-colors border border-slate-700 dark:border-slate-200"
                      >
                        <CreditCardIcon className="w-3.5 h-3.5" />
                        View Cards
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="pl-2 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">
                    {primaryAccount ? primaryAccount.type : "Business"} Account
                  </p>
                  {copied && (
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold animate-fade-in">
                      COPIED
                    </span>
                  )}
                </div>
                <div
                  className="flex items-center gap-2 mt-0.5 group cursor-pointer"
                  onClick={handleCopyAccount}
                >
                  <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums tracking-widest leading-none">
                    {showAccountNum ? accountNumber : maskedNumber}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowAccountNum(!showAccountNum);
                    }}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                    aria-label="Toggle account number visibility"
                  >
                    {showAccountNum ? (
                      <EyeSlashIcon className="w-3.5 h-3.5" />
                    ) : (
                      <EyeIcon className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <ClipboardDocumentIcon className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 w-full md:w-auto justify-end flex-wrap">
              <span className="hidden sm:inline-flex bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 rounded-full text-[11px] font-bold items-center gap-1.5 border border-emerald-200 dark:border-emerald-500/20 uppercase tracking-wide">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Active
              </span>
              <button
                onClick={onOpenScanReceipt}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition-colors shadow-sm cursor-pointer"
              >
                <LucideCamera className="w-4 h-4 text-white" />
                <span className="whitespace-nowrap text-white">
                  Scan Receipt
                </span>
              </button>
              <button
                onClick={() =>
                  onOpenSendMoneyFlow && onOpenSendMoneyFlow("deposit")
                }
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-colors shadow-sm cursor-pointer"
              >
                <WalletIcon className="w-4 h-4 text-white" />
                <span className="whitespace-nowrap text-white">
                  Top up
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Dashboard: React.FC<DashboardProps> = (props) => {
  const [isBalanceVisible, setIsBalanceVisible] = useState(true);

  // Predictive Analysis Feature
  const [predictiveThreshold, setPredictiveThreshold] = useState(() => {
    return Number(localStorage.getItem('fpb_predictive_threshold') || 500);
  });
  
  const predictiveOutflowMetrics = useMemo(() => {
    if (!props.accounts.length || !props.transactions.length) {
      return { isActive: false, dailyBurnRate: 0 };
    }
    
    // Calculate recent transaction cadence (last 14 days)
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    
    const recentOutflows = props.transactions.filter(t => {
      const txDateStr = t.statusTimestamps?.[TransactionStatus.SUBMITTED] || t.statusTimestamps?.['Submitted'] || t.scheduledDate || Date.now();
      return new Date(txDateStr) >= twoWeeksAgo && 
             (t.accountId === props.accounts[0].id) &&
             t.sendAmount > 0;
    });
    
    const totalOutflows = recentOutflows.reduce((sum, t) => sum + t.sendAmount, 0);
    const dailyBurnRate = totalOutflows / 14;
    
    // Project 3 days into the future
    const projectedBalance = props.accounts[0].balance - (dailyBurnRate * 3);
    const isActive = projectedBalance < predictiveThreshold && props.accounts[0].balance >= predictiveThreshold;
    
    return { isActive, dailyBurnRate };
  }, [props.accounts, props.transactions, predictiveThreshold]);

  const isPredictiveWarningActive = predictiveOutflowMetrics.isActive;

  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isScanReceiptOpen, setIsScanReceiptOpen] = useState(false);
  const [receiptToast, setReceiptToast] = useState<string | null>(null);

  // Unfinished Transactions & Clearance State
  const pendingClearanceTxs = useMemo(() => {
    return (props.transactions || []).filter(t => 
      t.status === TransactionStatus.PAUSED_ON_HOLD ||
      t.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION ||
      t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
      t.status === TransactionStatus.SUBMITTED ||
      t.status === TransactionStatus.PROCESSING
    );
  }, [props.transactions]);

  const [resumeModalTx, setResumeModalTx] = useState<Transaction | null>(null);
  const [dashProofScannerTx, setDashProofScannerTx] = useState<Transaction | null>(null);
  const [resumeProofInput, setResumeProofInput] = useState<string>('');
  const [resumeCodeInput, setResumeCodeInput] = useState<string>('');
  const [isSubmittingResume, setIsSubmittingResume] = useState(false);

  const { isUpdatingLedger } = useRealTimeLedger(
    props.userProfile,
    props.accounts,
    (type, title, msg) => {
      setReceiptToast(msg);
    }
  );

  // Funds clearance live tracking states
  const [staticProgress, setStaticProgress] = useState(68.14);
  const [complianceRequestSent, setComplianceRequestSent] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setStaticProgress(prev => {
        if (prev >= 100) return 100;
        return parseFloat((prev + Math.random() * 0.04).toFixed(2));
      });
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  // QR Scan and Pay advanced modal state
  const [isQrPayOpen, setIsQrPayOpen] = useState(false);
  const [qrPayStep, setQrPayStep] = useState<"scan" | "details" | "authorizing" | "processing" | "success">("scan");
  const [scannedMerchant, setScannedMerchant] = useState<{
    name: string;
    accountNumber: string;
    amount: number;
    reference: string;
    bankName: string;
    description: string;
    category?: string;
  } | null>(null);
  const [qrPayAmount, setQrPayAmount] = useState<string>("");
  const [qrSelectedAccount, setQrSelectedAccount] = useState<Account | null>(null);
  const [qrRoutingTier, setQrRoutingTier] = useState<"standard" | "rollup" | "atomic">("atomic");
  const [processingLogs, setProcessingLogs] = useState<string[]>([]);
  const [paymentTxHash, setPaymentTxHash] = useState<string>("");
  const [paymentTimestamp, setPaymentTimestamp] = useState<string>("");

  const handleOpenQrPay = () => {
    setQrSelectedAccount(props.accounts[0] || null);
    setQrPayStep("scan");
    setScannedMerchant(null);
    setQrPayAmount("");
    setProcessingLogs([]);
    setIsQrPayOpen(true);
  };

  const DEMO_MERCHANTS = [
    {
      name: "Geneva Haute Horlogerie SA",
      accountNumber: "CH-GVA-8820-9182",
      amount: 18400,
      reference: "INV-CH-9182",
      bankName: "Banque Privée de Genève",
      description: "Chronograph Calibre 8802 Master Edition Luxury Purchase",
      category: "Shopping"
    },
    {
      name: "Imperial Alpine Resort, St. Moritz",
      accountNumber: "CH-STM-4402-1209",
      amount: 8200,
      reference: "RES-STM-1209",
      bankName: "Sovereign Alpine Trust",
      description: "Elite Penthouse Suite & Heliport Ground Sync (5 Nights)",
      category: "Travel"
    },
    {
      name: "L'Ambroisie, Place des Vosges",
      accountNumber: "FR-PAR-9022-7711",
      amount: 1250,
      reference: "DIN-FR-7711",
      bankName: "Crédit Agricole d'Elite",
      description: "Exclusive Sommelier Tasting Degustation & Cover",
      category: "Dining"
    },
    {
      name: "Sovereign Jet Charter Zurich",
      accountNumber: "CH-ZRH-1102-4499",
      amount: 35000,
      reference: "FLY-ZRH-4499",
      bankName: "Nordic Aviation Clearing",
      description: "Gulfstream G650 Private Flight Sync (ZRH - JFK - GVA)",
      category: "Travel"
    }
  ];

  const { formatCurrency } = useCurrency();

  // Clear toast dynamically after 5s
  useEffect(() => {
    if (receiptToast) {
      const t = setTimeout(() => setReceiptToast(null), 5000);
      return () => clearTimeout(t);
    }
  }, [receiptToast]);

  const enhancedCards = useMemo(() => {
    const baseCards = props.cards;
    if (baseCards.length >= 3) return baseCards;

    const mock1: Card = {
      ...baseCards[0],
      id: "mock_obsidian",
      lastFour: "8829",
      cardType: "CREDIT",
      network: "Mastercard",
      cardholderName: props.userProfile.name,
    };
    const mock2: Card = {
      ...baseCards[0],
      id: "mock_platinum",
      lastFour: "4401",
      cardType: "DEBIT",
      network: "Visa",
      cardholderName: props.userProfile.name,
    };

    return [...baseCards, mock1, mock2];
  }, [props.cards, props.userProfile.name]);

  // Find clearance-eligible transactions
  const clearanceTransactions = useMemo(() => {
    return props.transactions.filter(tx => 
        tx.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
        (tx.category as any) === 'Inheritance Funds' || 
        tx.description?.includes('Inheritance') || 
        tx.description?.includes('Real Estate') || 
        tx.description?.includes('Pension') || 
        tx.description?.includes('Salary')
    );
  }, [props.transactions]);

  return (
    <>
      <CelebrationBanner customerName={props.userProfile?.name} />

      <DashboardBanners 
        verificationLevel={props.verificationLevel}
        tasks={props.tasks}
        userName={props.userProfile.name}
        totalNetWorth={props.totalNetWorth}
        customBanner={props.userProfile?.customBanner}
      />

      <AnimatePresence>
        {isUpdatingLedger && (
          <motion.div
            initial={{ opacity: 0, y: -20, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -20, height: 0 }}
            className="mb-6 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 p-4 rounded-2xl flex items-center justify-between gap-4 overflow-hidden"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/15 rounded-xl animate-spin shrink-0">
                <LucideRefreshCw className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              </div>
              <div>
                <h4 className="text-emerald-800 dark:text-emerald-300 font-bold text-sm tracking-tight">
                  Clearinghouse Ledger Reconciliation In Progress
                </h4>
                <p className="text-slate-700 dark:text-slate-200 text-xs mt-0.5">
                  The institutional clearinghouse is updating the Global Ledger in real-time. Balance reconciliation is pending final settlement.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-[11px] font-mono text-emerald-800 dark:text-emerald-300 uppercase tracking-widest font-bold whitespace-nowrap">
                SYNCING LEDGER
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unfinished / Pending Clearance Banner */}
      {pendingClearanceTxs.length > 0 && (
        <div className="mb-6 animate-fade-in-up bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-500/30 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 bg-amber-500/15 border border-amber-500/30 rounded-xl text-amber-700 dark:text-amber-300 shrink-0 mt-0.5">
              <ShieldCheckIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-amber-800 dark:text-amber-300 font-black text-sm uppercase tracking-wider">
                  Unfinished Clearance Transfer ({pendingClearanceTxs.length})
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 uppercase">
                  Action Needed
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-200 text-xs font-medium mt-1 max-w-2xl leading-relaxed">
                You have {pendingClearanceTxs.length} transfer{pendingClearanceTxs.length > 1 ? 's' : ''} currently awaiting verification or compliance clearance on the Global Ledger node ({pendingClearanceTxs[0].recipient?.fullName || 'Beneficiary'} - {formatCurrency(pendingClearanceTxs[0].sendAmount)}). Resume to upload proof or finalize.
              </p>
            </div>
          </div>
          <button
            onClick={() => setResumeModalTx(pendingClearanceTxs[0])}
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-sm shrink-0 self-start md:self-center cursor-pointer"
          >
            Resume Transaction
          </button>
        </div>
      )}

      {/* Predictive Analysis Warning */}
      {isPredictiveWarningActive && (
        <div className="mb-6 animate-fade-in-up bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/30 p-5 rounded-2xl flex items-start gap-4">
          <div className="p-2.5 bg-amber-500/15 rounded-full mt-0.5 shrink-0">
            <LucideTrendingDown className="w-6 h-6 text-amber-700 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="text-amber-800 dark:text-amber-300 font-bold text-base mb-1 tracking-tight">
              Predictive Balance Alert
            </h3>
            <p className="text-slate-700 dark:text-slate-200 text-sm font-medium leading-relaxed">
              Based on your recent transaction cadence, your {props.accounts[0]?.nickname || "primary account"} balance is projected to fall below your defined threshold of {formatCurrency(predictiveThreshold)} within the next 3 days. 
              Current daily outflow rate: {formatCurrency(predictiveOutflowMetrics.dailyBurnRate)}/day.
            </p>
          </div>
        </div>
      )}

      <div className="animate-fade-in-up grid grid-cols-1 lg:grid-cols-12 gap-6 pb-12">
        {/* ROW 1: Header / Net Worth Summary */}
        <div className="lg:col-span-8 min-h-0 md:min-h-[500px] xl:min-h-[540px]">
          {props.isAccountsLoading ? (
            <NetWorthCardSkeleton />
          ) : (
            <NetWorthCard
              userProfile={props.userProfile}
              totalNetWorth={props.totalNetWorth}
              portfolioChange24h={props.portfolioChange24h}
              displayCurrency={props.displayCurrency}
              isVisible={isBalanceVisible}
              onToggle={() => setIsBalanceVisible((v) => !v)}
              onOpenCurrencyConverter={props.onOpenCurrencyConverter}
              accounts={props.accounts}
              onOpenSendMoneyFlow={props.onOpenSendMoneyFlow}
              onOpenReceive={props.onOpenReceive}
              btcBalance={props.btcBalance}
              cryptoAssets={props.cryptoAssets}
              isAccountsLoading={props.isAccountsLoading}
              onOpenScanReceipt={() => setIsScanReceiptOpen(true)}
              onOpenQrPay={handleOpenQrPay}
            />
          )}
        </div>
        
        {/* ROW 1.5: Adopted Grids for Insights */}
        <div className="lg:col-span-4 flex flex-col gap-6 min-h-0 md:min-h-[500px] xl:min-h-[540px]">
          <div className="flex-1 min-h-0 z-10 transition-all duration-300">
            {props.isAccountsLoading ? (
              <HistoricalNetWorthSkeleton />
            ) : (
              <HistoricalNetWorthWidget totalNetWorth={props.totalNetWorth} />
            )}
          </div>
          <div className="flex-1 min-h-0 z-10 transition-all duration-300">
            {props.isAccountsLoading ? (
              <SpendingAnalyticsSkeleton />
            ) : (
              <DigitalVaultWidget
                accounts={props.accounts}
                cryptoAssets={props.cryptoAssets}
                btcBalance={props.btcBalance}
                totalNetWorth={props.totalNetWorth}
                addNotification={props.addNotification}
              />
            )}
          </div>
        </div>

        {/* ROW 2: Quick Transfer & Accounts (Core Banking) */}
        <div className="lg:col-span-7 min-w-0 min-h-[300px] transition-all duration-300">
          <QuickTransfer
            accounts={props.accounts}
            recipients={props.recipients}
            createTransaction={props.createTransaction}
            onContactSupport={props.onContactSupport}
            isAccountsLoading={props.isAccountsLoading}
          />
        </div>
        <div className="lg:col-span-5 min-w-0 min-h-[400px] z-10 transition-all duration-300">
          <AccountsWidget
            accounts={props.accounts}
            onAccountClick={setSelectedAccount}
            isAccountsLoading={props.isAccountsLoading}
          />
        </div>

        {/* ROW 3: Cards & Vaults */}
        <div className="lg:col-span-8 min-w-0 relative group min-h-[400px]">
          <div className="w-full h-full relative z-20 transition-all duration-300">
            {props.isAccountsLoading ? <MyCardsWidgetSkeleton /> : <MyCardsWidget cards={enhancedCards} />}
          </div>
        </div>
        <div className="lg:col-span-4 min-w-0 min-h-[280px] transition-all duration-300">
          {props.isAccountsLoading ? <SavingsVaultsSkeleton /> : <SavingsVaults />}
        </div>

        {/* ROW 3.5: Insurance & Asset Protection */}
        <div className="lg:col-span-12 min-w-0 transition-all duration-300">
          <DashboardInsuranceWidget
            accounts={props.accounts}
            totalNetWorth={props.totalNetWorth}
            addNotification={props.addNotification}
          />
        </div>

        {/* ROW 3.6: Visual Expense Breakdown (Recharts Category Analytics) */}
        <div className="lg:col-span-12 min-w-0 transition-all duration-300">
          <VisualExpenseBreakdown transactions={props.transactions} />
        </div>

        {/* ROW 3.8: Security Health Scorecard */}
        <div className="lg:col-span-12 min-w-0 transition-all duration-300">
          <SecurityHealthGaugeWidget />
        </div>

        {/* ROW 4: Linked External Accounts */}
        <div className="lg:col-span-12 min-w-0 min-h-[300px] transition-all duration-300">
          {props.isAccountsLoading ? <LinkedExternalAccountsSkeleton /> : <LinkedExternalAccountsWidget />}
        </div>

        <div className="lg:col-span-12 min-w-0 min-h-[300px]">
          {props.isAccountsLoading ? <RecentActivityWidgetSkeleton /> : <RecentActivityWidget transactions={props.transactions} />}
        </div>

        {/* ROW 7: Global Banking & Crypto */}
        <div className="lg:col-span-6 min-w-0 min-h-[280px]">
          <GlobalBankingNetwork onOpenWireTransfer={props.createTransaction} />
        </div>
        <div className="lg:col-span-6 min-w-0 min-h-[280px]">
          <CryptoWatchlistWidget cryptoAssets={props.cryptoAssets} />
        </div>

        {/* ROW 8: Digital Assets Store */}
        <div className="lg:col-span-12 min-w-0 relative group min-h-[350px]">
          <div className="w-full h-full relative z-20">
            <DigitalAssetStore
              accounts={props.accounts}
              createTransaction={props.createTransaction}
              userProfile={props.userProfile}
            />
          </div>
        </div>
      </div>
      {selectedAccount && (
        <AccountDetailModal
          account={selectedAccount}
          onClose={() => setSelectedAccount(null)}
          transactions={props.transactions}
        />
      )}

      {/* Dynamic Camera Assisted OCR Scan Overlays */}
      <ScanReceiptModal
        isOpen={isScanReceiptOpen}
        onClose={() => setIsScanReceiptOpen(false)}
        accounts={props.accounts}
        createTransaction={props.createTransaction}
        onSuccess={(msg) => setReceiptToast(msg)}
      />

      {/* Floating Success Toast */}
      <AnimatePresence>
        {receiptToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="fixed bottom-6 right-6 bg-slate-900/95 border border-emerald-500/30 text-white font-mono text-xs px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-3 z-[200]"
          >
            <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span>{receiptToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Real-time Sovereign Merchant QR Clearance Node Modal */}
      <AnimatePresence>
        {isQrPayOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[200] flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.95, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 16 }}
              className="w-full max-w-2xl bg-white dark:bg-[#0b101d] border border-slate-200 dark:border-teal-500/30 text-slate-900 dark:text-white rounded-3xl shadow-2xl overflow-hidden flex flex-col relative my-8"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                onClick={() => setIsQrPayOpen(false)}
                className="absolute right-6 top-6 z-50 p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                id="qr-pay-close-btn"
              >
                <XIcon className="w-5 h-5" />
              </button>

              {/* Glowing Top Frame */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 via-emerald-400 to-cyan-500" />

              {/* Header */}
              <div className="p-6 sm:p-8 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60">
                <div className="flex items-center gap-3 pr-10">
                  <div className="w-3 h-3 rounded-full bg-teal-500 shrink-0" />
                  <div>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight uppercase leading-none">
                      Sovereign QR Ingress &amp; Merchant Clearance
                    </h2>
                    <p className="text-[11px] font-mono text-teal-700 dark:text-teal-400 uppercase tracking-widest mt-1.5">
                      Direct Real-time Clearing Protocol (TLS 1.3)
                    </p>
                  </div>
                </div>
              </div>

              {/* Step: Scanning */}
              {qrPayStep === "scan" && (
                <div className="p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-center">
                  <div className="w-full md:w-1/2 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-white/10 min-h-[280px]">
                    <QrScanner
                      hapticsEnabled={true}
                      onContactSupport={() => {
                        props.onContactSupport?.();
                      }}
                      onScan={(data) => {
                        let parsedMerchant = {
                          name: "External Verified Merchant",
                          accountNumber: "ACC-" + Math.floor(Math.random()*1000000),
                          amount: 0,
                          reference: "REF-" + Math.floor(Math.random()*10000),
                          bankName: "Global Decentralized Settle Node",
                          description: "Real-time in-store QR receipt clearing checkout",
                          category: "Shopping"
                        };
                        try {
                          if (data.startsWith("{")) {
                            const json = JSON.parse(data);
                            parsedMerchant = { ...parsedMerchant, ...json };
                          } else if (data.includes(":")) {
                            const params = new URLSearchParams(data.split("?")[1]);
                            parsedMerchant.accountNumber = data.split(":")[0];
                            if (params.get("amount")) parsedMerchant.amount = parseFloat(params.get("amount") || "0");
                            if (params.get("merchant")) parsedMerchant.name = params.get("merchant") || "Verified Merchant";
                            if (params.get("ref")) parsedMerchant.reference = params.get("ref") || parsedMerchant.reference;
                          } else {
                            parsedMerchant.accountNumber = data.substring(0, 15);
                            parsedMerchant.name = data.length > 20 ? data.substring(0, 20) : data;
                          }
                        } catch (err) {
                          console.log("Error parsing QR), using fallback");
                        }
                        setScannedMerchant(parsedMerchant);
                        setQrPayAmount(parsedMerchant.amount > 0 ? parsedMerchant.amount.toString() : "");
                        setQrPayStep("details");
                      }}
                      onClose={() => setIsQrPayOpen(false)}
                    />
                  </div>

                  <div className="w-full md:w-1/2 flex flex-col justify-center">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 uppercase tracking-wide">
                      Scan Merchant QR Target
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-5 leading-relaxed">
                      Sync with and clear invoices from registered merchants, boutiques, private terminals, or crypto ingress points instantly.
                    </p>

                    {/* Presets Grid */}
                    <div className="border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 rounded-2xl p-4">
                      <p className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400 mb-3 tracking-wider uppercase">
                        Direct Merchant Presets
                      </p>
                      <div className="space-y-2 max-h-[180px] overflow-y-auto custom-scrollbar pr-1">
                        {DEMO_MERCHANTS.map((merch, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              setScannedMerchant(merch);
                              setQrPayAmount(merch.amount.toString());
                              setQrPayStep("details");
                            }}
                            className="w-full text-left p-3 rounded-xl bg-white dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-500/15 border border-slate-200 dark:border-white/10 hover:border-teal-500/40 transition-all flex items-center justify-between gap-2 group cursor-pointer"
                            id={`qr-merch-preset-${i}`}
                          >
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {merch.name}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {merch.description}
                              </span>
                            </div>
                            <span className="text-xs font-mono tabular-nums font-bold text-teal-700 dark:text-teal-400 shrink-0">
                              {formatCurrency(merch.amount)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step: Details / Checkout Form */}
              {qrPayStep === "details" && scannedMerchant && (
                <div className="p-6 sm:p-8 space-y-6">
                  {/* Verified Flag Header */}
                  <div className="bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/25 p-4 rounded-2xl flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-500/15 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5 uppercase tracking-wide">
                        Verified Merchant Entity <span className="text-[10px] bg-teal-600 text-white font-extrabold px-1.5 py-0.5 rounded">LVL 3</span>
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Institutional clearing node {scannedMerchant.accountNumber} with priority routing enabled.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left: Origin & Destination */}
                    <div className="space-y-4">
                      <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-white/10">
                        <span className="text-[10px] text-teal-700 dark:text-teal-400 font-mono font-bold uppercase tracking-wider block mb-1">
                          Merchant Entity Destination
                        </span>
                        <h4 className="text-base font-black text-slate-900 dark:text-white">{scannedMerchant.name}</h4>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{scannedMerchant.bankName}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-1 leading-tight">{scannedMerchant.description}</p>
                      </div>

                      {/* Origin Account Selector */}
                      <div>
                        <label className="text-[10px] text-teal-700 dark:text-teal-400 font-mono font-bold uppercase tracking-wider block mb-2">
                          Debit Settled Origin Account
                        </label>
                        <div className="space-y-2">
                          {props.accounts.map((acc) => {
                            const isSelected = qrSelectedAccount?.id === acc.id;
                            return (
                              <button
                                key={acc.id}
                                onClick={() => setQrSelectedAccount(acc)}
                                className={`w-full p-3 rounded-xl text-left border transition-all flex items-center justify-between ${isSelected ? "bg-teal-50 dark:bg-teal-500/20 border-teal-500 dark:border-teal-400 shadow-sm" : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25"}`}
                                id={`qr-pay-orig-acc-${acc.id}`}
                              >
                                <div>
                                  <span className="text-xs font-bold text-slate-900 dark:text-white block">
                                    {acc.nickname || acc.type}
                                  </span>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                                    {acc.accountNumber}
                                  </span>
                                </div>
                                <span className={`text-xs font-mono tabular-nums font-bold ${isSelected ? "text-teal-700 dark:text-teal-300" : "text-slate-900 dark:text-white"}`}>
                                  <SharedAnimatedCounter value={(acc?.balance || 0)} formatCurrency={formatCurrency} />
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Right: Payment amount & routing parameters */}
                    <div className="space-y-4">
                      {/* Amount Field */}
                      <div>
                        <label className="text-[10px] text-teal-700 dark:text-teal-400 font-mono font-bold uppercase tracking-wider block mb-2">
                          Authorize Invoice Sum
                        </label>
                        <div className="relative rounded-2xl shadow-inner bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between">
                          <span className="text-2xl font-black text-teal-700 dark:text-teal-400 mr-2">$</span>
                          <input
                            type="number"
                            value={qrPayAmount}
                            onChange={(e) => setQrPayAmount(e.target.value)}
                            placeholder="0.00"
                            className="bg-transparent text-right text-2xl font-black text-slate-900 dark:text-white focus:outline-none w-full placeholder-slate-400 dark:placeholder-slate-600 tabular-nums"
                          />
                        </div>
                        {qrSelectedAccount && parseFloat(qrPayAmount) > (qrSelectedAccount?.balance || 0) && (
                          <span className="text-xs text-rose-600 dark:text-rose-400 font-bold block mt-1">
                            Insufficient cleared collateral in selected origin account
                          </span>
                        )}
                      </div>

                      {/* Clearance Routing settings */}
                      <div>
                        <label className="text-[10px] text-teal-700 dark:text-teal-400 font-mono font-bold uppercase tracking-wider block mb-2">
                          Clearance Route Settle Tier
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: "standard", name: "Standard", desc: "0.01% / 15m", speed: "Batch Sync" },
                            { id: "rollup", name: "RollUp", desc: "0.1% / Inst", speed: "Z-K Proof" },
                            { id: "atomic", name: "Atomic", desc: "0.25% / Live", speed: "0.0 ms" }
                          ].map((tier) => {
                            const isSelected = qrRoutingTier === tier.id;
                            return (
                              <button
                                key={tier.id}
                                onClick={() => setQrRoutingTier(tier.id as any)}
                                className={`p-2.5 rounded-xl border text-center transition-all ${isSelected ? "bg-teal-50 dark:bg-teal-500/20 border-teal-500 text-teal-800 dark:text-teal-300 font-black" : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-teal-400"}`}
                                id={`qr-pay-route-tier-${tier.id}`}
                              >
                                <span className="text-xs font-bold block leading-none">{tier.name}</span>
                                <span className="text-[9px] font-mono font-semibold block mt-1.5 uppercase text-slate-500 dark:text-slate-400">{tier.desc}</span>
                                <span className="text-[9px] font-mono text-teal-700 dark:text-teal-400 block leading-tight mt-0.5">{tier.speed}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Institutional Security Flags */}
                      <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-white/10 grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                          <span>HFT Node Routed</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                          <span>SEC Compliant AES</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                          <span>Zero-Knowledge Proof</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                          <span>TLS 1.3 Envelope</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions footer */}
                  <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex gap-4">
                    <button
                      onClick={() => setQrPayStep("scan")}
                      className="w-1/3 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-2xl text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white transition-colors"
                    >
                      Back to Scan
                    </button>
                    <button
                      disabled={
                        !qrPayAmount ||
                        parseFloat(qrPayAmount) <= 0 ||
                        (qrSelectedAccount ? parseFloat(qrPayAmount) > (qrSelectedAccount?.balance || 0) : false)
                      }
                      onClick={async () => {
                        setQrPayStep("authorizing");
                        // 1. Biometrics authorization loop
                        setTimeout(() => {
                          setQrPayStep("processing");
                          
                          // 2. Clear logs sequential update
                          const logs = [
                            "Secure connection routed to sovereign peer clearing network (CH-ZRH-02)...",
                            "Validating merchant trust indexes and institutional AML parameters...",
                            "Verifying sender account cryptographic ledger proof balances...",
                            "Deducting payment funds and escrowing atomic clearance swap...",
                            "Broadcasting cryptographic block transaction to global ledger network...",
                            "Transaction authorized and signed by FPG Sovereign Trust Node."
                          ];
                          
                          logs.forEach((logLine, idx) => {
                            setTimeout(() => {
                              setProcessingLogs(p => [...p, logLine]);
                            }, idx * 450);
                          });

                          // 3. Dispatch transaction and finish
                          setTimeout(async () => {
                            const fee = parseFloat((parseFloat(qrPayAmount) * (qrRoutingTier === "atomic" ? 0.0025 : qrRoutingTier === "rollup" ? 0.001 : 0.0001)).toFixed(2));
                            const totalSend = parseFloat(qrPayAmount);
                            
                            const merchantRecipient: Recipient = {
                              id: `merch_${scannedMerchant.reference || Date.now()}`,
                              fullName: scannedMerchant.name || "Verified QR Merchant",
                              bankName: scannedMerchant.bankName || "Decentralized Settle Node",
                              accountNumber: scannedMerchant.accountNumber || "ACC-UNKNOWN",
                              country: { code: "CH", name: "Switzerland", currency: "CHF", symbol: "CHF" },
                              realDetails: {
                                accountNumber: scannedMerchant.accountNumber || "ACC-UNKNOWN",
                                swiftBic: "CLRCHZH1"
                              }
                            };

                            const created = await props.createTransaction({
                              accountId: qrSelectedAccount?.id || props.accounts[0]?.id || "",
                              recipient: merchantRecipient,
                              sendAmount: totalSend,
                              receiveAmount: totalSend,
                              fee: fee,
                              exchangeRate: 1,
                              estimatedArrival: new Date(),
                              description: `QR Merchant Clearance // ${scannedMerchant.name}`,
                              category: (scannedMerchant.category || "Shopping") as any
                            });

                            const hash = `0x${Array.from({length: 40}, () => Math.floor(Math.random()*16).toString(16)).join('')}`;
                            setPaymentTxHash(hash);
                            setPaymentTimestamp(new Date().toISOString().replace('T', ' ').substring(0, 23));
                            setQrPayStep("success");
                          }, logs.length * 450 + 200);

                        }, 1800);
                      }}
                      className="w-2/3 py-4 bg-gradient-to-r from-teal-500 via-emerald-400 to-cyan-500 disabled:opacity-30 disabled:pointer-events-none hover:from-teal-600 hover:to-cyan-600 text-slate-950 rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-300 shadow-[0_4px_20px_rgba(14,197,242,0.3)]"
                      id="qr-pay-broadcast-btn"
                    >
                      Clear & Settle {qrPayAmount ? formatCurrency(parseFloat(qrPayAmount)) : ""}
                    </button>
                  </div>
                </div>
              )}

              {/* Step: Biometric Handshake */}
              {qrPayStep === "authorizing" && (
                <div className="p-12 flex flex-col items-center justify-center min-h-[400px] text-center">
                  <div className="relative w-32 h-32 mb-8">
                    {/* Glowing scanning borders */}
                    <div className="absolute inset-0 rounded-full border-2 border-teal-500/30 animate-pulse" />
                    <div className="absolute -inset-2 rounded-full border-2 border-teal-400/40 animate-ping [animation-duration:2.5s]" />
                    <div className="absolute inset-0 rounded-full bg-teal-500/15 flex items-center justify-center text-teal-700 dark:text-teal-300">
                      <div className="absolute top-0 bottom-0 left-0 right-0 border-t-2 border-teal-500/80 animate-bounce [animation-duration:1.5s]" />
                      <svg className="w-16 h-16 text-teal-600 dark:text-teal-400 animate-pulse" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 0 1-6.364 0M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z" />
                      </svg>
                    </div>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight uppercase mb-2">
                    Securing Biometric Clearance
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 max-w-sm">
                    Keep your device level. Verifying unique secure-enclave parameters and cryptographic key handshakes...
                  </p>
                </div>
              )}

              {/* Step: Terminal Clearance Messages */}
              {qrPayStep === "processing" && (
                <div className="p-8 space-y-6 min-h-[400px] flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <SpinnerIcon className="w-6 h-6 text-teal-600 dark:text-teal-400 animate-spin" />
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white uppercase tracking-wide">
                        Clearing Direct Ledger Dispatch...
                      </h3>
                    </div>

                    {/* Progress log list */}
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl p-5 font-mono text-xs text-slate-800 dark:text-slate-200 space-y-2 h-[220px] overflow-y-auto custom-scrollbar">
                      {processingLogs.map((log, i) => (
                        <div key={i} className="flex gap-2 items-start animate-fade-in font-mono">
                          <span className="text-slate-400 dark:text-slate-500 font-bold select-none">&gt;&gt;</span>
                          <span className={`${i === processingLogs.length - 1 ? "text-teal-700 dark:text-teal-300 font-bold" : "text-slate-700 dark:text-slate-300"}`}>
                            {log}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-center text-xs text-slate-500 dark:text-slate-400 uppercase tracking-widest font-mono">
                    Do not close terminal or interrupt direct clearing thread.
                  </div>
                </div>
              )}

              {/* Step: Success Receipt Card */}
              {qrPayStep === "success" && scannedMerchant && (
                <div className="p-8 space-y-6">
                  {/* Glowing success seal */}
                  <div className="text-center space-y-2">
                    <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto border border-emerald-500/40">
                      <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12z" />
                      </svg>
                    </div>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
                      Ledger Payment Cleared
                    </h3>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-mono tracking-widest uppercase font-bold">
                      Cleared in real time // Atomic Settlement Block
                    </p>
                  </div>

                  {/* Receipt Voucher Body */}
                  <div id="qr-payment-receipt-token" className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 rounded-3xl relative overflow-hidden space-y-4">
                    {/* Background faint premium gold watermark */}
                    <div className="absolute -bottom-10 -right-10 text-slate-900/[0.03] dark:text-white/[0.03] transform -rotate-12 select-none pointer-events-none">
                      <PremiumReservedBankLogo className="w-56 h-56" />
                    </div>

                    <div className="flex justify-between items-start border-b border-slate-200 dark:border-white/10 pb-4">
                      <div>
                        <h4 className="text-[10px] text-teal-700 dark:text-teal-400 font-mono font-bold uppercase tracking-wider">Scanned Merchant Entity</h4>
                        <span className="text-base font-extrabold text-slate-900 dark:text-white">{scannedMerchant.name}</span>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">{scannedMerchant.accountNumber}</p>
                      </div>
                      <div className="text-right">
                        <h4 className="text-[10px] text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wider">Debit Origin Account</h4>
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-200 block">{qrSelectedAccount ? (qrSelectedAccount.nickname || qrSelectedAccount.type) : "Premium Account"}</span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono leading-none">{qrSelectedAccount?.accountNumber}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs border-b border-slate-200 dark:border-white/10 pb-4">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Ledger Tx Hash</span>
                        <span className="font-mono text-[10px] text-teal-700 dark:text-teal-300 break-all select-all block mt-0.5 uppercase">
                          {paymentTxHash}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Digital Verification Index</span>
                        <span className="font-mono text-[11px] text-slate-900 dark:text-slate-200 block mt-0.5">
                          {scannedMerchant.reference}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Atomic Settlement UTC</span>
                        <span className="font-mono text-[11px] text-slate-900 dark:text-slate-200 block mt-0.5 tabular-nums">
                          {paymentTimestamp}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Clearing Routing Level</span>
                        <span className="font-mono text-[11px] text-teal-700 dark:text-teal-400 block mt-0.5 uppercase font-bold">
                          {qrRoutingTier} priority node
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-2">
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Transaction Cleared Sum</span>
                      <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(parseFloat(qrPayAmount))}
                      </span>
                    </div>
                  </div>

                  {/* Save Recipient to Contacts Prompt */}
                  {scannedMerchant && (
                    <QrContactPrompt
                      payload={{
                        recipientName: scannedMerchant.name || "Verified QR Merchant",
                        accountNumber: scannedMerchant.accountNumber || "ACC-UNKNOWN",
                        bankName: scannedMerchant.bankName || "Decentralized Settle Node",
                        routingNumber: "021000021",
                        amount: parseFloat(qrPayAmount),
                        description: `QR Merchant Clearance // ${scannedMerchant.name}`
                      }}
                      recipients={props.recipients || []}
                      onSaveRecipient={props.onAddRecipient}
                      onDeleteRecipient={props.onDeleteRecipient}
                      autoSaveOnMount={true}
                    />
                  )}

                  {/* Actions Row */}
                  <div className="flex gap-4">
                    <button
                      onClick={() => {
                        const doc = new (window as any).jspdf.jsPDF();
                        doc.setFillColor(11, 16, 29);
                        doc.rect(0, 0, 210, 297, "F");
                        
                        doc.setTextColor(255, 255, 255);
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(22);
                        doc.text("FIRST PACIFIC GLOBAL", 20, 30);
                        
                        doc.setFontSize(10);
                        doc.setTextColor(14, 197, 242);
                        doc.text("PRIVATE WEALTH & INSTITUTIONAL CRYPTOGRAPHIC CLEARANCE", 20, 36);
                        
                        doc.setDrawColor(14, 197, 242);
                        doc.setLineWidth(0.5);
                        doc.line(20, 42, 190, 42);
                        
                        doc.setTextColor(200, 200, 200);
                        doc.setFontSize(12);
                        doc.text("ATOMIC LEDGER RECEIPT VOUCHER", 20, 52);
                        
                        doc.setFontSize(10);
                        doc.setTextColor(150, 150, 150);
                        doc.text(`Reference Ticket: ${scannedMerchant.reference}`, 20, 62);
                        doc.text(`Timestamp: ${paymentTimestamp} (UTC)`, 20, 68);
                        doc.text(`Ledger Hash: ${paymentTxHash}`, 20, 74);
                        
                        doc.setFillColor(20, 30, 50);
                        doc.rect(20, 85, 170, 80, "F");
                        
                        doc.setTextColor(255, 255, 255);
                        doc.setFontSize(12);
                        doc.text("VERIFIED TRANSACTION DETAILS", 25, 95);
                        
                        doc.setFontSize(10);
                        doc.text(`Merchant Name:  ${scannedMerchant.name}`, 25, 110);
                        doc.text(`Merchant Settle Node:  ${scannedMerchant.accountNumber}`, 25, 118);
                        doc.text(`Debit Origin Account:  ${qrSelectedAccount ? (qrSelectedAccount.nickname || qrSelectedAccount.type) : "Premium Account"} (${qrSelectedAccount?.accountNumber || ""})`, 25, 126);
                        doc.text(`Description:  ${scannedMerchant.description}`, 25, 134);
                        doc.text(`Routing Tier:  ${qrRoutingTier.toUpperCase()} INSTANT SYNC`, 25, 142);
                        doc.text(`Status:  VERIFIED & CLEAR`, 25, 150);
                        
                        doc.setFontSize(16);
                        doc.setTextColor(16, 185, 129);
                        doc.text(`TOTAL SUM CLEARED:  $${parseFloat(qrPayAmount).toLocaleString('en-US', {minimumFractionDigits: 2})}`, 20, 185);
                        
                        doc.setTextColor(150, 150, 150);
                        doc.setFontSize(8);
                        doc.text("This receipt constitutes cryptographically validated compliance documentation from First Pacific Global Private Bank.", 20, 210);
                        doc.text("Cleared in accordance with Swiss Private Ledger Framework §43. All collateral checks are complete.", 20, 215);
                        
                        doc.save(`FPG-Receipt-${scannedMerchant.reference}.pdf`);
                        setReceiptToast("Secure PDF receipt generated and downloaded successfully");
                      }}
                      className="w-1/2 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-2xl text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300 transition-colors flex items-center justify-center gap-2"
                      id="qr-pay-download-pdf-btn"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                      </svg>
                      Download PDF
                    </button>
                    <button
                      onClick={() => setIsQrPayOpen(false)}
                      className="w-1/2 py-4 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-slate-950 rounded-2xl text-xs font-black uppercase tracking-wider transition-all"
                      id="qr-pay-complete-close-btn"
                    >
                      Close Terminal
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Success Toast */}
      <AnimatePresence>
        {receiptToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            data-keep-dark="true"
            className="fixed bottom-6 right-6 bg-slate-900/95 border border-emerald-500/30 text-white font-mono text-xs px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-3 z-[200]"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
            <span>{receiptToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Resume Unfinished Transaction Modal */}
      {resumeModalTx && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#0b152a] border border-amber-500/40 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl space-y-6 relative">
            <button 
              onClick={() => setResumeModalTx(null)}
              className="absolute top-5 right-5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10"
              aria-label="Close resume clearance dialog"
            >
              <XIcon className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 bg-amber-500/15 border border-amber-500/40 rounded-2xl text-amber-700 dark:text-amber-300">
                <ShieldCheckIcon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Resume & Complete Clearance
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  REF: {resumeModalTx.id}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-4 rounded-2xl space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Recipient:</span>
                <span className="text-slate-900 dark:text-white font-bold">{resumeModalTx.recipient?.fullName || (resumeModalTx as any).recipientName || 'External Recipient'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Amount:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">{formatCurrency(resumeModalTx.sendAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Current Status:</span>
                <span className="text-amber-700 dark:text-amber-400 font-black uppercase">{resumeModalTx.status}</span>
              </div>
            </div>

            {/* Proof or Code upload */}
            <div className="space-y-4">
              <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/30 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">Automated Verification Option</span>
                  <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-500/30 px-2 py-0.5 rounded">Instant Auto-Release</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDashProofScannerTx(resumeModalTx);
                    setResumeModalTx(null);
                  }}
                  className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black uppercase text-xs tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <span>Launch Camera Document Scanner</span>
                </button>
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1">
                  Or Paste Receipt / Verification Proof URL or Base64
                </label>
                <input 
                  type="text"
                  placeholder="Paste receipt URL, photo link, or proof note..."
                  value={resumeProofInput}
                  onChange={(e) => setResumeProofInput(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1">
                  Regulatory Authorization / Verification Code (If required)
                </label>
                <input 
                  type="text"
                  placeholder="Enter compliance release code..."
                  value={resumeCodeInput}
                  onChange={(e) => setResumeCodeInput(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 rounded-xl text-xs text-slate-900 dark:text-white font-mono placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 uppercase tracking-widest"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                onClick={async () => {
                  setIsSubmittingResume(true);
                  try {
                    const updatedTx = {
                      ...resumeModalTx,
                      status: TransactionStatus.AWAITING_PAYMENT_VERIFICATION,
                      paymentProof: resumeProofInput.trim() || resumeModalTx.paymentProof,
                      paymentProofTimestamp: new Date().toISOString(),
                      verificationRequested: true
                    };
                    await db.saveTransaction(updatedTx as any);
                    window.dispatchEvent(new CustomEvent('REALTIME_LEDGER_UPDATE', { detail: [updatedTx] }));
                    window.dispatchEvent(new CustomEvent('db_transactions_updated', { detail: [updatedTx] }));
                    setReceiptToast("Payment proof submitted! Your transaction is now in priority clearance review.");
                    setResumeModalTx(null);
                  } catch (err) {
                    console.error("Failed to resume transaction:", err);
                  } finally {
                    setIsSubmittingResume(false);
                  }
                }}
                disabled={isSubmittingResume}
                className="py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2"
              >
                Submit Proof & Escalate
              </button>
              <button
                onClick={async () => {
                  if (!resumeModalTx.regulatoryAuthCode) {
                      setReceiptToast("This transaction requires administrative clearance. Please upload payment proof and wait for a code.");
                      return;
                  }
                  if (resumeCodeInput.trim().toUpperCase() !== resumeModalTx.regulatoryAuthCode.toUpperCase()) {
                      setReceiptToast("Invalid authorization code. Please check the code and try again.");
                      return;
                  }
                  setIsSubmittingResume(true);
                  try {
                    await db.updateTransactionStatus(resumeModalTx.id, TransactionStatus.COMPLETED);
                    setReceiptToast("Transaction clearance finalized and dispatched!");
                    setResumeModalTx(null);
                  } catch (err) {
                    console.error("Failed to complete transaction:", err);
                  } finally {
                    setIsSubmittingResume(false);
                  }
                }}
                disabled={isSubmittingResume}
                className="py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                Finalize & Release Funds
              </button>
            </div>
          </div>
        </div>
      )}

      <PaymentProofScannerModal
        isOpen={!!dashProofScannerTx}
        onClose={() => setDashProofScannerTx(null)}
        transaction={dashProofScannerTx}
        onVerificationSuccess={(updatedTx) => {
          setDashProofScannerTx(null);
          setReceiptToast("✓ Payment proof verified! Transaction auto-cleared & funds released.");
          window.dispatchEvent(new CustomEvent('REALTIME_LEDGER_UPDATE', { detail: [updatedTx] }));
          window.dispatchEvent(new CustomEvent('db_transactions_updated', { detail: [updatedTx] }));
        }}
      />
    </>
  );
};