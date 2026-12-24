import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CreditCard,
  ShoppingBag,
  FileText,
  Printer,
  Headphones,
  PhoneCall,
  Gift,
  Award,
  Dice5,
  Eye,
  EyeOff,
  Zap,
  Check,
  Star,
  CheckCircle2,
  Building2,
  Sparkles,
} from "lucide-react";
import { Account, UserProfile, AccountType, TransactionStatus, Card } from "../types";
import { BrandLogo, getBankIcon } from "./Icons";
import { CardVisualizer } from "./CardVisualizer";
import {
  US_CORRESPONDENT_BANKS,
  CorrespondentBankDetails,
  DeductionModal,
  LetterheadModal,
  CustomerServiceModal,
  ChristmasPresentsModal,
  StaffAwardsModal,
  BettingCorridorModal,
} from "./NetWorthBankFeaturesModals";

export interface PhotorealisticTitaniumCardsSectionProps {
  userProfile: UserProfile;
  accounts: Account[];
  onUpdateAccount?: (id: string, updates: Partial<Account>) => void;
  onAddTransaction?: (txn: any) => void;
  formatCurrency: (val: number) => string;
  totalNetWorth?: number;
  addNotification?: (type: any, title: string, message: string) => void;
}

export const PhotorealisticTitaniumCardsSection: React.FC<PhotorealisticTitaniumCardsSectionProps> = ({
  userProfile,
  accounts,
  onUpdateAccount,
  onAddTransaction,
  formatCurrency,
  totalNetWorth = 2450000,
  addNotification,
}) => {
  const [selectedBankId, setSelectedBankId] = useState<string>("jpm");
  const [selectedCardTier, setSelectedCardTier] = useState<"debit" | "credit" | "platinum">("debit");
  const [cardDetailsRevealed, setCardDetailsRevealed] = useState(false);
  const [creditCardSpent, setCreditCardSpent] = useState<number>(3420.5);
  const [bettingBalance, setBettingBalance] = useState<number>(12450.0);
  const [hasClaimedChristmasPresent, setHasClaimedChristmasPresent] = useState<boolean>(false);
  const [localNotice, setLocalNotice] = useState<string | null>(null);

  // Modals
  const [isDeductionModalOpen, setIsDeductionModalOpen] = useState(false);
  const [isLetterheadModalOpen, setIsLetterheadModalOpen] = useState(false);
  const [isCustomerServiceModalOpen, setIsCustomerServiceModalOpen] = useState(false);
  const [isChristmasPresentsModalOpen, setIsChristmasPresentsModalOpen] = useState(false);
  const [isStaffAwardsModalOpen, setIsStaffAwardsModalOpen] = useState(false);
  const [isBettingModalOpen, setIsBettingModalOpen] = useState(false);

  // Real-time synchronization for state overrides & user modifications
  useEffect(() => {
    const handleOverrideApplied = (e: any) => {
      console.log('[PhotorealisticTitaniumCards] STATE_OVERRIDE_APPLIED event received');
      showNotice("Real-Time Override Applied: Bank cards & account state refreshed.");
    };
    window.addEventListener("STATE_OVERRIDE_APPLIED", handleOverrideApplied);
    return () => window.removeEventListener("STATE_OVERRIDE_APPLIED", handleOverrideApplied);
  }, []);

  const activeCorrespondent = useMemo(
    () =>
      US_CORRESPONDENT_BANKS.find((b) => b.id === selectedBankId) ||
      US_CORRESPONDENT_BANKS[3],
    [selectedBankId]
  );

  const activeAccount = useMemo(() => {
    return (
      accounts?.find((a) => a.type === AccountType.CHECKING) ||
      accounts?.[0] || {
        id: "acc_checking",
        type: AccountType.CHECKING,
        accountNumber: "**** 3811",
        fullAccountNumber: "98402913811",
        routingNumber: activeCorrespondent.abaRouting,
        swiftBic: activeCorrespondent.swiftBic,
        balance: 1102500,
        features: ["FedNow Instant", "ACH Priority", "Direct Fedwire"],
      }
    );
  }, [accounts, activeCorrespondent]);

  const showNotice = (msg: string) => {
    setLocalNotice(msg);
    setTimeout(() => setLocalNotice(null), 3500);
  };

  // Realistic POS Audio Chime (Web Audio API)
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

  const handleExecuteCardDeduction = (
    merchant: string,
    amount: number,
    cardType: "debit" | "credit",
    category: string
  ) => {
    if (amount <= 0) return;
    const targetAcc = activeAccount;
    if (!targetAcc) return;

    if (cardType === "debit") {
      if (targetAcc.balance < amount) {
        showNotice(
          `Insufficient funds in ${targetAcc.nickname || targetAcc.type} for $${amount.toFixed(2)} purchase.`
        );
        return;
      }
      const nextBalance = Math.max(0, targetAcc.balance - amount);
      if (onUpdateAccount) {
        onUpdateAccount(targetAcc.id, { balance: nextBalance });
      }
    } else {
      setCreditCardSpent((prev) => prev + amount);
    }

    playCardChime();
    const authCode = `AUTH-${Math.floor(100000 + Math.random() * 900000)}`;

    if (onAddTransaction) {
      onAddTransaction({
        id: `pos_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        sender: userProfile.name,
        recipient: {
          id: `merch_${Date.now()}`,
          fullName: merchant,
          bankName: activeCorrespondent.name,
          accountNumber: `•••• ${String(activeAccount.accountNumber).slice(-4)}`,
          country: { name: "United States", code: "US", currency: "USD" },
        },
        sendAmount: amount,
        receiveAmount: amount,
        fee: 0,
        exchangeRate: 1,
        date: new Date().toISOString(),
        status: TransactionStatus.COMPLETED,
        description: `POS Card Purchase · ${merchant} · Auth: ${authCode}`,
        category: category || "Shopping",
      });
    }

    showNotice(
      `Card Approved: $${amount.toFixed(2)} charged at ${merchant} (${authCode}). Real-time deduction applied.`
    );
    setIsDeductionModalOpen(false);
  };

  const handleUnwrapChristmasPresent = () => {
    if (hasClaimedChristmasPresent) {
      showNotice("Annual Christmas Gift Box already claimed for this holiday season.");
      return;
    }
    const giftBonus = 500;
    const checkingAcc =
      accounts?.find((a) => a.type === AccountType.CHECKING) || activeAccount;
    if (checkingAcc && onUpdateAccount) {
      onUpdateAccount(checkingAcc.id, {
        balance: (checkingAcc.balance || 0) + giftBonus,
      });
    }

    playCardChime();
    setHasClaimedChristmasPresent(true);

    if (onAddTransaction) {
      onAddTransaction({
        id: `gift_${Date.now()}`,
        sender: `${activeCorrespondent.name} Executive Trust`,
        recipient: {
          id: "client_self",
          fullName: userProfile.name,
          bankName: activeCorrespondent.name,
          accountNumber: `•••• ${checkingAcc?.accountNumber.slice(-4) || "3811"}`,
          country: { name: "United States", code: "US", currency: "USD" },
        },
        sendAmount: giftBonus,
        receiveAmount: giftBonus,
        fee: 0,
        exchangeRate: 1,
        date: new Date().toISOString(),
        status: TransactionStatus.COMPLETED,
        description: "Annual Sovereign Christmas Client Present & Holiday Bonus",
        category: "Rewards",
      });
    }

    showNotice(
      `🎄 Merry Christmas! $${giftBonus}.00 Holiday Present credited directly to your Operating Checking balance.`
    );
  };

  const handleDepositToBetting = (amt: number) => {
    if (activeAccount.balance < amt) {
      showNotice(
        `Insufficient balance in ${activeAccount.nickname || activeAccount.type} to fund betting corridor.`
      );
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
          fullName: activeCorrespondent.bettingCorridor.partnerName,
          bankName: activeCorrespondent.name,
          accountNumber: `•••• 7701`,
          country: { name: "United States", code: "US", currency: "USD" },
        },
        sendAmount: amt,
        receiveAmount: amt,
        fee: 0,
        exchangeRate: 1,
        date: new Date().toISOString(),
        status: TransactionStatus.COMPLETED,
        description: `Regulated Gaming & Sports Liquidity Funding · $${amt.toFixed(2)}`,
        category: "Entertainment",
      });
    }
    showNotice(
      `Deducted $${amt.toFixed(2)} from Checking into Regulated Sportsbook Wallet.`
    );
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
        sender: `${activeCorrespondent.bettingCorridor.partnerName} Settlement`,
        recipient: {
          id: "client_self",
          fullName: userProfile.name,
          bankName: activeCorrespondent.name,
          accountNumber: `•••• ${activeAccount.accountNumber.slice(-4)}`,
          country: { name: "United States", code: "US", currency: "USD" },
        },
        sendAmount: amt,
        receiveAmount: amt,
        fee: 0,
        exchangeRate: 1,
        date: new Date().toISOString(),
        status: TransactionStatus.COMPLETED,
        description: `Sports Betting Corridor Payout Settlement · $${amt.toFixed(2)}`,
        category: "Income",
      });
    }
    showNotice(
      `Settled $${amt.toFixed(2)} betting winnings directly into your Checking Account.`
    );
  };

  const activeCardPreset = activeCorrespondent.cardPresets[selectedCardTier];
  const creditLimit = activeCorrespondent.cardPresets.credit.limit || 150000;

  return (
    <div className="relative space-y-4">
      {/* Toast Notification */}
      <AnimatePresence>
        {localNotice && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900/95 border border-amber-500/40 text-amber-200 text-xs font-medium shadow-2xl backdrop-blur-md flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{localNotice}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Container Card */}
      <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-slate-950/80 p-5 sm:p-7 backdrop-blur-xl shadow-2xl space-y-6">
        {/* Top Header & Correspondent Bank Switcher */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-500 dark:text-amber-400 border border-amber-500/30">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-slate-900 dark:text-white">
                  Photorealistic Titanium Cards & Real-Time Balance Deductions
                </h3>
                <span className="px-2 py-0.5 rounded text-[9px] font-mono font-black bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  LIVE EMV · ISO-20022
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Interactive physical & virtual card simulator with instant point-of-sale balance debits and multi-bank clearing
              </p>
            </div>
          </div>

          {/* Bank Partner Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400 mr-1 hidden lg:inline">
              Clearing Rail:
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
                      `Switched card clearing rail to ${bank.name} (${bank.division}).`
                    );
                  }}
                  title={`${bank.name} · ${bank.division}`}
                  className={`px-2.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 border ${
                    isSelected
                      ? "bg-amber-400/20 border-amber-400 text-slate-900 dark:text-white shadow-sm font-bold"
                      : "bg-slate-100 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <BrandLogo
                    domain={bank.domain}
                    name={bank.name}
                    fallback={getBankIcon(bank.name)}
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span className="text-[11px] tracking-tight">{bank.name.split(" ")[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tier Switcher Strip */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-white/5 p-1 rounded-2xl border border-slate-200 dark:border-white/10 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCardTier("debit")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selectedCardTier === "debit"
                  ? "bg-white dark:bg-white text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              Titanium Debit
            </button>
            <button
              type="button"
              onClick={() => setSelectedCardTier("credit")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selectedCardTier === "credit"
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              Century Black Metal (${(creditLimit / 1000).toFixed(0)}k Credit)
            </button>
            <button
              type="button"
              onClick={() => setSelectedCardTier("platinum")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selectedCardTier === "platinum"
                  ? "bg-gradient-to-r from-slate-200 to-zinc-400 text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              Treasury Reserve
            </button>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>Network:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {activeCardPreset.network}
            </span>
            <span>·</span>
            <span>Status:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Active Online & POS
            </span>
          </div>
        </div>

        {/* Card Showcase & Operational Actions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Photorealistic Card Preview using CardVisualizer */}
          <div className="lg:col-span-6 flex flex-col items-center w-full">
            {(() => {
              const bankDesignMap: Record<string, string> = {
                jpm: 'jpmorgan-reserve',
                bofa: 'chase-sapphire',
                citi: 'citi-prestige',
                wf: 'barclays-obsidian',
                goldman: 'goldman-private',
                sovereign: 'emerald-sovereign',
              };
              const design = bankDesignMap[selectedBankId] || 'jpmorgan-reserve';
              const isCredit = selectedCardTier === 'credit';
              const visualCard: Card = {
                id: `card_${selectedBankId}_${selectedCardTier}`,
                bankName: activeCorrespondent.name,
                cardholderName: (userProfile.name || 'SOVEREIGN CLIENT').toUpperCase(),
                expiryDate: '12/29',
                lastFour: String(activeAccount.accountNumber).slice(-4) || '8829',
                fullNumber: isCredit ? '5421 8890 2341 9920' : `4829 9012 3840 ${String(activeAccount.accountNumber).slice(-4) || '8829'}`,
                cvc: '381',
                network: isCredit ? 'Mastercard' : (activeCardPreset.network as any || 'Visa'),
                cardType: isCredit ? 'CREDIT' : 'DEBIT',
                design,
                balance: activeAccount.balance,
                creditDetails: isCredit ? {
                  creditLimit: 75000,
                  currentBalance: creditCardSpent,
                  statementBalance: 2150.00,
                  minimumPayment: 150.00,
                  paymentDueDate: new Date(Date.now() + 14 * 86400000),
                  apr: 14.24,
                } : undefined,
                controls: {
                  isFrozen: false,
                  onlinePurchases: true,
                  internationalTransactions: true,
                  transactionLimits: { daily: 50000, perTransaction: 25000 },
                  blockedCategories: [],
                },
              };

              return (
                <div className="w-full flex flex-col items-center">
                  <CardVisualizer
                    card={visualCard}
                    linkedAccount={activeAccount}
                    userProfile={userProfile}
                    forceReveal={cardDetailsRevealed}
                    showActionBar={false}
                    className="w-full"
                  />
                </div>
              );
            })()}

            {/* Spend Limit & Balance Bar */}
            <div className="w-full max-w-[400px] mt-3 p-3 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                {selectedCardTier === "debit"
                  ? "Linked Checking Balance:"
                  : selectedCardTier === "credit"
                  ? "Available Credit Line:"
                  : "Overnight Repo Line:"}
              </span>
              <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                {selectedCardTier === "debit"
                  ? formatCurrency(activeAccount.balance || 0)
                  : selectedCardTier === "credit"
                  ? `${formatCurrency(
                      Math.max(0, creditLimit - creditCardSpent)
                    )} of ${formatCurrency(creditLimit)}`
                  : formatCurrency(
                      activeCorrespondent.cardPresets.platinum.facilityLimit ||
                        totalNetWorth * 0.75
                    )}
              </span>
            </div>
          </div>

          {/* Right: Real-Time Operational Actions Grid */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsDeductionModalOpen(true)}
              className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 hover:from-emerald-500/25 hover:to-teal-500/20 border border-emerald-500/30 text-left transition-all cursor-pointer group shadow-sm"
            >
              <div className="flex items-center justify-between mb-2">
                <ShoppingBag className="w-4 h-4 text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform" />
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-black bg-emerald-500 text-slate-950">
                  LIVE POS
                </span>
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                Execute Card Deduction
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight block mt-0.5">
                Simulate live merchant spend & auto-deduct balance
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsLetterheadModalOpen(true)}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <FileText className="w-4 h-4 text-amber-500 dark:text-amber-400 group-hover:scale-110 transition-transform" />
                <Printer className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                Official Bank Letterhead
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight block mt-0.5">
                Printable statement with verified HQ & CEO signature
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsCustomerServiceModalOpen(true)}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <Headphones className="w-4 h-4 text-sky-500 dark:text-sky-400 group-hover:scale-110 transition-transform" />
                <PhoneCall className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                24/7 Priority Concierge
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight block mt-0.5">
                Direct private banker {activeCorrespondent.privateBanker.name}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsChristmasPresentsModalOpen(true)}
              className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-500/15 to-amber-500/10 hover:from-rose-500/25 hover:to-amber-500/20 border border-rose-500/30 text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <Gift className="w-4 h-4 text-rose-500 dark:text-rose-400 group-hover:scale-110 transition-transform" />
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-black bg-rose-500 text-white">
                  $500 BONUS
                </span>
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                Christmas Presents & Gifts
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight block mt-0.5">
                Unwrap annual client holiday cash gift box
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsStaffAwardsModalOpen(true)}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <Award className="w-4 h-4 text-yellow-500 dark:text-yellow-400 group-hover:scale-110 transition-transform" />
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                Staff Awards & Recognition
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight block mt-0.5">
                Banker of the quarter & compliance merit board
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsBettingModalOpen(true)}
              className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-500/15 to-indigo-500/10 hover:from-purple-500/25 hover:to-indigo-500/20 border border-purple-500/30 text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <Dice5 className="w-4 h-4 text-purple-500 dark:text-purple-400 group-hover:scale-110 transition-transform" />
                <span className="font-mono text-[10px] font-black text-purple-600 dark:text-purple-300">
                  {formatCurrency(bettingBalance)}
                </span>
              </div>
              <span className="text-xs font-black text-slate-900 dark:text-white block">
                Betting Liquidity Corridor
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight block mt-0.5">
                Regulated gaming & sportsbook debit settlement
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Feature Modals */}
      <DeductionModal
        isOpen={isDeductionModalOpen}
        onClose={() => setIsDeductionModalOpen(false)}
        correspondent={activeCorrespondent}
        activeAccount={activeAccount}
        userProfile={userProfile}
        formatCurrency={formatCurrency}
        creditCardSpent={creditCardSpent}
        creditCardLimit={creditLimit}
        onExecuteDeduction={handleExecuteCardDeduction}
        showNotice={showNotice}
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
    </div>
  );
};
