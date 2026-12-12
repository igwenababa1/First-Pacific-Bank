import React, { useState, useMemo } from 'react';
import { ChevronRightIcon, SparklesIcon, ShieldCheckIcon, GlobeAmericasIcon, ExclamationTriangleIcon, BriefcaseIcon } from './Icons';
import { X as XMarkIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { VerificationLevel, Task } from '../types';
import { EMAIL_HEADER_BANNERS, OFFICIAL_BANKING_MEDIA } from './bankingImageAssets';

interface DashboardBannersProps {
    verificationLevel?: VerificationLevel | string | number;
    tasks?: Task[];
    userName?: string;
    totalNetWorth?: number;
    customBanner?: string;
}

export const DEFAULT_BANNERS = [
    {
        id: 'sovereign-treasury-reserves',
        title: 'First Pacific Bank, N.A. · Rockefeller Center',
        subTitle: '45 Rockefeller Plaza, New York, NY 10111',
        badge: 'FDIC & Treasury Backed',
        description: 'Flagship institutional depository headquarters at 45 Rockefeller Plaza. Private wealth services and same-day FedWire settlement — Tel: +1 (800) LAWRENCE.',
        cta: 'Fund Vault',
        link: '/deposits',
        tooltipText: 'Insured sovereign custody with same-day FedWire settlement.',
        icon: ShieldCheckIcon,
        hexColor: '#10b981',
        bgImage: EMAIL_HEADER_BANNERS.skyline
    },
    {
        id: 'mobile-settlement-desk',
        title: 'Private Advisory & Clearing Desk',
        subTitle: 'Tel: +1 (800) LAWRENCE · New York',
        badge: '24/7 Wire & Mobile',
        description: 'Execute cross-border wire disbursements, treasury transfers, and direct settlements seamlessly through First Pacific Bank private client advisory.',
        cta: 'Open Transfers',
        link: '/deposits',
        tooltipText: 'Hardware-backed biometric passkey verification required.',
        icon: SparklesIcon,
        hexColor: '#D4AF37',
        bgImage: EMAIL_HEADER_BANNERS.concierge
    },
    {
        id: 'abundant-vault-capital',
        title: 'First Pacific Treasury Custody Vault',
        subTitle: '45 Rockefeller Plaza Reserve',
        badge: 'Zero-Slippage Liquidity',
        description: 'Multi-tier institutional reserves dedicated to corporate treasury syndicates, sovereign escrow disbursements, and real-time wire clearing.',
        cta: 'View Accounts',
        link: '/summary',
        tooltipText: 'Real-time reserve auditing certified under OCC standards.',
        icon: GlobeAmericasIcon,
        hexColor: '#38bdf8',
        bgImage: EMAIL_HEADER_BANNERS.vault
    },
    {
        id: 'promo-1',
        title: 'First Pacific Private Vaults',
        subTitle: '45 Rockefeller Plaza · New York',
        badge: 'Sovereign Holding',
        description: 'High-security multi-currency institutional custody compartments backed by First Pacific Bank, N.A. — Member FDIC.',
        cta: 'Browse Reserves',
        link: '/summary',
        tooltipText: 'Subject to KYC and Sovereign Approval.',
        icon: SparklesIcon,
        hexColor: '#D4AF37',
        bgImage: EMAIL_HEADER_BANNERS.marble
    },
    {
        id: 'promo-2',
        title: 'Solid Gold Custody',
        subTitle: 'Institutional Liquidity Dossier',
        badge: 'Escrow Trust',
        description: 'Direct physical gold allocation. Sourced from London Bullion Market Association (LBMA) accredited refineries fully insured.',
        cta: 'Open Vault',
        link: '/settings',
        tooltipText: 'Minimum deposit 10oz. Fully insured custodian.',
        icon: ShieldCheckIcon,
        hexColor: '#fbbf24',
        bgImage: 'https://images.unsplash.com/photo-1610375461246-83df859d8222?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-3',
        title: 'Wealth Management',
        subTitle: 'Global Advisory Dossier',
        badge: 'Private Banking',
        description: 'Connect with a personal wealth advisor to structure your portfolio, manage estate planning, and optimize tax strategies.',
        cta: 'Schedule Call',
        link: '/advisor',
        tooltipText: 'Available for accounts >$250k. 30min intro session included.',
        icon: GlobeAmericasIcon,
        hexColor: '#6366f1',
        bgImage: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-4',
        title: 'Carbon Black Card',
        subTitle: 'Titanium Bespoke Syndicate',
        badge: 'Black Tier Card',
        description: 'Engineered from heavy-grade carbon titanium. Provides complete custom limits, absolute purchase confidentiality, and full-status VIP 24/7 personal concierge.',
        cta: 'Apply Black',
        link: '/cards',
        tooltipText: 'Exclusive sovereign invite-only tier. Bespoke terms apply.',
        icon: SparklesIcon,
        hexColor: '#a855f7',
        bgImage: 'https://images.unsplash.com/photo-1563013544-824ae1d704d3?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-5',
        title: 'Sovereign Escrow & Trust',
        subTitle: 'Swiss-Grade Asset Protection',
        badge: 'Family Trust Vaults',
        description: 'Fully protected cross-border multi-currency escrow repositories. Guaranteed absolute privacy protection and Swiss-grade security for your domestic or international corporate trusts.',
        cta: 'Verify Assets',
        link: '/settings',
        tooltipText: 'Establish legal protection and international capital transfer trusts.',
        icon: ShieldCheckIcon,
        hexColor: '#14b8a6',
        bgImage: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-6',
        title: 'Digital Asset Trust',
        subTitle: 'High-Sec Crypto Custody',
        badge: 'Cold-Storage Ledgers',
        description: 'Deploy institutional grade multi-signature cryptocurrency storage. Fully insured digital assets custody with zero slippage corporate liquidity loops.',
        cta: 'Fund Crypto',
        link: '/summary',
        tooltipText: 'Insured assets secured with physical HSM security modules.',
        icon: GlobeAmericasIcon,
        hexColor: '#ec4899',
        bgImage: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-7',
        title: 'Global Concierge',
        subTitle: 'Lifestyle Architecture',
        badge: 'Elite Gateway',
        description: 'Unrestricted access to sold-out events, private galleries, and exclusive global residencies expertly curated by our lifestyle desk.',
        cta: 'Enter Concierge',
        link: '/messages',
        tooltipText: '24/7 Priority access to dedicated lifestyle architects.',
        icon: SparklesIcon,
        hexColor: '#f43f5e',
        bgImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-8',
        title: 'Offshore Holding Vehicles',
        subTitle: 'Corporate Sovereignty',
        badge: 'Tax Optimization',
        description: 'Establish offshore intellectual property holding companies and dynamic structural entities optimized for seamless cross-border dividend flow.',
        cta: 'Structure Entity',
        link: '/settings',
        tooltipText: 'Strictly compliant corporate strategy implementations.',
        icon: BriefcaseIcon,
        hexColor: '#fbbf24',
        bgImage: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-9',
        title: 'Private Equity Syndicates',
        subTitle: 'Institutional Ventures',
        badge: 'Accredited Access',
        description: 'Co-invest alongside leading sovereign wealth funds and institutional firms in late-stage pre-IPO unicorns and specialized buyout markets.',
        cta: 'View Offerings',
        link: '/summary',
        tooltipText: '$500k minimum commitment per syndicate line.',
        icon: GlobeAmericasIcon,
        hexColor: '#60a5fa',
        bgImage: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-10',
        title: 'Luxury Real Estate',
        subTitle: 'Trophy Asset Portfolio',
        badge: 'Alternative Equity',
        description: 'Diversify into fractionalized Tier-1 commercial real estate and ultra-luxury residential properties across Monaco, Dubai, and New York.',
        cta: 'Browse Portfolio',
        link: '/summary',
        tooltipText: 'Liquid secondary markets available for fractional shares.',
        icon: BriefcaseIcon,
        hexColor: '#8b5cf6',
        bgImage: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-11',
        title: 'Geopolitical Strategy',
        subTitle: 'Macro Intelligence Desk',
        badge: 'Market Briefings',
        description: 'Access classified macro-economic briefings from our dedicated geopolitical strategy desk to preempt global market volatility and policy shifts.',
        cta: 'Read Briefing',
        link: '/messages',
        tooltipText: 'Updated dynamically based on global intelligence signals.',
        icon: ExclamationTriangleIcon,
        hexColor: '#dc2626',
        bgImage: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-12',
        title: 'Multi-Generational Legacy',
        subTitle: 'Dynastic Wealth Planning',
        badge: 'Endowment Structuring',
        description: 'Protect your legacy with bulletproof multi-generational wealth vehicles, specialized philanthropic foundations, and dynastic succession plans.',
        cta: 'Plan Legacy',
        link: '/advisor',
        tooltipText: 'Tailored legal and fiduciary infrastructure.',
        icon: ShieldCheckIcon,
        hexColor: '#fcd34d',
        bgImage: 'https://images.unsplash.com/photo-1460518451285-97b6aa326961?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-13',
        title: 'Precious Metals Reserve',
        subTitle: 'Physical Bullion Vault',
        badge: 'Allocated Gold',
        description: 'Acquire and securely store physical LBMA-certified gold, silver, and platinum. 100% physically allocated to your sovereign name in Zurich vaults.',
        cta: 'Enter Vault',
        link: '/summary',
        tooltipText: 'Real-time audits and physical redemption available.',
        icon: SparklesIcon,
        hexColor: '#fb923c',
        bgImage: 'https://images.unsplash.com/photo-1610484826967-09c5720778c7?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-14',
        title: 'High-Frequency Quants',
        subTitle: 'Algorithmic Arbitrage',
        badge: 'Quantitative Access',
        description: 'Leverage our proprietary quantitative models. Execute high-frequency statistical arbitrage and dark pool liquidity routing seamlessly.',
        cta: 'Deploy Capital',
        link: '/summary',
        tooltipText: 'Low latency HFT infrastructure nodes available.',
        icon: GlobeAmericasIcon,
        hexColor: '#34d399',
        bgImage: 'https://assets.mixkit.co/videos/preview/mixkit-abstract-technology-network-connection-background-3134-large.mp4'
    },
    {
        id: 'promo-15',
        title: 'Eco-Sovereign Bonds',
        subTitle: 'Green Energy Infrastructure',
        badge: 'Impact Investing',
        description: 'Invest directly into government-backed sovereign green bonds and strategic clean energy infrastructure projects with steady geopolitical yields.',
        cta: 'View Yields',
        link: '/summary',
        tooltipText: 'Tax-exempt municipal and sovereign obligations.',
        icon: BriefcaseIcon,
        hexColor: '#10b981',
        bgImage: 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-16',
        title: 'Dubai & UAE Corporate Gateway',
        subTitle: 'International Business Hub',
        badge: 'Zero-Tax Entity',
        description: 'Accelerate your global enterprise formation across the UAE and GCC. Instant corporate multi-currency accounts and seamless international tax residency solutions.',
        cta: 'Open UAE Entity',
        link: '/settings',
        tooltipText: 'Full concierge company registration and sovereign banking desk.',
        icon: GlobeAmericasIcon,
        hexColor: '#fbbf24',
        bgImage: 'https://smartzone.ae/wp-content/uploads/2026/02/Can-Foreigners-Start-a-Business-in-Dubai.jpg'
    },
    {
        id: 'promo-17',
        title: 'Global ATM & POS Protection',
        subTitle: 'Instant Zero-Fee Access',
        badge: 'Biometric Terminals',
        description: 'Enjoy 85,000+ surcharge-free ATM cash points worldwide, multi-factor encrypted cardless withdrawals, and zero overseas withdrawal markups.',
        cta: 'Find ATM Node',
        link: '/atm-locator',
        tooltipText: 'Contactless NFC & GPS location integration.',
        icon: ShieldCheckIcon,
        hexColor: '#10b981',
        bgImage: 'https://www.housingfinance.co.ug/wp-content/uploads/2022/11/hfb-Safety-precautions-at-the-ATM-1024x768.jpg'
    },
    {
        id: 'promo-18',
        title: 'Institutional Interbank Clearing',
        subTitle: 'High-Throughput Digital Rails',
        badge: 'Temenos & FedNow',
        description: 'Real-time ISO-20022 wire routing, automated FedNow and Fedwire dispatch, and cross-border currency conversion at interbank wholesale rates.',
        cta: 'Explore Rails',
        link: '/summary',
        tooltipText: '24/7/365 uninterrupted liquidity settlement.',
        icon: BriefcaseIcon,
        hexColor: '#3b82f6',
        bgImage: 'https://www.temenos.com/wp-content/uploads/2025/04/Temenos-digital-banking-scaled.jpg'
    },
    {
        id: 'promo-19',
        title: 'Commercial & Retail Syndicate',
        subTitle: 'Corporate Liquidity Facilities',
        badge: 'Commercial Lines',
        description: 'Scale your operations with institutional working capital lines, structured equipment financing, and commercial debt underwriting.',
        cta: 'View Facilities',
        link: '/loans',
        tooltipText: 'Bespoke corporate underwriting with prime interest index.',
        icon: SparklesIcon,
        hexColor: '#a855f7',
        bgImage: 'https://www.theforage.com/blog/wp-content/uploads/2023/05/what-explains-the-difference-between-retail-and-commercial-banking-1-1024x768.jpg'
    },
    {
        id: 'promo-20',
        title: 'Aviation Syndicate',
        subTitle: 'Fractional Jet Ownership',
        badge: 'Air Sovereignty',
        description: 'Enter our private aviation syndicate. Secure fractional equity in our fleet of ultra-long-range Gulfstreams with guaranteed zero-notice availability.',
        cta: 'View Fleet',
        link: '/cards',
        tooltipText: 'Global positioning and empty leg optimization.',
        icon: GlobeAmericasIcon,
        hexColor: '#9ca3af',
        bgImage: 'https://images.unsplash.com/photo-1540962351504-03099e0a754b?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-21',
        title: 'Cyber-Vault Defense',
        subTitle: 'Digital Identity Shield',
        badge: 'Quantum Security',
        description: 'Fortify your corporate and personal digital identity with our military-grade quantum-resistant encryption and active dark web monitoring.',
        cta: 'Enable Shield',
        link: '/settings',
        tooltipText: 'Proactive penetration testing and asset cloaking.',
        icon: ShieldCheckIcon,
        hexColor: '#38bdf8',
        bgImage: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-22',
        title: 'Venture Capital Network',
        subTitle: 'Seed-Stage Innovation',
        badge: 'Silicon Gateway',
        description: 'Gain direct LP access to top-tier Silicon Valley venture capital funds. Participate in seed and Series A rounds of paradigm-shifting startups.',
        cta: 'Explore Foundries',
        link: '/summary',
        tooltipText: 'Direct GP/LP co-investment opportunities.',
        icon: BriefcaseIcon,
        hexColor: '#a78bfa',
        bgImage: 'https://images.unsplash.com/photo-1559136555-9ce7b5a51368?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-23',
        title: 'Philanthropic Design',
        subTitle: 'Global Impact Engines',
        badge: 'Charismatic Giving',
        description: 'Engineer high-impact philanthropic strategies using donor-advised funds and tax-optimized charitable lead annuity trusts.',
        cta: 'Design Impact',
        link: '/advisor',
        tooltipText: 'Maximize societal impact while minimizing tax liabilities.',
        icon: SparklesIcon,
        hexColor: '#f472b6',
        bgImage: 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?q=80&w=1200&auto=format&fit=crop'
    },
    {
        id: 'promo-24',
        title: 'Diplomatic Gateway',
        subTitle: 'Second Citizenship',
        badge: 'Global Mobility',
        description: 'Navigate complex Citizenship-by-Investment programs to secure powerful second passports and optimize your international tax residency.',
        cta: 'Begin Process',
        link: '/settings',
        tooltipText: 'Full legal concierge for EU and Caribbean programs.',
        icon: GlobeAmericasIcon,
        hexColor: '#fb7185',
        bgImage: 'https://images.unsplash.com/photo-1524850011238-e3d235c7d4c9?q=80&w=1200&auto=format&fit=crop'
    }
];

export const DashboardBanners: React.FC<DashboardBannersProps> = ({ verificationLevel, tasks }) => {
    const [dismissedBanners, setDismissedBanners] = useState<string[]>(() => {
        try {
            const stored = localStorage.getItem('dismissedBanners');
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    });

    const activeAlert = useMemo(() => {
        if ((verificationLevel === VerificationLevel.UNVERIFIED || verificationLevel === 'Unverified') && !dismissedBanners.includes('kyc-action')) {
            return {
                id: 'kyc-action',
                badge: 'Compliance Review',
                title: 'Complete Identity Verification',
                description: 'Verify your identity dossier to enable full wire settlement limits and international transfers.',
                cta: 'Verify Identity',
                link: '/security',
            };
        }

        const pendingTasks = tasks?.filter(t => !t.completed);
        if (pendingTasks && pendingTasks.length > 0 && !dismissedBanners.includes('pending-tasks')) {
            return {
                id: 'pending-tasks',
                badge: 'Account Tasks',
                title: `${pendingTasks.length} Pending Account Action${pendingTasks.length > 1 ? 's' : ''}`,
                description: 'Review your open banking tasks to keep card dispatch and compliance items current.',
                cta: 'View Tasks',
                link: '/tasks',
            };
        }

        return null;
    }, [verificationLevel, tasks, dismissedBanners]);

    const handleDismiss = (id: string) => {
        const updated = [...dismissedBanners, id];
        setDismissedBanners(updated);
        try {
            localStorage.setItem('dismissedBanners', JSON.stringify(updated));
        } catch {}
    };

    if (!activeAlert) return null;

    return (
        <section
            aria-label="Account Notice"
            className="mb-6 rounded-2xl bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
            <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
                    {activeAlert.badge}
                </p>
                <h2 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white mt-0.5">
                    {activeAlert.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {activeAlert.description}
                </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
                <Link
                    to={activeAlert.link}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 transition-colors"
                >
                    <span>{activeAlert.cta}</span>
                    <ChevronRightIcon className="w-3.5 h-3.5" />
                </Link>
                <button
                    type="button"
                    onClick={() => handleDismiss(activeAlert.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label="Dismiss notice"
                >
                    <XMarkIcon className="w-4 h-4" />
                </button>
            </div>
        </section>
    );
};