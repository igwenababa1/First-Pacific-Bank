
import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    DevicePhoneMobileIcon, 
    HomeIcon, 
    WalletIcon, 
    CreditCardIcon, 
    ActivityIcon, 
    UserGroupIcon, 
    TrendingUpIcon, 
    ChartBarIcon, 
    ShoppingBagIcon, 
    ShieldCheckIcon, 
    SendIcon,
    GlobeAmericasIcon,
    LifebuoyIcon,
    QuestionMarkCircleIcon,
    ClipboardDocumentIcon,
    DepositIcon,
    WithdrawIcon,
    EnvelopeIcon,
    BellIcon,
    QrCodeIcon,
    CertificateIcon,
    TrophyIcon,
    SparklesIcon,
    FilmIcon
} from './Icons';
import { useLanguage } from '../contexts/LanguageContext';
import { useSystemOptions } from '../hooks/useSystemOptions';

interface SidebarProps {
    onOpenSendMoneyFlow: (initialTab?: 'send' | 'split' | 'deposit') => void;
    disabledFeatures?: string[];
    globalDisabledFeatures?: string[];
    isRestrictedUser?: boolean;
}

const ROUTE_FEATURE_MAP: Record<string, string> = {
    '/accounts': 'accounts',
    '/wallet': 'virtual_wallet',
    '/quick-qr-pay': 'qr_pay',
    '/casino': 'casino',
    '/joint-accounts': 'joint_accounts',
    '/deposits': 'deposits',
    '/withdrawals': 'withdrawals',
    '/cards': 'cards',
    '/statements': 'statements',
    '/certificates': 'certificates',
    '/invest': 'invest',
    '/crypto': 'crypto',
    '/support': 'support_chat',
};

export const Sidebar: React.FC<SidebarProps> = ({
    onOpenSendMoneyFlow,
    disabledFeatures = [],
    globalDisabledFeatures,
    isRestrictedUser = false,
}) => {
    const { t } = useLanguage();
    const systemOptions = useSystemOptions();
    const effectiveGlobal = globalDisabledFeatures ?? systemOptions?.globalDisabledFeatures ?? [];

    const isFeatureOff = (featureKey?: string) => {
        if (!featureKey) return false;
        return (
            disabledFeatures.includes('ALL') ||
            disabledFeatures.includes(featureKey) ||
            effectiveGlobal.includes('ALL') ||
            effectiveGlobal.includes(featureKey)
        );
    };

    const transfersDisabled = isRestrictedUser || isFeatureOff('transfers');

    const navGroups = [
        {
            title: 'Core Banking',
            items: [
                { to: '/dashboard', icon: HomeIcon, label: 'header_title_dashboard' },
                { to: '/accounts', icon: WalletIcon, label: 'header_title_accounts' },
                { to: '/joint-accounts', icon: UserGroupIcon, label: 'Joint Accounts' },
                { to: '/deposits', icon: DepositIcon, label: 'Deposits' },
                { to: '/withdrawals', icon: WithdrawIcon, label: 'Withdrawals' },
                { to: '/history', icon: ActivityIcon, label: 'header_title_history' },
                { to: '/statements', icon: ClipboardDocumentIcon, label: 'Official Statements' },
            ],
        },
        {
            title: 'Payments & Cards',
            items: [
                { to: '/wallet', icon: DevicePhoneMobileIcon, label: 'Virtual Wallet' },
                { to: '/quick-qr-pay', icon: QrCodeIcon, label: 'Quick QR Pay' },
                { to: '/cards', icon: CreditCardIcon, label: 'header_title_cards' },
                { to: '/recipients', icon: UserGroupIcon, label: 'header_title_recipients' },
                { to: '/services', icon: ShoppingBagIcon, label: 'header_title_services' },
            ],
        },
        {
            title: 'Wealth & Digital',
            items: [
                { to: '/invest', icon: TrendingUpIcon, label: 'header_title_invest' },
                { to: '/crypto', icon: ChartBarIcon, label: 'header_title_crypto' },
                { to: '/casino', icon: TrophyIcon, label: 'Wealth Stakes & Casino' },
                { to: '/gemini-intelligence', icon: SparklesIcon, label: 'Gemini AI Intelligence' },
                { to: '/media-library', icon: FilmIcon, label: 'Video Media Library' },
                { to: '/tasks', icon: ClipboardDocumentIcon, label: 'header_title_tasks' },
            ],
        },
        {
            title: 'Security & Support',
            items: [
                { to: '/verification', icon: ShieldCheckIcon, label: 'Verification' },
                { to: '/compliance-center', icon: ShieldCheckIcon, label: 'Compliance Center' },
                { to: '/certificates', icon: CertificateIcon, label: 'Certificates Center' },
                { to: '/email-alerts', icon: EnvelopeIcon, label: 'Email Alerts' },
                { to: '/messages', icon: EnvelopeIcon, label: 'Secure Messages' },
                { to: '/security', icon: ShieldCheckIcon, label: 'header_title_security' },
                { to: '/support', icon: QuestionMarkCircleIcon, label: 'header_title_support' },
            ],
        },
    ];

    return (
        <aside className="w-64 h-screen bg-[#FFFFFF] dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-[#1F2937] flex flex-col pt-24 pb-6 overflow-y-auto custom-scrollbar z-30">
            <div className="px-4 mb-5">
                <button
                    onClick={() => !transfersDisabled && onOpenSendMoneyFlow('send')}
                    disabled={transfersDisabled}
                    title={transfersDisabled ? 'Transfers are currently disabled or restricted' : 'Quick Transfer'}
                    className={`w-full py-2.5 px-4 font-semibold uppercase tracking-[0.10em] text-[11px] rounded-full border transition-colors flex items-center justify-center gap-2 group ${
                        transfersDisabled
                            ? 'bg-[#F3F4F6] dark:bg-[#1E293B] text-[#6B7280] dark:text-[#94A3B8] border-[#D1D5DB] dark:border-[#334155] cursor-not-allowed opacity-75'
                            : 'bg-[#012169] hover:bg-[#00184d] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-[#FFFFFF] border-[#012169] dark:border-[#2563EB] cursor-pointer'
                    }`}
                >
                    <SendIcon className="w-3.5 h-3.5 group-hover:-translate-y-0.5 transition-transform" />
                    <span>{transfersDisabled ? 'Transfers Locked' : 'Quick Transfer'}</span>
                </button>
            </div>

            <nav className="flex-1 px-3 space-y-5">
                {navGroups.map((group) => (
                    <div key={group.title} className="space-y-0.5">
                        <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#94A3B8]">
                            {group.title}
                        </p>
                        {group.items.map((item) => {
                            const featureDisabled = isFeatureOff(ROUTE_FEATURE_MAP[item.to]);
                            return (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors duration-150 group border ${
                                            featureDisabled
                                                ? 'opacity-50 text-[#9CA3AF] dark:text-[#64748B] hover:bg-[#FEF2F2] dark:hover:bg-rose-500/10 border-transparent'
                                                : isActive
                                                ? 'bg-[#EFF6FF] dark:bg-[#1E293B] text-[#012169] dark:text-[#93C5FD] font-semibold border-[#BFDBFE] dark:border-[#334155] border-l-[3px] border-l-[#012169] dark:border-l-[#3B82F6]'
                                                : 'text-[#374151] dark:text-[#E5E7EB] hover:bg-[#F9FAFB] dark:hover:bg-[#162033] hover:text-[#012169] dark:hover:text-white border-transparent font-medium'
                                        }`
                                    }
                                >
                                    <item.icon className="w-4 h-4 shrink-0 text-[#6B7280] dark:text-[#94A3B8] group-hover:text-[#012169] dark:group-hover:text-[#93C5FD] group-[.active]:text-[#012169] dark:group-[.active]:text-[#93C5FD] transition-colors" />
                                    <span className="text-[11px] tracking-[0.02em] truncate">
                                        {t(item.label) || item.label}
                                    </span>

                                    {featureDisabled ? (
                                        <span className="ml-auto text-[9px] font-mono font-semibold uppercase tracking-[0.08em] px-1.5 py-0.5 rounded-full bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 text-[#B91C1C] dark:text-[#FCA5A5] border border-[#FECACA] dark:border-[#B91C1C]/40">
                                            Off
                                        </span>
                                    ) : (
                                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#012169] dark:bg-[#93C5FD] opacity-0 group-[.active]:opacity-100 transition-opacity" />
                                    )}
                                </NavLink>
                            );
                        })}
                    </div>
                ))}
            </nav>

            <div className="px-4 mt-6 pt-5 border-t border-[#E5E7EB] dark:border-[#1F2937]">
                <div className="p-3.5 rounded-xl bg-[#F9FAFB] dark:bg-[#0F172A] border border-[#E5E7EB] dark:border-[#1F2937]">
                    <div className="flex items-center gap-2.5 mb-2">
                        <div className="w-7 h-7 rounded-full bg-[#F0FDF4] dark:bg-[#052E16]/60 border border-[#BBF7D0] dark:border-[#15803D]/50 flex items-center justify-center shrink-0">
                            <GlobeAmericasIcon className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                        </div>
                        <span className="text-[10px] font-bold text-[#111827] dark:text-[#F9FAFB] uppercase tracking-[0.12em]">
                            Network Status
                        </span>
                    </div>
                    <div className="flex items-center gap-2 pl-0.5">
                        <span className="w-2 h-2 rounded-full bg-[#15803D] dark:bg-[#4ADE80] animate-pulse shrink-0" />
                        <p className="text-[10px] font-semibold text-[#15803D] dark:text-[#4ADE80] uppercase tracking-[0.10em]">
                            All Nodes Operational
                        </p>
                    </div>
                </div>
            </div>
        </aside>
    );
};
