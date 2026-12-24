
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
import { View, UserProfile } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useSystemOptions } from '../hooks/useSystemOptions';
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
  onOpenSendMoneyFlow: (initialTab?: 'send' | 'split' | 'deposit') => void;
  onOpenWireTransfer: (data?: any) => void;
  onOpenLogoutConfirm: () => void;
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

export const MegaMenu: React.FC<MegaMenuProps> = ({ isOpen, onClose, userProfile, onOpenSendMoneyFlow, onOpenWireTransfer, onOpenLogoutConfirm }) => {
    const navigate = useNavigate();
    const [hoveredCategory, setHoveredCategory] = useState<MenuCategory>('Banking');
    const { t } = useLanguage();
    const systemOptions = useSystemOptions();
    const menuRef = useRef<HTMLDivElement>(null);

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
                        <p className={`font-bold text-xs transition-colors truncate ${isActive ? 'text-slate-950 dark:text-white font-extrabold' : 'text-slate-800 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white'}`}>{t(item.labelKey)}</p>
                        {itemDisabled && (
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 border border-rose-500/20">
                                Off
                            </span>
                        )}
                    </div>
                    <p className="text-[9px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold mt-0.5">{item.description}</p>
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
                    <div className="flex-shrink-0 flex justify-between items-center px-8 py-6 border-b border-slate-200 dark:border-white/10 sticky top-0 bg-white/95 dark:bg-[#0c0e14]/95 backdrop-blur-md z-20">
                        <div className="flex flex-row items-center gap-3">
                            <div className="p-2 bg-slate-950 dark:bg-white text-white dark:text-zinc-950 rounded-xl shadow-sm">
                                <FirstPacificLogo className="w-5 h-5" />
                            </div>
                            <span className="font-sans font-extrabold text-slate-950 dark:text-white tracking-[0.15em] text-sm uppercase">
                                First Pacific
                            </span>
                        </div>
                        <button 
                            onClick={onClose} 
                            className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#181a24] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 transition-all duration-200 transform active:scale-95 cursor-pointer"
                            aria-label="Close Navigation"
                        >
                            <XIcon className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Multi-column Grid */}
                    <div className="p-6 md:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
                        {menuConfig.map((category, catIndex) => (
                            <div 
                                key={category.id} 
                                className="space-y-3 group/category animate-fade-in-up"
                                style={{ animationDelay: `${catIndex * 60}ms` }}
                                onMouseEnter={() => setHoveredCategory(category.id)}
                            >
                                <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-white/10">
                                    <div className="w-1.5 h-1.5 rounded-full bg-slate-950 dark:bg-white"></div>
                                    <h3 className="text-xs font-black text-slate-950 dark:text-white uppercase tracking-[0.25em]">
                                        {t(category.titleKey)}
                                    </h3>
                                </div>
                                <ul className="space-y-1">
                                    {category.items.map((item) => {
                                        // Hide Admin Console if user is not an admin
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
                    <div className="mt-auto p-6 md:p-8 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0e1017] sticky bottom-0">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                            <div className="flex items-center gap-4">
                                <div className="relative group">
                                    <img src={userProfile.profilePictureUrl} alt="Profile" className="w-12 h-12 rounded-2xl border border-slate-300 dark:border-white/20 object-cover shadow-md" />
                                    <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-[#0e1017] rounded-full"></div>
                                </div>
                                <div>
                                    <p className="text-base font-extrabold text-slate-950 dark:text-white tracking-tight leading-none mb-1">{userProfile.name}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tracking-wider uppercase">{userProfile.email}</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => { onClose(); onOpenLogoutConfirm(); }}
                                className="flex items-center gap-2.5 px-6 py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 hover:text-white transition-all text-xs font-bold uppercase tracking-wider border border-rose-500/20 shadow-sm cursor-pointer"
                            >
                                <LogoutIcon className="w-4 h-4" />
                                <span>Terminate Session</span>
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
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md border border-white/20 text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-lg">
                                <SparklesIcon className="w-3.5 h-3.5 text-white" />
                                <span>Node Intelligence</span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h2 key={hoveredCategory + 'title'} className="text-2xl font-black text-white leading-tight tracking-tight drop-shadow-md">
                                {CATEGORY_INFO[hoveredCategory].title}
                            </h2>
                            <p key={hoveredCategory + 'desc'} className="text-slate-300 text-xs leading-relaxed max-w-xs drop-shadow font-normal">
                                {CATEGORY_INFO[hoveredCategory].description}
                            </p>
                            
                            <div className="flex items-center gap-3 pt-2 group cursor-pointer">
                                <span className="text-[10px] font-bold text-white uppercase tracking-[0.25em]">Explore Module</span>
                                <div className="h-0.5 w-8 bg-white transition-all duration-300 group-hover:w-16"></div>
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
