
import React, { useEffect, useState, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
    HomeIcon, SendIcon, UserGroupIcon, ActivityIcon, CogIcon, CreditCardIcon, 
    LifebuoyIcon, CashIcon, QuestionMarkCircleIcon, WalletIcon, ChartBarIcon, 
    ShoppingBagIcon, MapPinIcon, XIcon, PremiumReservedBankLogo, CubeTransparentIcon,
    ClipboardDocumentIcon, AirplaneTicketIcon, WrenchScrewdriverIcon, PuzzlePieceIcon, SparklesIcon,
    TrendingUpIcon, PlusCircleIcon, MapIcon, LightningBoltIcon, QrCodeIcon, ShieldCheckIcon,
    GlobeAmericasIcon, BuildingOfficeIcon, LogoutIcon, BellIcon, PackageIcon, HeartIcon, LockClosedIcon, FirstPacificLogo
} from './Icons';
import { View, UserProfile, Account, Transaction, Recipient } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useSystemOptions } from '../hooks/useSystemOptions';
import { CurrencySelector } from './CurrencySelector';
import { LanguageSelector } from './LanguageSelector';
import { SearchIcon, BankIcon, MoonIcon, SunIcon, Cog8ToothIcon } from './Icons';
import { QrCode, Eye, EyeOff, Lock, AlertTriangle } from 'lucide-react';
import boardroomBg from '../src/assets/images/fpb_boardroom_panoramic_1797989323233.jpg';
import paymentsDeskBg from '../src/assets/images/fpb_global_payments_desk_1797989323133.jpg';
import wealthLoungeBg from '../src/assets/images/fpb_private_wealth_lounge_1797989323993.jpg';
import travelLoungeBg from '../src/assets/images/fpb_aviation_travel_lounge_1797989325524.jpg';
import atriumBg from '../src/assets/images/fpb_concierge_atrium_1797989324021.jpg';

const VIEW_FEATURE_MAP: Record<string, string> = {
    accounts: 'accounts',
    cards: 'cards',
    wallet: 'virtual_wallet',
    qrScanner: 'qr_pay',
    send: 'transfers',
    wire: 'transfers',
    invest: 'invest',
    crypto: 'crypto',
    loans: 'loans',
    support: 'support_chat',
    deposits: 'deposits',
    withdrawals: 'withdrawals',
    certificates: 'certificates',
    statements: 'statements',
    casino: 'casino',
    'joint-accounts': 'joint_accounts',
};

interface MegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onOpenSendMoneyFlow: (initialTab?: 'send' | 'split' | 'deposit', openQr?: boolean) => void;
  onOpenWireTransfer: (data?: any) => void;
  onOpenLogoutConfirm: () => void;
  accounts?: Account[];
  transactions?: Transaction[];
  recipients?: Recipient[];
  displayCurrency?: string;
  onSelectCurrency?: (currency: string) => void;
  isPrivacyMode?: boolean;
  onTogglePrivacyMode?: () => void;
  activeThemeMode?: 'light' | 'dark' | 'system';
  onSelectThemeMode?: (mode: 'light' | 'dark' | 'system') => void;
  onOpenGlobalPrefs?: () => void;
  onLockSession?: () => void;
  onOpenEmergencyFreeze?: () => void;
}

type MenuCategory = 'Banking' | 'Payments' | 'Wealth' | 'Lifestyle' | 'Support';

const CATEGORY_INFO: Record<MenuCategory, { image: string, title: string, description: string }> = {
    Banking: {
        image: boardroomBg,
        title: "Master Your Everyday Finances.",
        description: "Access premium checking, high-yield savings, and exclusive metal cards designed for the global citizen."
    },
    Payments: {
        image: paymentsDeskBg,
        title: "Global Reach, Instant Speed.",
        description: "Send money to over 190 countries with real-time tracking and institutional-grade settlement."
    },
    Wealth: {
        image: wealthLoungeBg,
        title: "Grow Your Portfolio Intelligently.",
        description: "Unlock access to global markets, digital assets, and advisory-driven wealth management strategies."
    },
    Lifestyle: {
        image: travelLoungeBg,
        title: "Experience a World Without Borders.",
        description: "Exclusive travel perks, bespoke concierge services, and seamless logistics for your high-value assets."
    },
    Support: {
        image: atriumBg,
        title: "We Are Here For You, 24/7.",
        description: "Bank-grade security protocols and priority support channels ensure your peace of mind around the clock."
    },
};

const menuConfig: {
    id: MenuCategory;
    titleKey: string;
    items: {
        view: View;
        labelKey: string;
        description: string;
        icon: React.ComponentType<{ className?: string }> | any;
    }[];
}[] = [
    {
        id: 'Banking',
        titleKey: 'nav_banking',
        items: [
            { view: 'dashboard', labelKey: 'header_title_dashboard', description: "Portfolio overview.", icon: HomeIcon },
            { view: 'accounts', labelKey: 'header_title_accounts', description: "Checking & Savings.", icon: WalletIcon },
            { view: 'cards', labelKey: 'header_title_cards', description: "Card management.", icon: CreditCardIcon },
            { view: 'wallet', labelKey: 'header_title_wallet', description: "Contactless hub.", icon: QrCodeIcon },
            { view: 'qrScanner', labelKey: 'NFC Scanner', description: "Physical terminal sync.", icon: MapPinIcon },
            { view: 'multisig', labelKey: 'Multi-Sig Vault', description: "Multi-signature auth.", icon: ShieldCheckIcon },
            { view: 'inbox', labelKey: 'Secure Inbox', description: "Financial notices & receipts.", icon: BellIcon },
            { view: 'atmLocator', labelKey: 'header_title_atmLocator', description: "Find global nodes.", icon: MapIcon },
        ]
    },
    {
        id: 'Payments',
        titleKey: 'nav_payments',
        items: [
            { view: 'send', labelKey: 'header_title_send', description: "Domestic & P2P.", icon: SendIcon },
            { view: 'wire', labelKey: 'quick_actions_send_money', description: "Global SWIFT/IBAN.", icon: GlobeAmericasIcon },
            { view: 'network', labelKey: 'Global Network', description: "Institutional banking.", icon: BuildingOfficeIcon },
            { view: 'recipients', labelKey: 'header_title_recipients', description: "Node directory.", icon: UserGroupIcon },
            { view: 'history', labelKey: 'header_title_history', description: "Audit ledger.", icon: ActivityIcon },
            { view: 'digital-store', labelKey: 'Gift Cards', description: "Steam, Apple, Visa & more.", icon: ShoppingBagIcon },
            { view: 'quickteller', labelKey: 'Quickteller', description: "Airtime & Utilities.", icon: LightningBoltIcon },
            { view: 'integrations', labelKey: 'header_title_integrations', description: "External linkages.", icon: PuzzlePieceIcon },
        ]
    },
    {
        id: 'Wealth',
        titleKey: 'nav_wealth',
        items: [
            { view: 'invest', labelKey: 'header_title_invest', description: "Markets & Stocks.", icon: TrendingUpIcon },
            { view: 'crypto', labelKey: 'header_title_crypto', description: "Digital asset vault.", icon: ChartBarIcon },
            { view: 'advisor', labelKey: 'header_title_advisor', description: "AI Strategic advisor.", icon: SparklesIcon },
            { view: 'tasks', labelKey: 'Fin Tasks', description: "Financial tracking.", icon: ClipboardDocumentIcon },
            { view: 'loans', labelKey: 'header_title_loans', description: "Liquidity lines.", icon: CashIcon },
            { view: 'insurance', labelKey: 'header_title_insurance', description: "Asset protection.", icon: LifebuoyIcon },
        ]
    },
    {
        id: 'Lifestyle',
        titleKey: 'nav_lifestyle',
        items: [
            { view: 'digital-store', labelKey: 'Gift Cards', description: "Official digital cards.", icon: ShoppingBagIcon },
            { view: 'logistics', labelKey: 'Asset Logistics', description: "Industrial tracking.", icon: PackageIcon },
            { view: 'flights', labelKey: 'header_title_flights', description: "Elite aviation.", icon: AirplaneTicketIcon },
            { view: 'checkin', labelKey: 'header_title_checkin', description: "Travel protocols.", icon: MapPinIcon },
            { view: 'utilities', labelKey: 'header_title_utilities', description: "Infrastructure pay.", icon: WrenchScrewdriverIcon },
            { view: 'services', labelKey: 'header_title_services', description: "Subscription hub.", icon: ShoppingBagIcon },
            { view: 'globalAid', labelKey: 'header_title_globalAid', description: "Philanthropy.", icon: HeartIcon },
        ]
    },
    {
        id: 'Support',
        titleKey: 'nav_support',
        items: [
            { view: 'security', labelKey: 'header_title_security', description: "Encryption & 2FA.", icon: ShieldCheckIcon },
            { view: 'alerts', labelKey: 'header_title_alerts', description: "Event notifications.", icon: BellIcon },
            { view: 'mobile-app', labelKey: 'header_title_mobile_app', description: "iOS & Android portable hub.", icon: CubeTransparentIcon },
            { view: 'support', labelKey: 'header_title_support', description: "Priority concierge.", icon: QuestionMarkCircleIcon },
            { view: 'privacy', labelKey: 'header_title_privacy', description: "Data governance.", icon: LockClosedIcon },
            { view: 'platform', labelKey: 'header_title_platform', description: "User preferences.", icon: CogIcon },
        ]
    },
];

export const MegaMenu: React.FC<MegaMenuProps> = ({
    isOpen,
    onClose,
    userProfile,
    onOpenSendMoneyFlow,
    onOpenWireTransfer,
    onOpenLogoutConfirm,
    accounts = [],
    transactions = [],
    recipients = [],
    displayCurrency = 'USD',
    onSelectCurrency,
    isPrivacyMode = false,
    onTogglePrivacyMode,
    activeThemeMode = 'light',
    onSelectThemeMode,
    onOpenGlobalPrefs,
    onLockSession,
    onOpenEmergencyFreeze,
}) => {
    const navigate = useNavigate();
    const [hoveredCategory, setHoveredCategory] = useState<MenuCategory>('Banking');
    const [menuSearchQuery, setMenuSearchQuery] = useState('');
    const { t } = useLanguage();
    const systemOptions = useSystemOptions();
    const menuRef = useRef<HTMLDivElement>(null);

    const normalizedSearch = menuSearchQuery.trim().toLowerCase();
    const matchedAccounts = normalizedSearch.length > 1
        ? accounts.filter((a) =>
            a.nickname?.toLowerCase().includes(normalizedSearch) ||
            a.accountNumber?.toLowerCase().includes(normalizedSearch) ||
            a.type?.toLowerCase().includes(normalizedSearch)
        ).slice(0, 4)
        : [];
    const matchedRecipients = normalizedSearch.length > 1
        ? recipients.filter((r) =>
            r.fullName?.toLowerCase().includes(normalizedSearch) ||
            r.nickname?.toLowerCase().includes(normalizedSearch) ||
            r.bankName?.toLowerCase().includes(normalizedSearch)
        ).slice(0, 4)
        : [];
    const matchedTransactions = normalizedSearch.length > 1
        ? transactions.filter((tx) =>
            tx.description?.toLowerCase().includes(normalizedSearch) ||
            tx.recipient?.fullName?.toLowerCase().includes(normalizedSearch) ||
            String(tx.sendAmount || '').includes(normalizedSearch)
        ).slice(0, 4)
        : [];

    const isAdminUser = userProfile?.role === 'super_admin' || (userProfile?.role as string) === 'admin';
    const userDisabled = userProfile?.disabledFeatures || [];
    const globalDisabled = isAdminUser ? [] : (systemOptions?.globalDisabledFeatures || []);

    const isViewDisabled = (view: string) => {
        const featureKey = VIEW_FEATURE_MAP[view];
        if (!featureKey) return false;
        return (
            userDisabled.includes('ALL') ||
            userDisabled.includes(featureKey) ||
            globalDisabled.includes('ALL') ||
            globalDisabled.includes(featureKey)
        );
    };

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'auto';
        };
    }, [isOpen, onClose]);

    const handleModalItemClick = (view: View) => {
        if (isViewDisabled(view)) return;
        if (view === 'send') onOpenSendMoneyFlow('send');
        onClose();
    };

    const renderMenuItem = (item: any) => {
        const Icon = item.icon;
        const isModalTrigger = item.view === 'send';
        const itemDisabled = isViewDisabled(item.view);

        const content = ({ isActive }: { isActive?: boolean } = {}) => (
            <>
                <div className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-200 ${
                    itemDisabled
                        ? 'bg-rose-500/10 text-rose-500'
                        : isActive 
                        ? 'bg-slate-950 text-white dark:bg-white dark:text-zinc-950 shadow-sm' 
                        : 'bg-slate-100 dark:bg-[#181a24] text-slate-700 dark:text-slate-300 group-hover:bg-slate-950 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-zinc-950'
                }`}>
                    <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <p className={`font-semibold text-xs transition-colors truncate ${isActive ? 'text-[#012169] dark:text-[#93C5FD]' : 'text-[#111827] dark:text-slate-200 group-hover:text-[#012169] dark:group-hover:text-white'}`}>{t(item.labelKey)}</p>
                        {itemDisabled && (
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                                Off
                            </span>
                        )}
                    </div>
                    <p className="text-[10px] text-[#4B5563] dark:text-slate-400 font-normal mt-0.5 truncate">{item.description}</p>
                </div>
            </>
        );

        if (isModalTrigger) {
            return (
                <button
                    onClick={() => handleModalItemClick(item.view)}
                    disabled={itemDisabled}
                    className={`w-full group flex items-center gap-2.5 p-2 rounded-xl text-left transition-all duration-200 border border-transparent ${
                        itemDisabled
                            ? 'opacity-55 cursor-not-allowed'
                            : 'hover:bg-slate-100 dark:hover:bg-white/5 hover:border-slate-200 dark:hover:border-white/10 hover:translate-x-0.5 cursor-pointer'
                    }`}
                >
                    {content()}
                </button>
            );
        }

        const targetRoute = item.view === 'wire' ? 'wire-transfer' : item.view;

        return (
            <NavLink
                to={`/${targetRoute}`}
                onClick={onClose}
                className={({ isActive }: { isActive: boolean }) =>
                    `w-full group flex items-center gap-2.5 p-2 rounded-xl text-left transition-all duration-200 border ${
                        itemDisabled
                        ? 'opacity-55 border-transparent hover:bg-rose-500/5'
                        : isActive 
                        ? 'bg-slate-100 dark:bg-[#171a24] border-slate-300 dark:border-white/20 shadow-sm' 
                        : 'border-transparent hover:bg-slate-100 dark:hover:bg-white/5 hover:border-slate-200 dark:hover:border-white/10 hover:translate-x-0.5'
                    }`
                }
            >
                {({ isActive }: { isActive: boolean }) => content({ isActive })}
            </NavLink>
        );
    };

    return (
        <>
            {/* Backdrop Blur */}
            <div
                className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-[90] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Menu Container */}
            <div
                ref={menuRef}
                className={`fixed inset-y-0 left-0 w-full max-w-[95%] md:max-w-[1400px] bg-white dark:bg-[#0c0e14] z-[95] transform transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) shadow-[25px_0_60px_-15px_rgba(0,0,0,0.6)] flex overflow-hidden ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
                role="dialog"
                aria-modal="true"
            >
                <div className="flex-grow flex flex-col h-full w-full md:w-3/4 overflow-y-auto custom-scrollbar bg-white dark:bg-[#0c0e14] border-r border-slate-200 dark:border-white/10">
                    
                    {/* Sticky Header */}
                    <div className="flex-shrink-0 flex justify-between items-center px-5 sm:px-8 py-4 sm:py-5 border-b border-[#E5E7EB] dark:border-[#1F2937] sticky top-0 bg-[#FFFFFF]/95 dark:bg-[#0c0e14]/95 backdrop-blur-md z-20">
                        <div className="flex flex-row items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-[#F3F4F6] dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#334155] flex items-center justify-center shrink-0">
                                <FirstPacificLogo className="w-5 h-5 text-[#012169] dark:text-[#93C5FD]" />
                            </div>
                            <div className="leading-none">
                                <span className="block font-serif font-bold text-[#012169] dark:text-white tracking-[0.04em] text-sm sm:text-[15px] uppercase">
                                    First Pacific Bank
                                </span>
                                <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#94A3B8] mt-1">
                                    Banking Menu &amp; Controls
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 rounded-lg bg-[#F3F4F6] dark:bg-[#1E293B] text-[#374151] dark:text-[#CBD5E1] hover:bg-[#E5E7EB] dark:hover:bg-[#334155] border border-[#E5E7EB] dark:border-[#334155] transition-colors cursor-pointer"
                            aria-label="Close Navigation Menu"
                        >
                            <XIcon className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Search & Quick Banking Controls */}
                    <div className="px-5 sm:px-8 py-5 border-b border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0F172A]/60 space-y-4">
                        {/* Live Search Bar */}
                        <div className="relative">
                            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#94A3B8] h-4 w-4" />
                            <input
                                type="text"
                                placeholder="Search accounts, recipients, or transactions..."
                                value={menuSearchQuery}
                                onChange={(e) => setMenuSearchQuery(e.target.value)}
                                className="w-full rounded-full bg-[#FFFFFF] dark:bg-[#0c0e14] border border-[#D1D5DB] dark:border-[#334155] py-2.5 pl-10 pr-9 text-xs font-medium text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] dark:placeholder:text-[#94A3B8] focus:ring-2 focus:ring-[#012169]/20 dark:focus:ring-[#60A5FA]/30 focus:border-[#012169] dark:focus:border-[#3B82F6] outline-none transition-colors"
                            />
                            {menuSearchQuery.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setMenuSearchQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white rounded-full cursor-pointer"
                                    aria-label="Clear menu search"
                                >
                                    <XIcon className="w-3.5 h-3.5" />
                                </button>
                            )}

                            {/* Live Search Results */}
                            {normalizedSearch.length > 1 && (
                                <div className="mt-2 rounded-xl bg-[#FFFFFF] dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#334155] shadow-lg overflow-hidden divide-y divide-[#F3F4F6] dark:divide-[#1F2937]">
                                    {matchedAccounts.length === 0 && matchedRecipients.length === 0 && matchedTransactions.length === 0 ? (
                                        <p className="px-4 py-4 text-xs text-center text-[#6B7280] dark:text-[#94A3B8]">
                                            No matching accounts, recipients, or transactions found.
                                        </p>
                                    ) : (
                                        <div className="max-h-60 overflow-y-auto custom-scrollbar divide-y divide-[#F3F4F6] dark:divide-[#1F2937]">
                                            {matchedAccounts.length > 0 && (
                                                <div className="py-1.5">
                                                    <p className="px-4 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#012169] dark:text-[#93C5FD]">Accounts</p>
                                                    {matchedAccounts.map((acc) => (
                                                        <NavLink
                                                            key={acc.id}
                                                            to="/accounts"
                                                            onClick={() => { setMenuSearchQuery(''); onClose(); }}
                                                            className="flex items-center gap-3 px-4 py-2 hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] text-xs font-medium text-[#111827] dark:text-[#F9FAFB] transition-colors"
                                                        >
                                                            <BankIcon className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                                                            <span className="truncate">{acc.nickname || acc.type}</span>
                                                            <span className="ml-auto text-[10px] font-mono text-[#6B7280] dark:text-[#94A3B8]">•••• {acc.accountNumber?.slice(-4)}</span>
                                                        </NavLink>
                                                    ))}
                                                </div>
                                            )}
                                            {matchedRecipients.length > 0 && (
                                                <div className="py-1.5">
                                                    <p className="px-4 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#012169] dark:text-[#93C5FD]">Recipients</p>
                                                    {matchedRecipients.map((rec) => (
                                                        <NavLink
                                                            key={rec.id}
                                                            to="/recipients"
                                                            onClick={() => { setMenuSearchQuery(''); onClose(); }}
                                                            className="flex items-center gap-3 px-4 py-2 hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] text-xs font-medium text-[#111827] dark:text-[#F9FAFB] transition-colors"
                                                        >
                                                            <UserGroupIcon className="w-4 h-4 text-[#012169] dark:text-[#93C5FD] shrink-0" />
                                                            <span className="truncate">{rec.fullName}</span>
                                                            <span className="ml-auto text-[10px] text-[#6B7280] dark:text-[#94A3B8] truncate">{rec.bankName}</span>
                                                        </NavLink>
                                                    ))}
                                                </div>
                                            )}
                                            {matchedTransactions.length > 0 && (
                                                <div className="py-1.5">
                                                    <p className="px-4 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#012169] dark:text-[#93C5FD]">Transactions</p>
                                                    {matchedTransactions.map((tx) => (
                                                        <NavLink
                                                            key={tx.id}
                                                            to="/history"
                                                            onClick={() => { setMenuSearchQuery(''); onClose(); }}
                                                            className="flex items-center gap-3 px-4 py-2 hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] text-xs font-medium text-[#111827] dark:text-[#F9FAFB] transition-colors"
                                                        >
                                                            <ActivityIcon className="w-4 h-4 text-[#92400E] dark:text-[#FCD34D] shrink-0" />
                                                            <span className="truncate">{tx.description}</span>
                                                            <span className="ml-auto text-[10px] font-mono text-[#6B7280] dark:text-[#94A3B8]">{tx.sendAmount}</span>
                                                        </NavLink>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Organized Controls & Preferences */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                            {/* Quick Actions & Security */}
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    data-testid="header-quick-qr-pay-btn"
                                    onClick={() => {
                                        onClose();
                                        onOpenSendMoneyFlow('send', true);
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#012169] dark:bg-[#2563EB] text-white hover:bg-[#00184d] dark:hover:bg-[#1D4ED8] rounded-full text-xs font-semibold tracking-wide transition-colors cursor-pointer"
                                >
                                    <QrCode className="w-3.5 h-3.5 shrink-0" />
                                    <span>Quick QR Pay</span>
                                </button>

                                {onTogglePrivacyMode && (
                                    <button
                                        type="button"
                                        onClick={onTogglePrivacyMode}
                                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                                            isPrivacyMode
                                                ? 'bg-[#FFFBEB] dark:bg-[#451A03]/60 text-[#92400E] dark:text-[#FCD34D] border-[#FDE68A] dark:border-[#B45309]'
                                                : 'bg-[#FFFFFF] dark:bg-[#1E293B] text-[#374151] dark:text-[#E5E7EB] border-[#D1D5DB] dark:border-[#334155] hover:bg-[#F3F4F6] dark:hover:bg-[#334155]'
                                        }`}
                                    >
                                        {isPrivacyMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                        <span>{isPrivacyMode ? 'Show Balances' : 'Hide Balances'}</span>
                                    </button>
                                )}

                                {onOpenGlobalPrefs && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onClose();
                                            onOpenGlobalPrefs();
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-[#FFFFFF] dark:bg-[#1E293B] text-[#374151] dark:text-[#E5E7EB] border border-[#D1D5DB] dark:border-[#334155] hover:bg-[#F3F4F6] dark:hover:bg-[#334155] transition-colors cursor-pointer"
                                    >
                                        <Cog8ToothIcon className="w-3.5 h-3.5" />
                                        <span>Preferences</span>
                                    </button>
                                )}

                                {onLockSession && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onClose();
                                            onLockSession();
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-[#FFFFFF] dark:bg-[#1E293B] text-[#374151] dark:text-[#E5E7EB] border border-[#D1D5DB] dark:border-[#334155] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] hover:border-[#FECACA] dark:hover:border-[#B91C1C]/50 transition-colors cursor-pointer"
                                    >
                                        <Lock className="w-3.5 h-3.5" />
                                        <span>Lock Session</span>
                                    </button>
                                )}

                                {onOpenEmergencyFreeze && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onClose();
                                            onOpenEmergencyFreeze();
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 text-[#B91C1C] dark:text-[#FCA5A5] border border-[#FECACA] dark:border-[#B91C1C]/50 hover:bg-[#FEE2E2] dark:hover:bg-[#991B1B]/50 transition-colors cursor-pointer"
                                    >
                                        <AlertTriangle className="w-3.5 h-3.5" />
                                        <span>Freeze</span>
                                    </button>
                                )}
                            </div>

                            {/* Locale & Appearance Controls */}
                            <div className="flex flex-wrap items-center lg:justify-end gap-2">
                                <div className="inline-flex items-center rounded-full border border-[#D1D5DB] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#1E293B] px-1 py-0.5">
                                    <LanguageSelector className="text-[#111827] dark:text-white" />
                                    {onSelectCurrency && (
                                        <>
                                            <span className="h-4 w-px bg-[#E5E7EB] dark:bg-[#334155] mx-0.5" />
                                            <CurrencySelector
                                                selectedCurrency={displayCurrency}
                                                onSelect={onSelectCurrency}
                                                label="Change Currency"
                                                className="text-[#111827] dark:text-white"
                                            />
                                        </>
                                    )}
                                </div>

                                {onSelectThemeMode && (
                                    <div className="inline-flex items-center rounded-full border border-[#D1D5DB] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#1E293B] p-0.5">
                                        {(['light', 'dark', 'system'] as const).map((mode) => (
                                            <button
                                                key={mode}
                                                type="button"
                                                onClick={() => onSelectThemeMode(mode)}
                                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                                                    activeThemeMode === mode
                                                        ? 'bg-[#012169] dark:bg-[#2563EB] text-white'
                                                        : 'text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-white'
                                                }`}
                                            >
                                                {mode === 'light' && <SunIcon className="w-3 h-3" />}
                                                {mode === 'dark' && <MoonIcon className="w-3 h-3" />}
                                                <span>{mode}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Multi-column Grid */}
                    <div className="p-5 sm:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
                        {menuConfig.map((category, catIndex) => (
                            <div 
                                key={category.id} 
                                className="space-y-3 group/category animate-fade-in-up"
                                style={{ animationDelay: `${catIndex * 50}ms` }}
                                onMouseEnter={() => setHoveredCategory(category.id)}
                            >
                                <div className="flex items-center gap-2 pb-2 border-b border-[#E5E7EB] dark:border-[#1F2937]">
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#012169] dark:bg-[#60A5FA]"></div>
                                    <h3 className="text-[11px] font-bold text-[#012169] dark:text-[#93C5FD] uppercase tracking-[0.14em]">
                                        {t(category.titleKey)}
                                    </h3>
                                </div>
                                <ul className="space-y-1">
                                    {category.items.map((item) => {
                                        if (item.view === 'admin' && userProfile.role !== 'admin') {
                                            return null;
                                        }
                                        return (
                                            <li key={item.view} className="nav-item-hover">
                                                {renderMenuItem(item)}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))}
                    </div>

                    {/* Footer User Area */}
                    <div className="mt-auto p-5 sm:p-8 border-t border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0e1017] sticky bottom-0">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                                <div className="relative group shrink-0">
                                    <img src={userProfile.profilePictureUrl} alt="Profile" className="w-11 h-11 rounded-full border border-[#D1D5DB] dark:border-white/20 object-cover shadow-sm" />
                                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-[#F9FAFB] dark:border-[#0e1017] rounded-full"></div>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-bold text-[#111827] dark:text-white tracking-tight leading-none mb-1 truncate">{userProfile.name}</p>
                                    <p className="text-xs text-[#4B5563] dark:text-slate-400 font-mono truncate">{userProfile.email}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => { onClose(); onOpenLogoutConfirm(); }}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 hover:bg-[#FEE2E2] dark:hover:bg-[#991B1B]/60 text-[#B91C1C] dark:text-[#FCA5A5] transition-colors text-xs font-semibold tracking-wide border border-[#FECACA] dark:border-[#B91C1C]/50 cursor-pointer shrink-0"
                            >
                                <LogoutIcon className="w-4 h-4" />
                                <span>Sign Out</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Right Side Visual Panel */}
                <div data-keep-dark="true" className="hidden lg:block w-1/4 relative overflow-hidden bg-slate-900">
                    {/* Background Images */}
                    {Object.entries(CATEGORY_INFO).map(([key, info]) => (
                        <div 
                            key={key}
                            className={`absolute inset-0 transition-all duration-700 ease-in-out ${hoveredCategory === key ? 'opacity-100 scale-100' : 'opacity-0 scale-105'}`}
                        >
                            <div 
                                className="w-full h-full bg-cover bg-center" 
                                style={{ backgroundImage: `url("${info.image}")` }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/30"></div>
                        </div>
                    ))}

                    {/* Content Layer */}
                    <div className="absolute inset-0 flex flex-col justify-end p-8 z-10">
                        <div className="mb-auto">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white text-[10px] font-semibold uppercase tracking-[0.16em] shadow-lg">
                                <SparklesIcon className="w-3.5 h-3.5 text-white" />
                                <span>First Pacific Private</span>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h2 key={hoveredCategory + 'title'} className="font-serif text-2xl font-bold text-white leading-tight tracking-tight drop-shadow-md">
                                {CATEGORY_INFO[hoveredCategory].title}
                            </h2>
                            <p key={hoveredCategory + 'desc'} className="text-slate-200 text-xs leading-relaxed max-w-xs drop-shadow font-normal">
                                {CATEGORY_INFO[hoveredCategory].description}
                            </p>
                            
                            <div className="flex items-center gap-3 pt-2">
                                <span className="text-[10px] font-semibold text-white uppercase tracking-[0.18em]">{hoveredCategory}</span>
                                <div className="h-px w-10 bg-white/70"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.1);
                }
                
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fadeInUp 0.4s ease-out forwards;
                }
            `}</style>
        </>
    );
};
