import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  BellIcon,
  FirstPacificLogo,
  MenuIcon,
} from "./Icons";
import {
  Notification,
  UserProfile,
  Account,
  Transaction,
  Recipient,
} from "../types";
import { MegaMenu } from "./MegaMenu";
import { NotificationsPanel } from "./NotificationsPanel";
import { ProfileDropdown } from "./ProfileDropdown";
import { useCurrency } from "../contexts/CurrencyContext";
import { useTheme } from "../contexts/ThemeContext";
import { useSystemOptions } from "../hooks/useSystemOptions";
import { Megaphone, AlertTriangle } from "lucide-react";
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
}) => {
  const systemOptions = useSystemOptions();
  const { displayCurrency, setDisplayCurrency } = useCurrency();
  const {
    theme,
    setTheme,
    isHighContrast,
  } = useTheme();
  const [isPanicModalOpen, setIsPanicModalOpen] = useState(false);
  const [freezeInputError, setFreezeInputError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [headerImgError, setHeaderImgError] = useState(false);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { isPrivacyMode, togglePrivacyMode } = usePrivacyMode();

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const profilePicInputRef = useRef<HTMLInputElement>(null);

  const getInitials = (name?: string) => {
    if (!name) return "FP";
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
    } catch (e) {
      console.error("Failed to freeze account", e);
    }
  };

  const activeThemeMode: "light" | "dark" | "system" =
    theme === "light" || theme === "dark" || theme === "system"
      ? theme
      : platformSettings?.themeMode === "light" ||
        platformSettings?.themeMode === "dark" ||
        platformSettings?.themeMode === "system"
      ? platformSettings.themeMode
      : "light";

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : false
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
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowNotifications(false);
        setShowProfile(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    setHeaderImgError(false);
  }, [userProfile.profilePictureUrl]);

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
        accounts={accounts}
        transactions={transactions}
        recipients={recipients}
        displayCurrency={displayCurrency}
        onSelectCurrency={setDisplayCurrency}
        isPrivacyMode={isPrivacyMode}
        onTogglePrivacyMode={togglePrivacyMode}
        activeThemeMode={activeThemeMode}
        onSelectThemeMode={handleSelectThemeMode}
        onOpenGlobalPrefs={onOpenGlobalPrefs}
        onLockSession={onLockSession}
        onOpenEmergencyFreeze={() => setIsPanicModalOpen(true)}
      />

      <header className="sticky top-0 z-40 bg-[#FFFFFF] dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-[#1F2937] shadow-sm transition-colors duration-200">
        {systemOptions?.platformAnnouncement?.active && (
          <div
            className={`py-2 px-4 flex items-center justify-center gap-3 text-white shadow-sm relative z-50 text-center ${
              systemOptions.platformAnnouncement.type === "critical"
                ? "bg-[#B91C1C]"
                : systemOptions.platformAnnouncement.type === "warning"
                  ? "bg-[#FFFBEB] dark:bg-[#451A03] text-[#92400E] dark:text-[#FCD34D] border-b border-[#FDE68A] dark:border-[#92400E]"
                  : "bg-[#012169] dark:bg-[#1E3A8A]"
            }`}
          >
            <Megaphone
              className={`w-4 h-4 flex-shrink-0 ${
                systemOptions.platformAnnouncement.type === "warning"
                  ? "text-[#92400E] dark:text-[#FCD34D]"
                  : "text-white"
              }`}
            />
            <div
              className={`text-[11px] sm:text-xs font-sans font-semibold tracking-wider leading-tight uppercase ${
                systemOptions.platformAnnouncement.type === "warning"
                  ? "text-[#92400E] dark:text-[#FCD34D]"
                  : "text-white"
              }`}
              dangerouslySetInnerHTML={{
                __html: systemOptions.platformAnnouncement.message,
              }}
            />
          </div>
        )}

        <div className="mx-auto w-full max-w-[1720px] px-3 sm:px-5 md:px-6 lg:px-8">
          <div className="flex h-14 sm:h-16 items-center justify-between gap-3 w-full">
            {/* Left: Logo + First Pacific Bank */}
            <Link
              to="/dashboard"
              className="flex items-center gap-2.5 shrink-0 min-w-0 group transition-opacity hover:opacity-90"
              aria-label="First Pacific Bank Dashboard"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#F3F4F6] dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#334155] flex items-center justify-center shrink-0">
                <FirstPacificLogo className="w-5 h-5 sm:w-6 sm:h-6 text-[#012169] dark:text-[#93C5FD] shrink-0" />
              </div>
              <span className="font-serif font-bold text-sm sm:text-[16px] text-[#012169] dark:text-white uppercase tracking-[0.04em] whitespace-nowrap truncate">
                First Pacific Bank
              </span>
            </Link>

            {/* Right: Bell Icon, Profile Avatar, Menu */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Notifications Bell */}
              <div ref={notificationsRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const next = !showNotifications;
                    setShowProfile(false);
                    setShowNotifications(next);
                    if (next && unreadCount > 0) {
                      onMarkNotificationsAsRead();
                    }
                  }}
                  className="relative flex items-center justify-center h-9 w-9 sm:h-10 sm:w-10 rounded-full text-[#374151] dark:text-[#E5E7EB] hover:text-[#012169] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] border border-transparent hover:border-[#E5E7EB] dark:hover:border-[#334155] transition-colors cursor-pointer"
                  title="Notifications"
                  aria-label="Notifications"
                  aria-expanded={showNotifications}
                >
                  <BellIcon className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex min-w-[16px] h-[16px] px-1 items-center justify-center rounded-full bg-[#C41230] text-[9px] font-bold text-white ring-2 ring-[#FFFFFF] dark:ring-[#111827] tabular-nums">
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

              {/* User Profile Avatar */}
              <div ref={profileRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    setShowProfile((prev) => !prev);
                  }}
                  className="flex items-center justify-center p-0.5 rounded-full hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] ring-1 ring-[#D1D5DB] dark:ring-[#334155] hover:ring-[#012169]/40 dark:hover:ring-[#60A5FA]/50 transition-all cursor-pointer"
                  title={`${userProfile.name} (${
                    userProfile.role === "super_admin"
                      ? "Super Admin"
                      : userProfile.role === "admin"
                      ? "Administrator"
                      : userProfile.position || "Verified Client"
                  })`}
                  aria-label="Profile Menu"
                  aria-expanded={showProfile}
                >
                  <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden shrink-0 bg-[#012169] text-white flex items-center justify-center">
                    {userProfile.profilePictureUrl && !headerImgError ? (
                      <img
                        src={userProfile.profilePictureUrl}
                        alt={userProfile.name || "User Profile"}
                        onError={() => setHeaderImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] font-semibold tracking-wider">
                        {getInitials(userProfile.name)}
                      </span>
                    )}
                    <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 border border-white dark:border-[#111827] rounded-full" />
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

              {/* Menu Button */}
              <button
                type="button"
                onClick={() => {
                  setShowNotifications(false);
                  setShowProfile(false);
                  onMenuToggle();
                }}
                className="flex items-center justify-center h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-[#F3F4F6] dark:bg-[#1E293B] border border-[#D1D5DB] dark:border-[#334155] hover:bg-[#E5E7EB] dark:hover:bg-[#334155] text-[#012169] dark:text-[#F9FAFB] transition-colors cursor-pointer"
                title="Open Menu"
                aria-label="Open Menu"
                aria-expanded={isMenuOpen}
              >
                <MenuIcon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        </div>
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
                    const input = document.getElementById("freeze-input-verification") as HTMLInputElement;
                    if (input && input.value.trim().toUpperCase() === "FREEZE") {
                      setFreezeInputError(null);
                      handlePanicFreeze();
                    } else {
                      setFreezeInputError("Please type FREEZE to confirm this security freeze.");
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
