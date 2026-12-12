import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  BellIcon,
  GlobeAmericasIcon,
  SearchIcon,
  MoonIcon,
  SunIcon,
  XIcon,
  UserCircleIcon,
  WalletIcon,
  UserGroupIcon,
  ActivityIcon,
  BankIcon,
  FirstPacificLogo,
  SendIcon,
  Cog8ToothIcon,
  MenuIcon,
} from "./Icons";
import {
  Notification,
  View,
  UserProfile,
  Account,
  Transaction,
  Recipient,
} from "../types";
import { MegaMenu } from "./MegaMenu";
import { NotificationsPanel } from "./NotificationsPanel";
import { useLanguage } from "../contexts/LanguageContext";
import { ProfileDropdown } from "./ProfileDropdown";
import { CurrencySelector } from "./CurrencySelector";
import { LanguageSelector } from "./LanguageSelector";
import { useCurrency } from "../contexts/CurrencyContext";
import { useTheme } from "../contexts/ThemeContext";
import { useSystemOptions } from "../hooks/useSystemOptions";
import { Lock, Megaphone, Camera as LucideCamera, AlertTriangle, Eye, EyeOff, QrCode, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { db } from "../services/database";
import { Haptics } from "../utils/haptics";
import { usePrivacyMode } from "../hooks/usePrivacyMode";
import { applyDynamicBankFaviconToDOM } from "../utils/dynamicFavicon";

interface HeaderProps {
  onMenuToggle: () => void;
  isMenuOpen: boolean;
  onOpenLogoutConfirm: () => void;
  notifications: Notification[];
  onMarkNotificationsAsRead: () => void;
  userProfile: UserProfile;
  onOpenLanguageSelector: () => void;
  onOpenGlobalPrefs: () => void;
  onUpdateProfilePicture: (url: string) => void;
  onOpenSendMoneyFlow: (
    initialTab?: "send" | "split" | "deposit",
    openQr?: boolean,
  ) => void;
  onOpenWireTransfer: (data?: any) => void;
  onOpenAdminDashboard?: () => void;
  accounts: Account[];
  transactions: Transaction[];
  recipients: Recipient[];
  onLockSession?: () => void;
  platformSettings?: any;
  onUpdatePlatformSettings?: (settings: any) => void;
  totalNetWorth?: number;
}

export const Header: React.FC<HeaderProps> = ({
  onMenuToggle,
  isMenuOpen,
  onOpenLogoutConfirm,
  notifications,
  onMarkNotificationsAsRead,
  userProfile,
  onOpenLanguageSelector,
  onOpenGlobalPrefs,
  onUpdateProfilePicture,
  onOpenSendMoneyFlow,
  onOpenWireTransfer,
  onOpenAdminDashboard,
  accounts,
  transactions,
  recipients,
  onLockSession,
  platformSettings,
  onUpdatePlatformSettings,
  totalNetWorth,
}) => {
  const systemOptions = useSystemOptions();
  const { displayCurrency, setDisplayCurrency } = useCurrency();
  const {
    theme,
    setTheme,
    isHighContrast,
  } = useTheme();
  const { t } = useLanguage();
  const [isPanicModalOpen, setIsPanicModalOpen] = useState(false);
  const [freezeInputError, setFreezeInputError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [headerImgError, setHeaderImgError] = useState(false);

  const getInitials = (name?: string) => {
    if (!name) return 'FP';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const handlePanicFreeze = async () => {
    try {
      await db.updateUserProfile(userProfile.email, { isFrozen: true });
      setIsPanicModalOpen(false);
      // Optional: force a page reload or let real-time listener update state.
    } catch (e) {
      console.error('Failed to freeze account', e);
    }
  };

  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{
    accounts: Account[];
    recipients: Recipient[];
    transactions: Transaction[];
  }>({ accounts: [], recipients: [], transactions: [] });

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { isPrivacyMode, togglePrivacyMode } = usePrivacyMode();

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const profilePicInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  const activeThemeMode: "light" | "dark" | "system" =
    theme === "light" || theme === "dark" || theme === "system"
      ? theme
      : platformSettings?.themeMode === "light" ||
        platformSettings?.themeMode === "dark" ||
        platformSettings?.themeMode === "system"
      ? platformSettings.themeMode
      : "dark";

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : true
  );

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const isDarkEffective =
    activeThemeMode === "dark" ||
    (activeThemeMode === "system" && systemPrefersDark);

  useEffect(() => {
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      if (isDarkEffective) {
        root.classList.add("dark");
        root.setAttribute("data-theme", "dark");
      } else {
        root.classList.remove("dark");
        root.setAttribute("data-theme", "light");
      }
      root.setAttribute("data-theme-mode", activeThemeMode);
    }

    applyDynamicBankFaviconToDOM(activeThemeMode, systemPrefersDark, {
      isHighContrast,
    });
  }, [activeThemeMode, isDarkEffective, systemPrefersDark, isHighContrast]);

  const handleSelectThemeMode = (nextMode: "light" | "dark" | "system") => {
    Haptics.tap();
    setTheme(nextMode);
    if (onUpdatePlatformSettings) {
      onUpdatePlatformSettings({ themeMode: nextMode });
    }
    applyDynamicBankFaviconToDOM(nextMode, systemPrefersDark, {
      isHighContrast,
    });
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setShowProfile(false);
      }
      if (
        themeMenuRef.current &&
        !themeMenuRef.current.contains(event.target as Node)
      ) {
        setShowThemeMenu(false);
      }
      if (
        mobileSearchRef.current &&
        !mobileSearchRef.current.contains(event.target as Node) &&
        !(event.target as HTMLElement)?.closest?.('[data-mobile-search-toggle="true"]')
      ) {
        setIsSearchFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMobileSearchOpen(false);
        setIsSearchFocused(false);
        setShowNotifications(false);
        setShowProfile(false);
        setShowThemeMenu(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isMobileSearchOpen) {
      setIsSearchFocused(true);
      const timer = setTimeout(() => {
        mobileSearchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isMobileSearchOpen]);

  useEffect(() => {
    if (!searchQuery.trim() || (!isSearchFocused && !isMobileSearchOpen)) {
      setSearchResults({ accounts: [], recipients: [], transactions: [] });
      return;
    }

    const lowerQuery = searchQuery.toLowerCase();

    const filteredAccounts = accounts.filter(
      (acc) =>
        acc.nickname?.toLowerCase().includes(lowerQuery) ||
        acc.accountNumber.includes(lowerQuery) ||
        acc.type.toLowerCase().includes(lowerQuery),
    );

    const filteredRecipients = recipients.filter(
      (rec) =>
        rec.fullName.toLowerCase().includes(lowerQuery) ||
        rec.nickname?.toLowerCase().includes(lowerQuery) ||
        rec.bankName.toLowerCase().includes(lowerQuery) ||
        rec.id.toLowerCase().includes(lowerQuery),
    );

    const filteredTransactions = transactions.filter(
      (tx) =>
        tx.description.toLowerCase().includes(lowerQuery) ||
        tx.recipient.fullName.toLowerCase().includes(lowerQuery) ||
        String(tx.sendAmount).includes(lowerQuery) ||
        tx.purpose?.toLowerCase().includes(lowerQuery),
    );

    setSearchResults({
      accounts: filteredAccounts,
      recipients: filteredRecipients,
      transactions: filteredTransactions,
    });
  }, [searchQuery, isSearchFocused, isMobileSearchOpen, accounts, recipients, transactions]);

  const handlePictureClick = () => {
    profilePicInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setUploadError("Please select an image smaller than 2MB.");
        return;
      }
      setIsUploading(true);
      const reader = new FileReader();
      reader.onload = () => {
        setTimeout(() => {
          onUpdateProfilePicture(reader.result as string);
          setIsUploading(false);
        }, 1500);
      };
      reader.readAsDataURL(file);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <>
      <MegaMenu
        isOpen={isMenuOpen}
        onClose={onMenuToggle}
        userProfile={userProfile}
        onOpenSendMoneyFlow={onOpenSendMoneyFlow}
        onOpenWireTransfer={onOpenWireTransfer}
        onOpenLogoutConfirm={onOpenLogoutConfirm}
      />

      <header className="sticky top-0 z-40 bg-white dark:bg-slate-900/95 border-b border-slate-200 dark:border-white/10 shadow-sm transition-all duration-300 header-cq-root @container">

        {systemOptions?.platformAnnouncement?.active && (
          <div
            className={`py-2 px-4 flex items-center justify-center gap-3 text-white shadow-lg relative z-50 text-center ${
              systemOptions.platformAnnouncement.type === "critical"
                ? "bg-gradient-to-r from-red-600 via-rose-600 to-red-600"
                : systemOptions.platformAnnouncement.type === "warning"
                  ? "bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-[#0F172A]"
                  : "bg-gradient-to-r from-primary via-sky-500 to-primary"
            }`}
          >
            <Megaphone
              className={`w-5 h-5 flex-shrink-0 animate-pulse ${systemOptions.platformAnnouncement.type === "warning" ? "text-[#0F172A]" : "text-white"}`}
            />
            <div
              className={`text-[11px] sm:text-xs font-sans font-black tracking-widest leading-tight uppercase ${systemOptions.platformAnnouncement.type === "warning" ? "text-[#0F172A]" : "text-white"}`}
              dangerouslySetInnerHTML={{
                __html: systemOptions.platformAnnouncement.message,
              }}
            />
          </div>
        )}

        <div className="mx-auto w-full max-w-[1720px] px-2.5 sm:px-4 md:px-6 lg:px-8">
          <div className="flex min-h-[3.25rem] sm:min-h-[3.75rem] py-1.5 items-center justify-between gap-1.5 sm:gap-2.5 flex-nowrap w-full">
            {/* Left Side: Clean Brand Lockup */}
            <div className="flex items-center shrink-0 min-w-0">
              <Link
                to="/dashboard"
                className="flex flex-row items-center gap-2.5 group transition-opacity shrink-0"
                aria-label="First Pacific Bank Dashboard"
              >
                <FirstPacificLogo className="w-5 h-5 text-slate-900 dark:text-[#D4AF37] shrink-0" />
                <span className="font-serif font-bold text-sm sm:text-base text-slate-950 dark:text-white tracking-tight whitespace-nowrap">
                  First Pacific Bank
                </span>
              </Link>
            </div>

            {/* Center: Search (Desktop & Tablet) */}
            <div className="hidden md:flex flex-1 min-w-0 max-w-sm lg:max-w-md xl:max-w-lg mx-2 lg:mx-4 relative items-center header-cq-search-tablet">
              <div className="relative group w-full">
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transform text-slate-400 group-focus-within:text-primary transition-colors h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search portfolios, transactions, or contacts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() =>
                    setTimeout(() => setIsSearchFocused(false), 200)
                  }
                  className="w-full rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 py-2 pl-10 pr-9 text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all duration-300"
                />
                {searchQuery.length > 0 && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full"
                    aria-label="Clear search query"
                  >
                    <XIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {/* Desktop Search Results Dropdown */}
              {isSearchFocused && searchQuery.length > 1 && (
                <div className="absolute top-full mt-2 w-full bg-white dark:bg-[#0c111c] rounded-xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden z-50 animate-fade-in-up">
                  <ul className="max-h-96 overflow-y-auto custom-scrollbar">
                    {searchResults.accounts.length > 0 && (
                      <li className="px-4 pt-3 pb-1 text-xs font-bold text-primary uppercase tracking-wider">
                        Accounts
                      </li>
                    )}
                    {searchResults.accounts.map((acc) => (
                      <li key={acc.id}>
                        <Link
                          to="/accounts"
                          className="flex items-center gap-3 px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm text-slate-900 dark:text-white transition-colors"
                        >
                          <BankIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          {acc.nickname || acc.type}
                        </Link>
                      </li>
                    ))}

                    {searchResults.recipients.length > 0 && (
                      <li className="px-4 pt-3 pb-1 text-xs font-bold text-primary uppercase tracking-wider">
                        Recipients
                      </li>
                    )}
                    {searchResults.recipients.map((rec) => (
                      <li key={rec.id}>
                        <Link
                          to="/recipients"
                          className="flex items-center gap-3 px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm text-slate-900 dark:text-white transition-colors"
                        >
                          <UserGroupIcon className="w-4 h-4 text-primary" />
                          {rec.fullName}
                        </Link>
                      </li>
                    ))}

                    {searchResults.transactions.length > 0 && (
                      <li className="px-4 pt-3 pb-1 text-xs font-bold text-primary uppercase tracking-wider">
                        Transactions
                      </li>
                    )}
                    {searchResults.transactions.map((tx) => (
                      <li key={tx.id}>
                        <Link
                          to="/history"
                          className="flex items-center gap-3 px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm text-slate-900 dark:text-white transition-colors"
                        >
                          <ActivityIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          {tx.description}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right Side: Balanced Action & Utility Cluster */}
            <div className="flex items-center gap-1 sm:gap-1.5 lg:gap-2 ml-auto shrink-0 flex-nowrap justify-end">
              <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap justify-end">
                {/* Quick QR Pay Navigation Trigger (Visible across Mobile, Tablet, Desktop) */}
                <button
                  type="button"
                  data-testid="header-quick-qr-pay-btn"
                  onClick={() => onOpenSendMoneyFlow("send", true)}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 bg-primary text-white hover:bg-emerald-800 dark:hover:bg-emerald-600 rounded-lg transition-all shadow-sm shrink-0 whitespace-nowrap cursor-pointer"
                  title="Quick QR Pay — Scan bank QR code to initiate payment"
                >
                  <QrCode className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-bold tracking-wide whitespace-nowrap">
                    <span className="min-[420px]:hidden">QR Pay</span>
                    <span className="hidden min-[420px]:inline">Quick QR Pay</span>
                  </span>
                </button>

                <div className="hidden lg:flex items-center gap-0.5 shrink-0 header-cq-hide-compact header-cq-item">
                  <LanguageSelector className="text-slate-900 dark:text-white hover:text-primary" />
                  <CurrencySelector
                    selectedCurrency={displayCurrency}
                    onSelect={setDisplayCurrency}
                    label="Change Currency"
                    className="text-slate-900 dark:text-white hover:text-primary"
                  />
                </div>

                {/* Real-time Discreet Privacy Mode (Hide/Show Balances) */}
                <button
                  onClick={togglePrivacyMode}
                  className="hidden sm:flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-lg text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  title={isPrivacyMode ? "Show All Balances" : "Hide Balances (Discreet Mode)"}
                  aria-label={isPrivacyMode ? "Show All Balances" : "Hide Balances"}
                >
                  {isPrivacyMode ? (
                    <EyeOff className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>

                {/* Global Preferences Cog */}
                <button
                  onClick={onOpenGlobalPrefs}
                  className="hidden lg:flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-lg text-slate-700 dark:text-slate-200 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  title="Global Preferences"
                  aria-label="Global Preferences"
                >
                  <Cog8ToothIcon className="h-4 w-4" />
                </button>

                {/* Minimalist Theme Toggle & Dropdown */}
                <div ref={themeMenuRef} className="relative shrink-0">
                  <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleSelectThemeMode(isDarkEffective ? "light" : "dark")}
                      aria-label={isDarkEffective ? "Switch to light mode" : "Switch to dark mode"}
                      title={isDarkEffective ? "Switch to Light Mode" : "Switch to Dark Mode"}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      {isDarkEffective ? (
                        <>
                          <SunIcon className="w-3.5 h-3.5 text-amber-400" />
                          <span className="hidden sm:inline">Light</span>
                        </>
                      ) : (
                        <>
                          <MoonIcon className="w-3.5 h-3.5 text-slate-700" />
                          <span className="hidden sm:inline">Dark</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowThemeMenu((prev) => !prev)}
                      aria-label="Theme options"
                      aria-expanded={showThemeMenu}
                      className="px-1.5 py-1.5 border-l border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </div>

                  <AnimatePresence>
                    {showThemeMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 z-[9999]"
                      >
                        {(
                          [
                            { id: "light", label: "Light Mode" },
                            { id: "dark", label: "Dark Mode" },
                            { id: "system", label: "System Default" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              handleSelectThemeMode(opt.id);
                              setShowThemeMenu(false);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              activeThemeMode === opt.id
                                ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Lock Session */}
                {onLockSession && (
                  <button
                    onClick={onLockSession}
                    className="p-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center cursor-pointer"
                    title="Lock Session"
                    aria-label="Lock Session"
                  >
                    <Lock className="h-4 w-4" />
                  </button>
                )}

                {/* Mobile Search Toggle Button (Directly reachable on mobile/small tablets) */}
                <button
                  data-mobile-search-toggle="true"
                  onClick={() => {
                    setIsMobileSearchOpen(!isMobileSearchOpen);
                  }}
                  className={`p-1.5 rounded-full transition-colors md:hidden shrink-0 h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center cursor-pointer ${
                    isMobileSearchOpen
                      ? "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-400 ring-1 ring-emerald-500/50"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                  title={isMobileSearchOpen ? "Close Search" : "Search portfolios and accounts"}
                  aria-label={isMobileSearchOpen ? "Close Search" : "Search portfolios and accounts"}
                  aria-expanded={isMobileSearchOpen}
                >
                  {isMobileSearchOpen ? (
                    <XIcon className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <SearchIcon className="h-4 w-4" />
                  )}
                </button>

                {/* Panic/Freeze Button */}
                <button
                  onClick={() => setIsPanicModalOpen(true)}
                  className="hidden md:flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-full text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 hover:text-rose-700 dark:hover:text-rose-300 transition-colors shrink-0 cursor-pointer"
                  title="Panic / Freeze Account"
                  aria-label="Emergency Freeze Account"
                >
                  <AlertTriangle className="h-4.5 w-4.5" />
                </button>

                {/* Notifications Bell */}
                <div ref={notificationsRef} className="relative shrink-0">
                  <button
                    onClick={() => {
                      setShowNotifications(!showNotifications);
                      if (!showNotifications && unreadCount > 0) {
                        onMarkNotificationsAsRead();
                      }
                    }}
                    className="p-1.5 rounded-full text-slate-700 dark:text-slate-200 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative group h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center cursor-pointer"
                    title="Notifications"
                    aria-label="Notifications"
                  >
                    <BellIcon className="h-4 w-4 sm:h-4.5 sm:w-4.5 transition-colors" />
                    {unreadCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-600 text-[8px] font-bold text-white ring-1.5 ring-white dark:ring-[#0c111c] shadow-sm tabular-nums">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>
                  {showNotifications && (
                    <NotificationsPanel
                      notifications={notifications}
                      onClose={() => setShowNotifications(false)}
                      onMarkNotificationsAsRead={onMarkNotificationsAsRead}
                    />
                  )}
                </div>

                {/* Mega Menu Toggle Button */}
                <button
                  onClick={onMenuToggle}
                  className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 hover:border-emerald-500/50 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-900 dark:text-white transition-colors shadow-sm active:scale-95 shrink-0 h-8 sm:h-9 cursor-pointer"
                  title="Open Navigation Menu"
                  aria-label="Open Navigation Menu"
                >
                  <MenuIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-700 dark:text-emerald-400" />
                  <span className="font-sans font-black text-[9px] tracking-wider uppercase leading-none hidden min-[380px]:inline">
                    MENU
                  </span>
                </button>

                {/* User Profile Avatar */}
                <div ref={profileRef} className="relative shrink-0">
                  <button
                    onClick={() => setShowProfile(!showProfile)}
                    className="flex items-center gap-1.5 p-0.5 sm:p-1 rounded-full text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ring-1 ring-slate-200 dark:ring-white/10 hover:ring-emerald-500/50 shadow-sm group relative cursor-pointer"
                    title={`${userProfile.name} (${userProfile.role === 'super_admin' ? 'Super Admin' : userProfile.role === 'admin' ? 'Administrator' : userProfile.position || 'Verified Customer'})`}
                    aria-label="Profile Menu"
                  >
                    <div className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
                      {userProfile.profilePictureUrl && !headerImgError ? (
                        <img
                          src={userProfile.profilePictureUrl}
                          alt={userProfile.name || "User Profile"}
                          onError={() => setHeaderImgError(true)}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white font-black text-[10px] sm:text-xs flex items-center justify-center tracking-wider">
                          {getInitials(userProfile.name)}
                        </div>
                      )}
                      <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 border border-white dark:border-[#0c111c] rounded-full" />
                    </div>

                    {/* Compact Name/Role Tag on Desktop */}
                    <div className="hidden xl:flex flex-col items-start pr-2 text-left">
                      <span className="text-[11px] font-bold text-slate-900 dark:text-white leading-none truncate max-w-[96px]">
                        {userProfile.name.split(' ')[0]}
                      </span>
                      <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400 leading-none mt-1 uppercase tracking-wider">
                        {userProfile.role === 'super_admin' ? 'Super Admin' : userProfile.role === 'admin' ? 'Admin' : userProfile.position || 'Verified'}
                      </span>
                    </div>
                  </button>
                  <input
                    type="file"
                    ref={profilePicInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*"
                  />
                  {showProfile && (
                    <ProfileDropdown
                      userProfile={userProfile}
                      onClose={() => setShowProfile(false)}
                      onOpenLogoutConfirm={onOpenLogoutConfirm}
                      onUpdateProfilePicture={onUpdateProfilePicture}
                      isUploading={isUploading}
                      handlePictureClick={handlePictureClick}
                      onOpenAdminDashboard={onOpenAdminDashboard}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Search Row - Expandable inline search bar directly beneath top bar */}
        {isMobileSearchOpen && (
          <div
            ref={mobileSearchRef}
            className="md:hidden w-full px-2 sm:px-4 pb-2.5 pt-1 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-md transition-all duration-200 animate-fade-in"
          >
            <div className="relative flex items-center gap-1.5 sm:gap-2">
              <div className="relative flex-1 group">
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 transform text-slate-400 group-focus-within:text-emerald-500 transition-colors h-4 w-4" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  placeholder="Search accounts, recipients, or transactions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  className="w-full rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 py-2 pl-9 pr-8 text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none shadow-sm transition-all"
                  autoFocus
                />
                {searchQuery.length > 0 && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      mobileSearchInputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full"
                    aria-label="Clear search"
                  >
                    <XIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                onClick={() => {
                  setIsMobileSearchOpen(false);
                  setIsSearchFocused(false);
                  setSearchQuery("");
                }}
                className="px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                Cancel
              </button>
            </div>

            {/* Mobile Search Results Floating Dropdown */}
            {isSearchFocused && searchQuery.length > 1 && (
              <div className="mt-2 max-h-[60vh] overflow-y-auto custom-scrollbar bg-white dark:bg-[#0c111c] rounded-xl border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden divide-y divide-slate-100 dark:divide-white/5 animate-fade-in-up">
                {searchResults.accounts.length === 0 &&
                searchResults.recipients.length === 0 &&
                searchResults.transactions.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
                    No matching accounts, recipients, or transactions found for "{searchQuery}".
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-white/5">
                    {searchResults.accounts.length > 0 && (
                      <div>
                        <li className="px-3.5 pt-2.5 pb-1 text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/50">
                          Accounts ({searchResults.accounts.length})
                        </li>
                        {searchResults.accounts.map((acc) => (
                          <li key={acc.id}>
                            <Link
                              to="/accounts"
                              onClick={() => {
                                setIsMobileSearchOpen(false);
                                setIsSearchFocused(false);
                              }}
                              className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-[#0F172A] dark:text-white transition-colors"
                            >
                              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <BankIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="truncate">{acc.nickname || acc.type}</span>
                                <span className="text-[10px] text-slate-400 font-mono font-normal">•••• {acc.accountNumber.slice(-4)}</span>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </div>
                    )}

                    {searchResults.recipients.length > 0 && (
                      <div>
                        <li className="px-3.5 pt-2.5 pb-1 text-[10px] font-black text-primary uppercase tracking-wider bg-slate-50 dark:bg-slate-900/50">
                          Recipients ({searchResults.recipients.length})
                        </li>
                        {searchResults.recipients.map((rec) => (
                          <li key={rec.id}>
                            <Link
                              to="/recipients"
                              onClick={() => {
                                setIsMobileSearchOpen(false);
                                setIsSearchFocused(false);
                              }}
                              className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-[#0F172A] dark:text-white transition-colors"
                            >
                              <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                <UserGroupIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="truncate">{rec.fullName}</span>
                                <span className="text-[10px] text-slate-400 font-normal">{rec.bankName}</span>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </div>
                    )}

                    {searchResults.transactions.length > 0 && (
                      <div>
                        <li className="px-3.5 pt-2.5 pb-1 text-[10px] font-black text-amber-500 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/50">
                          Transactions ({searchResults.transactions.length})
                        </li>
                        {searchResults.transactions.map((tx) => (
                          <li key={tx.id}>
                            <Link
                              to="/history"
                              onClick={() => {
                                setIsMobileSearchOpen(false);
                                setIsSearchFocused(false);
                              }}
                              className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-[#0F172A] dark:text-white transition-colors"
                            >
                              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
                                <ActivityIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="flex flex-col min-w-0 flex-1">
                                <span className="truncate">{tx.description}</span>
                                <span className="text-[10px] text-slate-400 font-mono font-normal">
                                  {tx.recipient?.fullName ? `To: ${tx.recipient.fullName}` : tx.purpose || 'Cleared'}
                                </span>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </div>
                    )}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Panic / Freeze Modal */}
      {isPanicModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-white/10 overflow-hidden animate-fade-in-up">
            <div className="p-6">
              <div className="flex items-center gap-3 text-red-600 dark:text-red-500 mb-4">
                <AlertTriangle className="w-8 h-8" />
                <h3 className="text-xl font-bold font-serif">Emergency Freeze</h3>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 mb-6 leading-relaxed">
                Activating the freeze protocol will immediately lock all your accounts and linked cards.
                All outgoing transaction capabilities will be disabled until you complete an identity verification.
                To proceed, please verify your identity by typing <strong className="text-slate-900 dark:text-white">FREEZE</strong> below.
              </p>

              {uploadError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-3">
                  {uploadError}
                </p>
              )}

              <input 
                type="text" 
                placeholder="Type FREEZE"
                onChange={() => setFreezeInputError(null)}
                className="w-full bg-slate-50 dark:bg-[#0c111c] border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 mb-2 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-bold text-slate-900 dark:text-white placeholder:text-slate-400 uppercase"
                id="freeze-input-verification"
              />
              {freezeInputError && (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-4">
                  {freezeInputError}
                </p>
              )}
              
              <div className="flex flex-col sm:flex-row gap-3 mt-4">
                <button
                  onClick={() => {
                    setFreezeInputError(null);
                    setIsPanicModalOpen(false);
                  }}
                  className="flex-1 px-4 py-2 text-sm font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const input = document.getElementById('freeze-input-verification') as HTMLInputElement;
                    if (input && input.value.trim().toUpperCase() === 'FREEZE') {
                      setFreezeInputError(null);
                      handlePanicFreeze();
                    } else {
                      setFreezeInputError('Please type FREEZE to confirm this security freeze.');
                    }
                  }}
                  className="flex-1 px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-lg shadow-red-500/30 transition-all"
                >
                  Confirm Freeze
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
