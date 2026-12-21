import React, { useState, useEffect } from 'react';
import { 
    FirstPacificLogo, 
    BankIcon, 
    UserCircleIcon,
} from './Icons';
import { 
    Shield, 
    Globe, 
    TrendingUp, 
    ArrowRight, 
    Building2, 
    ChevronRight, 
    X,
    Lock,
    Briefcase,
    Sun,
    Moon
} from 'lucide-react';
import { FirstPageMarketDesk } from './FirstPageMarketDesk';
import { Market3DIcon } from './Market3DIcon';
import { useTheme } from '../contexts/ThemeContext';

interface AdvancedFirstPageProps {
    onComplete: (destination?: string) => void;
    onOpenAccount: () => void;
}

export interface FirstPageBackground {
    id: string;
    title: string;
    location: string;
    primaryUrl: string;
    fallbackUrl: string;
}

export const FIRST_PAGE_BACKGROUNDS: FirstPageBackground[] = [
    {
        id: 'helsinki',
        title: 'Helsinki Senate & Cathedral',
        location: 'Nordic Sovereign Vaults',
        primaryUrl: 'https://images.unsplash.com/photo-1538332576228-eb5b4c4de6f5?auto=format&fit=crop&w=2600&q=85',
        fallbackUrl: '/assets/banners/skyline_banner.jpg'
    },
    {
        id: 'zurich',
        title: 'Rockefeller Center Headquarters',
        location: '45 Rockefeller Plaza · New York',
        primaryUrl: 'https://images.unsplash.com/photo-1501167786227-4cba60f6d58f?auto=format&fit=crop&w=2600&q=85',
        fallbackUrl: '/assets/banners/vault_banner.jpg'
    },
    {
        id: 'london',
        title: 'London Financial District',
        location: 'Global Dark Pool Routing',
        primaryUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=2600&q=85',
        fallbackUrl: '/assets/banners/monolith_banner.jpg'
    },
    {
        id: 'frankfurt',
        title: 'Frankfurt Banking Center',
        location: 'Eurozone Sovereign Treasury',
        primaryUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2600&q=85',
        fallbackUrl: '/assets/banners/marble_banner.jpg'
    },
    {
        id: 'singapore',
        title: 'Singapore Marina Bay Hub',
        location: 'Asia-Pacific Wealth Operations',
        primaryUrl: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=2600&q=85',
        fallbackUrl: '/assets/banners/concierge_banner.jpg'
    }
];

export const AdvancedFirstPage: React.FC<AdvancedFirstPageProps> = ({ 
    onComplete, 
    onOpenAccount 
}) => {
    const { isDark, setTheme } = useTheme();
    const [currentBgIndex, setCurrentBgIndex] = useState(0);
    const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
    const [imageLoaded, setImageLoaded] = useState(false);

    // Modal state for Private Banking / Corporate previews
    const [previewModal, setPreviewModal] = useState<'private' | 'corporate' | null>(null);

    // Preload background images
    useEffect(() => {
        FIRST_PAGE_BACKGROUNDS.forEach(bg => {
            const img = new Image();
            img.src = bg.primaryUrl;
        });
    }, []);

    // Auto-rotate background images
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentBgIndex(prev => (prev + 1) % FIRST_PAGE_BACKGROUNDS.length);
            setImageLoaded(false);
        }, 9000);
        return () => clearInterval(timer);
    }, []);

    const currentBg = FIRST_PAGE_BACKGROUNDS[currentBgIndex];
    const activeImageUrl = failedUrls[currentBg.id] ? currentBg.fallbackUrl : currentBg.primaryUrl;

    return (
        <div
            data-native-theme="true"
            className={`relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden font-sans transition-colors duration-500 ${
                isDark
                    ? 'text-white bg-[#050608] selection:bg-emerald-500/30 selection:text-white'
                    : 'text-slate-950 bg-[#F4F6FA] selection:bg-emerald-600/20 selection:text-slate-950'
            }`}
        >
            
            {/* ============================================================ */}
            {/* BACKGROUND: ROTATING GLOBAL ARCHITECTURE WALLPAPERS         */}
            {/* ============================================================ */}
            <div 
                className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-cover bg-center transition-all duration-1000"
                style={{
                    backgroundImage: `url(${activeImageUrl})`,
                    backgroundColor: isDark ? '#0a0d14' : '#F4F6FA'
                }}
            >
                <img 
                    key={activeImageUrl}
                    src={activeImageUrl} 
                    alt={`First Pacific Bank - ${currentBg.title}`}
                    loading="eager"
                    decoding="async"
                    onLoad={() => setImageLoaded(true)}
                    onError={() => {
                        if (!failedUrls[currentBg.id]) {
                            setFailedUrls(prev => ({ ...prev, [currentBg.id]: true }));
                        }
                    }}
                    className={`w-full h-full object-cover object-center transition-all duration-1000 transform scale-100 ${
                        isDark
                            ? (imageLoaded ? 'opacity-100' : 'opacity-90')
                            : (imageLoaded ? 'opacity-35 saturate-[0.88]' : 'opacity-25 saturate-[0.88]')
                    }`}
                />
                {/* Mode-calibrated contrast scrims guaranteeing high-contrast legibility in both Light and Dark modes */}
                <div
                    className={`absolute inset-0 transition-colors duration-500 ${
                        isDark
                            ? 'bg-gradient-to-r from-black/88 via-black/58 to-black/62'
                            : 'bg-gradient-to-r from-[#F8FAFC]/95 via-[#F8FAFC]/85 to-[#EEF2F7]/78'
                    }`}
                />
                <div
                    className={`absolute inset-0 transition-colors duration-500 ${
                        isDark
                            ? 'bg-gradient-to-t from-[#050608]/95 via-transparent to-[#050608]/55'
                            : 'bg-gradient-to-t from-[#F4F6FA]/96 via-white/30 to-[#F8FAFC]/88'
                    }`}
                />
            </div>

            {/* ============================================================ */}
            {/* HEADER: LOGO, NAVIGATION, THEME SWITCHER & CLIENT LOGIN      */}
            {/* ============================================================ */}
            <header
                className={`relative z-20 w-full px-5 sm:px-10 lg:px-12 py-4 flex items-center justify-between gap-4 border-b transition-colors duration-300 ${
                    isDark ? 'border-white/10 bg-black/20 backdrop-blur-md' : 'border-slate-200/80 bg-white/75 backdrop-blur-md'
                }`}
            >
                
                {/* Brand Logo: Gold Circular Emblem + First Pacific Bank Serif */}
                <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="flex items-center gap-3 cursor-pointer group shrink-0 text-left"
                >
                    <div
                        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all border ${
                            isDark
                                ? 'bg-gradient-to-br from-[#1b1e24] to-[#0d0e12] border-[#d4af37]/60 shadow-[0_4px_16px_rgba(0,0,0,0.6)] group-hover:border-[#e6c65b]'
                                : 'bg-slate-900 border-[#d4af37]/70 shadow-md group-hover:bg-slate-800'
                        }`}
                    >
                        <FirstPacificLogo className="w-6 h-6 text-[#d4af37]" />
                    </div>
                    <div className="flex flex-col text-left">
                        <span className={`font-serif font-black tracking-[0.2em] text-sm sm:text-base leading-tight whitespace-nowrap ${
                            isDark ? 'text-white' : 'text-slate-950'
                        }`}>
                            FIRST
                        </span>
                        <span className={`font-serif font-semibold tracking-[0.26em] text-[9px] sm:text-[10px] leading-tight whitespace-nowrap ${
                            isDark ? 'text-slate-200' : 'text-slate-700'
                        }`}>
                            PACIFIC BANK
                        </span>
                    </div>
                </button>

                {/* Center Navigation: PRIVATE BANKING, CORPORATE, WEALTH MANAGEMENT */}
                <nav className="hidden md:flex items-center gap-7 lg:gap-10 text-xs font-bold tracking-[0.16em] uppercase">
                    <button 
                        type="button"
                        onClick={() => setPreviewModal('private')}
                        className={`transition-colors cursor-pointer py-1 whitespace-nowrap ${
                            isDark ? 'text-slate-200 hover:text-white' : 'text-slate-800 hover:text-emerald-700'
                        }`}
                    >
                        PRIVATE BANKING
                    </button>
                    <button 
                        type="button"
                        onClick={() => setPreviewModal('corporate')}
                        className={`transition-colors cursor-pointer py-1 whitespace-nowrap ${
                            isDark ? 'text-slate-200 hover:text-white' : 'text-slate-800 hover:text-emerald-700'
                        }`}
                    >
                        CORPORATE
                    </button>
                    <button 
                        type="button"
                        onClick={() => onComplete('/invest')}
                        className={`transition-colors cursor-pointer py-1 flex items-center gap-1.5 group whitespace-nowrap ${
                            isDark ? 'text-slate-200 hover:text-white' : 'text-slate-800 hover:text-emerald-700'
                        }`}
                    >
                        <span>WEALTH MANAGEMENT</span>
                        <ArrowRight className={`w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform ${
                            isDark ? 'text-slate-300 group-hover:text-white' : 'text-slate-600 group-hover:text-emerald-700'
                        }`} />
                    </button>
                </nav>

                {/* Right Action: Theme Toggle + CLIENT LOGIN */}
                <div className="flex items-center gap-2.5 shrink-0">
                    <button
                        type="button"
                        onClick={() => setTheme(isDark ? 'light' : 'dark')}
                        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                        title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer whitespace-nowrap shrink-0 ${
                            isDark
                                ? 'bg-white/10 hover:bg-white/20 border-white/25 text-white'
                                : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-900 shadow-sm'
                        }`}
                    >
                        {isDark ? (
                            <>
                                <Sun className="w-3.5 h-3.5 text-amber-300" />
                                <span className="hidden sm:inline">Light</span>
                            </>
                        ) : (
                            <>
                                <Moon className="w-3.5 h-3.5 text-slate-800" />
                                <span className="hidden sm:inline">Dark</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => onComplete()}
                        className={`px-4 sm:px-5 py-2.5 rounded-full active:scale-95 text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 border ${
                            isDark
                                ? 'bg-black/70 hover:bg-black/90 border-white/25 hover:border-white/50 text-white shadow-[0_4px_16px_rgba(0,0,0,0.5)] backdrop-blur-md'
                                : 'bg-slate-900 hover:bg-slate-800 border-slate-900 text-white shadow-md'
                        }`}
                    >
                        <Lock className="w-3.5 h-3.5" />
                        <span>CLIENT LOGIN</span>
                    </button>
                </div>
            </header>

            {/* ============================================================ */}
            {/* HERO BODY: LEFT DISPLAY TEXT & PILLS + RIGHT FLOATING CARDS */}
            {/* ============================================================ */}
            <main className="relative z-20 w-full max-w-7xl mx-auto px-5 sm:px-10 lg:px-12 py-10 lg:py-14 flex-1 flex flex-col justify-center">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
                    
                    {/* Left Column: Heading, Subtitle, and CTAs */}
                    <div className="lg:col-span-7 text-left space-y-6 max-w-2xl">
                        
                        {/* Global Financial Standard Pill Badge */}
                        <div
                            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase backdrop-blur-md border ${
                                isDark
                                    ? 'bg-black/60 border-white/25 text-white shadow-lg'
                                    : 'bg-white/95 border-emerald-700/25 text-emerald-900 shadow-sm'
                            }`}
                        >
                            <Shield className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
                            <span>GLOBAL FINANCIAL STANDARD</span>
                        </div>

                        {/* Large Editorial Serif Display Heading: Wealth Beyond Boundaries. */}
                        <h1
                            className={`font-serif text-5xl sm:text-6xl md:text-7xl lg:text-[5.25rem] font-bold tracking-tight leading-[1.05] ${
                                isDark
                                    ? 'text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]'
                                    : 'text-slate-950'
                            }`}
                        >
                            Wealth<br />
                            Beyond<br />
                            Boundaries.
                        </h1>

                        {/* Subtitle Description */}
                        <p
                            className={`text-base sm:text-lg leading-relaxed max-w-xl ${
                                isDark
                                    ? 'text-slate-200 font-normal drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]'
                                    : 'text-slate-800 font-medium'
                            }`}
                        >
                            The world's first truly global private bank. Experience unparalleled security, instant cross-border transactions, and bespoke sovereign WEALTH MANAGEMENT.
                        </p>

                        {/* Action Buttons: ACCOUNT LOGIN & OPEN AN ACCOUNT */}
                        <div className="flex flex-wrap items-center gap-4 pt-3">
                            
                            {/* Account Login Button */}
                            <button
                                type="button"
                                onClick={() => onComplete()}
                                className={`px-7 py-3.5 rounded-full active:scale-95 font-bold text-xs sm:text-sm tracking-wider uppercase transition-all flex items-center gap-3 cursor-pointer group border ${
                                    isDark
                                        ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-slate-950 shadow-[0_10px_28px_rgba(16,185,129,0.28)]'
                                        : 'bg-slate-900 hover:bg-slate-800 border-slate-900 text-white shadow-lg'
                                }`}
                            >
                                <BankIcon className="w-4 h-4" />
                                <span>ACCOUNT LOGIN</span>
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>

                            {/* Open An Account Button */}
                            <button
                                type="button"
                                onClick={onOpenAccount}
                                className={`px-7 py-3.5 rounded-full active:scale-95 font-bold text-xs sm:text-sm tracking-wider uppercase transition-all backdrop-blur-md flex items-center gap-3 cursor-pointer border ${
                                    isDark
                                        ? 'bg-[#181c24]/90 hover:bg-[#222733] border-white/25 hover:border-white/45 text-white shadow-[0_10px_25px_rgba(0,0,0,0.6)]'
                                        : 'bg-white/95 hover:bg-white border-slate-300 hover:border-slate-500 text-slate-950 shadow-md'
                                }`}
                            >
                                <UserCircleIcon className="w-4 h-4" />
                                <span>OPEN AN ACCOUNT</span>
                            </button>
                        </div>
                    </div>

                    {/* Right Column: 3 Sleek Floating Theme-Adaptive Feature Cards */}
                    <div className="lg:col-span-5 flex flex-col space-y-4 max-w-md lg:ml-auto w-full">
                        
                        {/* Card 1: Global Access */}
                        <button
                            type="button"
                            onClick={() => setPreviewModal('private')}
                            className={`p-5 rounded-2xl backdrop-blur-xl transition-all cursor-pointer group flex items-center gap-4 text-left border ${
                                isDark
                                    ? 'bg-[#131720]/88 hover:bg-[#181e2b]/95 border-white/15 hover:border-white/30 shadow-[0_15px_35px_rgba(0,0,0,0.5)]'
                                    : 'bg-white/95 hover:bg-white border-slate-200 hover:border-slate-400 shadow-lg'
                            }`}
                        >
                            <div
                                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors border ${
                                    isDark
                                        ? 'bg-black/60 border-white/15 group-hover:border-white/35'
                                        : 'bg-slate-100 border-slate-200 group-hover:border-slate-300'
                                }`}
                            >
                                <Globe className={`w-6 h-6 ${isDark ? 'text-white' : 'text-slate-900'}`} />
                            </div>
                            <div className="flex-1">
                                <h3 className={`text-base font-bold tracking-tight ${
                                    isDark ? 'text-white' : 'text-slate-950'
                                }`}>
                                    Global Access
                                </h3>
                                <p className={`text-xs sm:text-sm mt-0.5 font-normal ${
                                    isDark ? 'text-slate-200' : 'text-slate-700'
                                }`}>
                                    Instantly transact in 150+ currencies.
                                </p>
                            </div>
                        </button>

                        {/* Card 2: Ironclad Security */}
                        <button
                            type="button"
                            onClick={() => onComplete()}
                            className={`p-5 rounded-2xl backdrop-blur-xl transition-all cursor-pointer group flex items-center gap-4 text-left border ${
                                isDark
                                    ? 'bg-[#131720]/88 hover:bg-[#181e2b]/95 border-white/15 hover:border-white/30 shadow-[0_15px_35px_rgba(0,0,0,0.5)]'
                                    : 'bg-white/95 hover:bg-white border-slate-200 hover:border-emerald-500/40 shadow-lg'
                            }`}
                        >
                            <div
                                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors border ${
                                    isDark
                                        ? 'bg-black/60 border-emerald-500/30 group-hover:border-emerald-500/50'
                                        : 'bg-emerald-50 border-emerald-200 group-hover:border-emerald-300'
                                }`}
                            >
                                <Shield className={`w-6 h-6 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
                            </div>
                            <div className="flex-1">
                                <h3 className={`text-base font-bold tracking-tight ${
                                    isDark ? 'text-white' : 'text-slate-950'
                                }`}>
                                    Ironclad Security
                                </h3>
                                <p className={`text-xs sm:text-sm mt-0.5 font-normal ${
                                    isDark ? 'text-slate-200' : 'text-slate-700'
                                }`}>
                                    Zero-trust hardware encryption &amp; anti-bot protection.
                                </p>
                            </div>
                        </button>

                        {/* Card 3: WEALTH MANAGEMENT */}
                        <button
                            type="button"
                            onClick={() => onComplete('/invest')}
                            className={`p-5 rounded-2xl backdrop-blur-xl transition-all cursor-pointer group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left relative overflow-hidden border ${
                                isDark
                                    ? 'bg-[#131720]/88 hover:bg-[#181e2b]/95 border-white/15 hover:border-[#d4af37]/50 shadow-[0_15px_35px_rgba(0,0,0,0.5)]'
                                    : 'bg-white/95 hover:bg-white border-slate-200 hover:border-amber-500/50 shadow-lg'
                            }`}
                        >
                            <div className="flex items-center gap-4">
                                <div
                                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors border ${
                                        isDark
                                            ? 'bg-black/60 border-[#d4af37]/30 group-hover:border-[#d4af37]/60'
                                            : 'bg-amber-50 border-amber-200 group-hover:border-amber-400'
                                    }`}
                                >
                                    <TrendingUp className={`w-6 h-6 ${isDark ? 'text-[#d4af37]' : 'text-amber-700'}`} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className={`text-base font-bold tracking-tight ${
                                            isDark ? 'text-white' : 'text-slate-950'
                                        }`}>
                                            WEALTH MANAGEMENT
                                        </h3>
                                        <span
                                            className={`hidden sm:inline-flex items-center gap-1 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                                                isDark
                                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                                    : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                            }`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                                                isDark ? 'bg-emerald-400' : 'bg-emerald-600'
                                            }`} />
                                            <span>LIVE DESK</span>
                                        </span>
                                    </div>
                                    <p className={`text-xs sm:text-sm mt-0.5 font-normal ${
                                        isDark ? 'text-slate-200' : 'text-slate-700'
                                    }`}>
                                        Sovereign treasury, digital asset desk &amp; yield portfolios.
                                    </p>
                                </div>
                            </div>

                            {/* 3D Asset Stack Preview */}
                            <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0 pl-2">
                                <div className="flex -space-x-2 overflow-hidden items-center">
                                    <Market3DIcon symbol="GOLD" size="xs" animated={false} className={isDark ? 'ring-2 ring-black' : 'ring-2 ring-white'} />
                                    <Market3DIcon symbol="BTC" size="xs" animated={false} className={isDark ? 'ring-2 ring-black' : 'ring-2 ring-white'} />
                                    <Market3DIcon symbol="NASDAQ" size="xs" animated={false} className={isDark ? 'ring-2 ring-black' : 'ring-2 ring-white'} />
                                    <Market3DIcon symbol="EUR" size="xs" animated={false} className={isDark ? 'ring-2 ring-black' : 'ring-2 ring-white'} />
                                </div>
                                <ChevronRight className={`w-4 h-4 group-hover:translate-x-0.5 transition-all ${
                                    isDark ? 'text-slate-300 group-hover:text-[#d4af37]' : 'text-slate-500 group-hover:text-amber-700'
                                }`} />
                            </div>
                        </button>

                    </div>
                </div>

                {/* Clean Institutional Footer Strip */}
                <div
                    className={`w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mt-10 pt-4 border-t text-xs transition-colors ${
                        isDark ? 'border-white/15 text-slate-300' : 'border-slate-300/80 text-slate-700'
                    }`}
                >
                    <p>
                        © {new Date().getFullYear()} First Pacific Bank, National Association · Member FDIC · Equal Housing Lender
                    </p>
                    <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums whitespace-nowrap">
                        <span>ABA 122000218</span>
                        <span aria-hidden="true" className={isDark ? 'text-slate-500' : 'text-slate-400'}>·</span>
                        <span>SWIFT FPBUS33</span>
                        <span aria-hidden="true" className={isDark ? 'text-slate-500' : 'text-slate-400'}>·</span>
                        <span>256-Bit TLS 1.3</span>
                    </div>
                </div>
            </main>

            {/* ============================================================ */}
            {/* BOTTOM TICKER & INSTITUTIONAL MARKET DESK                    */}
            {/* ============================================================ */}
            <FirstPageMarketDesk 
                onOpenTerminal={() => onComplete('/invest')} 
                onNavigateWealthDesk={() => onComplete('/invest')} 
            />

            {/* ============================================================ */}
            {/* MODAL: PRIVATE BANKING PREVIEW OVERVIEW                      */}
            {/* ============================================================ */}
            {previewModal === 'private' && (
                <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in ${
                    isDark ? 'bg-black/80' : 'bg-slate-900/50'
                }`}>
                    <div
                        className={`w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl relative text-left border ${
                            isDark
                                ? 'bg-[#11131a] border-white/20 text-white'
                                : 'bg-white border-slate-200 text-slate-950'
                        }`}
                    >
                        <button 
                            type="button"
                            onClick={() => setPreviewModal(null)}
                            aria-label="Close modal"
                            className={`absolute top-6 right-6 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                                isDark
                                    ? 'bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-950'
                            }`}
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div
                            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-4 border ${
                                isDark
                                    ? 'bg-white/10 border-white/20 text-slate-200'
                                    : 'bg-amber-50 border-amber-200 text-amber-900'
                            }`}
                        >
                            <Briefcase className={`w-3.5 h-3.5 ${isDark ? 'text-[#d4af37]' : 'text-amber-700'}`} />
                            <span>Private Banking Division</span>
                        </div>

                        <h2 className={`font-serif text-3xl sm:text-4xl font-bold mb-3 ${
                            isDark ? 'text-white' : 'text-slate-950'
                        }`}>
                            Bespoke Wealth Preservation
                        </h2>
                        <p className={`text-sm sm:text-base leading-relaxed mb-6 font-normal ${
                            isDark ? 'text-slate-300' : 'text-slate-700'
                        }`}>
                            First Pacific Bank provides elite family offices, sovereign funds, and high-net-worth clients with multi-jurisdiction custody, Lombard credit lines, and discretion across Zurich, London, New York, and Singapore.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                            <div className={`p-4 rounded-2xl border ${
                                isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
                            }`}>
                                <h4 className={`text-sm font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-950'}`}>
                                    Multi-Currency Accounts
                                </h4>
                                <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                    Hold, hedge, and clear in 150+ currencies with institutional FX rates.
                                </p>
                            </div>
                            <div className={`p-4 rounded-2xl border ${
                                isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
                            }`}>
                                <h4 className={`text-sm font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-950'}`}>
                                    Sovereign Custody
                                </h4>
                                <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                    100% segregated accounts backed by strict Swiss and UK banking law.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewModal(null);
                                    onComplete('/invest');
                                }}
                                className={`w-full sm:w-auto px-6 py-3 rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer text-center ${
                                    isDark
                                        ? 'bg-white text-zinc-950 hover:bg-slate-200'
                                        : 'bg-slate-900 text-white hover:bg-slate-800'
                                }`}
                            >
                                Enter Wealth Management
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewModal(null);
                                    onOpenAccount();
                                }}
                                className={`w-full sm:w-auto px-6 py-3 rounded-full font-bold text-xs uppercase tracking-wider border transition-all cursor-pointer text-center ${
                                    isDark
                                        ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
                                }`}
                            >
                                Apply For Private Account
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================ */}
            {/* MODAL: CORPORATE BANKING PREVIEW OVERVIEW                     */}
            {/* ============================================================ */}
            {previewModal === 'corporate' && (
                <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in ${
                    isDark ? 'bg-black/80' : 'bg-slate-900/50'
                }`}>
                    <div
                        className={`w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl relative text-left border ${
                            isDark
                                ? 'bg-[#11131a] border-white/20 text-white'
                                : 'bg-white border-slate-200 text-slate-950'
                        }`}
                    >
                        <button 
                            type="button"
                            onClick={() => setPreviewModal(null)}
                            aria-label="Close modal"
                            className={`absolute top-6 right-6 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                                isDark
                                    ? 'bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-950'
                            }`}
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div
                            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-4 border ${
                                isDark
                                    ? 'bg-white/10 border-white/20 text-slate-200'
                                    : 'bg-amber-50 border-amber-200 text-amber-900'
                            }`}
                        >
                            <Building2 className={`w-3.5 h-3.5 ${isDark ? 'text-[#d4af37]' : 'text-amber-700'}`} />
                            <span>Corporate &amp; Institutional Treasury</span>
                        </div>

                        <h2 className={`font-serif text-3xl sm:text-4xl font-bold mb-3 ${
                            isDark ? 'text-white' : 'text-slate-950'
                        }`}>
                            Global Enterprise Liquidity
                        </h2>
                        <p className={`text-sm sm:text-base leading-relaxed mb-6 font-normal ${
                            isDark ? 'text-slate-300' : 'text-slate-700'
                        }`}>
                            Scale multinational cash positions with automated liquidity sweeping, sub-second global wire clearing, virtual IBAN infrastructure, and real-time corporate treasury dashboards.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                            <div className={`p-4 rounded-2xl border ${
                                isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
                            }`}>
                                <h4 className={`text-sm font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-950'}`}>
                                    Treasury Automation
                                </h4>
                                <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                    Automated sweep accounts maximizing overnight interest across global nodes.
                                </p>
                            </div>
                            <div className={`p-4 rounded-2xl border ${
                                isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
                            }`}>
                                <h4 className={`text-sm font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-950'}`}>
                                    Cross-Border Settlement
                                </h4>
                                <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                    Direct Fedwire, CHIPS, SWIFT, and SEPA connectivity with zero routing drag.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewModal(null);
                                    onOpenAccount();
                                }}
                                className={`w-full sm:w-auto px-6 py-3 rounded-full font-bold text-xs uppercase tracking-wider transition-all cursor-pointer text-center ${
                                    isDark
                                        ? 'bg-white text-zinc-950 hover:bg-slate-200'
                                        : 'bg-slate-900 text-white hover:bg-slate-800'
                                }`}
                            >
                                Open Corporate Account
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setPreviewModal(null);
                                    onComplete();
                                }}
                                className={`w-full sm:w-auto px-6 py-3 rounded-full font-bold text-xs uppercase tracking-wider border transition-all cursor-pointer text-center ${
                                    isDark
                                        ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
                                }`}
                            >
                                Treasury Login
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

