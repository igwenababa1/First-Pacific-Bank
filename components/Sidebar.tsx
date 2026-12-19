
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

    const navItems = [
        { to: '/dashboard', icon: HomeIcon, label: 'header_title_dashboard' },
        { to: '/accounts', icon: WalletIcon, label: 'header_title_accounts' },
        { to: '/wallet', icon: DevicePhoneMobileIcon, label: 'Virtual Wallet' },
        { to: '/media-library', icon: FilmIcon, label: 'Video Media Library' },
        { to: '/gemini-intelligence', icon: SparklesIcon, label: 'Gemini AI Intelligence' },
        { to: '/quick-qr-pay', icon: QrCodeIcon, label: 'Quick QR Pay' },
        { to: '/casino', icon: TrophyIcon, label: 'Wealth Stakes & Casino' },
        { to: '/joint-accounts', icon: UserGroupIcon, label: 'Joint Accounts' },
        { to: '/compliance-center', icon: ShieldCheckIcon, label: 'Compliance Center' },
        { to: '/deposits', icon: DepositIcon, label: 'Deposits' },
        { to: '/withdrawals', icon: WithdrawIcon, label: 'Withdrawals' },
        { to: '/verification', icon: ShieldCheckIcon, label: 'Verification' },
        { to: '/cards', icon: CreditCardIcon, label: 'header_title_cards' },
        { to: '/history', icon: ActivityIcon, label: 'header_title_history' },
        { to: '/statements', icon: ClipboardDocumentIcon, label: 'Official Statements' },
        { to: '/recipients', icon: UserGroupIcon, label: 'header_title_recipients' },
        { to: '/email-alerts', icon: EnvelopeIcon, label: 'Email Alerts' },
        { to: '/messages', icon: EnvelopeIcon, label: 'Secure Messages' },
        { to: '/certificates', icon: CertificateIcon, label: 'Certificates Center' },
        { to: '/invest', icon: TrendingUpIcon, label: 'header_title_invest' },
        { to: '/crypto', icon: ChartBarIcon, label: 'header_title_crypto' },
        { to: '/tasks', icon: ClipboardDocumentIcon, label: 'header_title_tasks' },
        { to: '/services', icon: ShoppingBagIcon, label: 'header_title_services' },
        { to: '/security', icon: ShieldCheckIcon, label: 'header_title_security' },
        { to: '/support', icon: QuestionMarkCircleIcon, label: 'header_title_support' },
    ];

    return (
        <aside className="w-64 h-screen bg-white dark:bg-[#0c0e14] border-r border-slate-200 dark:border-white/10 flex flex-col pt-24 pb-8 overflow-y-auto custom-scrollbar z-30">
            <div className="px-6 mb-8">
                <button 
                    onClick={() => !transfersDisabled && onOpenSendMoneyFlow('send')}
                    disabled={transfersDisabled}
                    title={transfersDisabled ? 'Transfers are currently disabled or restricted' : 'Quick Transfer'}
                    className={`w-full py-3.5 font-extrabold uppercase tracking-widest text-xs rounded-2xl shadow-md border transition-all flex items-center justify-center gap-2.5 group ${
                        transfersDisabled
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-white/10 cursor-not-allowed opacity-70'
                            : 'bg-slate-950 hover:bg-slate-900 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 border-slate-800 dark:border-white/20 transform hover:scale-[1.02] active:scale-[0.98] active:translate-y-0.5 cursor-pointer'
                    }`}
                >
                    <SendIcon className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
                    <span>{transfersDisabled ? 'Transfers Locked' : 'Quick Transfer'}</span>
                </button>
            </div>

            <nav className="flex-1 px-4 space-y-1.5">
                {navItems.map((item) => {
                    const featureDisabled = isFeatureOff(ROUTE_FEATURE_MAP[item.to]);
                    return (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) => `flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${
                            featureDisabled
                            ? 'opacity-50 text-slate-400 dark:text-slate-500 hover:bg-rose-500/5 border border-transparent'
                            : isActive 
                            ? 'bg-slate-100 dark:bg-[#171a24] text-slate-950 dark:text-white font-bold shadow-sm border border-slate-200 dark:border-white/15' 
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-950 dark:hover:text-white border border-transparent font-medium'
                        }`}
                    >
                        <item.icon className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white group-[.active]:text-slate-950 dark:group-[.active]:text-white transition-colors" />
                        <span className="text-xs uppercase tracking-wider truncate">{t(item.label) || item.label}</span>
                        
                        {featureDisabled ? (
                            <span className="ml-auto text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500 border border-rose-500/20">
                                Off
                            </span>
                        ) : (
                            <div className="ml-auto w-1.5 h-1.5 rounded-full bg-slate-950 dark:bg-white opacity-0 group-[.active]:opacity-100 transition-opacity shadow-[0_0_6px_rgba(255,255,255,0.8)]"></div>
                        )}
                    </NavLink>
                    );
                })}
            </nav>

            <div className="px-6 mt-8 pt-6 border-t border-slate-200 dark:border-white/10">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-white/10 shadow-md relative overflow-hidden">
                    <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-2.5">
                            <div className="p-1.5 bg-emerald-500/15 rounded-lg border border-emerald-500/30">
                                <GlobeAmericasIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest">Network Status</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,233,129,0.6)]"></div>
                            <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">All Nodes Operational</p>
                        </div>
                    </div>
                </div>
            </div>
        </aside>
    );
};
