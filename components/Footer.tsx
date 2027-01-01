import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { View } from '../types';
import {
    FirstPacificLogo,
    XSocialIcon,
    LinkedInIcon,
    InstagramIcon,
    AppleIcon,
    GooglePlayIcon,
    FdicIcon,
    EqualHousingLenderIcon,
    GlobeAmericasIcon,
    MapPinIcon,
    PhoneIcon,
    ChevronDownIcon,
    ServerIcon
} from './Icons';
import { useLanguage } from '../contexts/LanguageContext';

import { openComplianceGate } from './GlobalComplianceGateModal';
import { BANK_IDENTITY } from '../config/bankIdentity';

interface FooterProps {
    onOpenSendMoneyFlow: (initialTab?: 'send' | 'split' | 'deposit') => void;
    openLegalModal: (title: string, content: string) => void;
}

interface FooterLinkProps {
    to?: `/${View}`;
    onClick?: () => void;
    children: React.ReactNode;
}

const FooterLink: React.FC<FooterLinkProps> = ({ to, onClick, children }) => (
    <li className="group">
        {to ? (
            <Link 
                to={to} 
                className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-all duration-200 group-hover:translate-x-1 flex items-center gap-1.5 font-medium"
            >
                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-950 dark:text-white font-bold text-xs">›</span>
                <span>{children}</span>
            </Link>
        ) : (
            <button 
                type="button"
                onClick={onClick} 
                className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-all duration-200 group-hover:translate-x-1 flex items-center gap-1.5 text-left cursor-pointer font-medium"
            >
                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-950 dark:text-white font-bold text-xs">›</span>
                <span>{children}</span>
            </button>
        )}
    </li>
);

const DownloadButton: React.FC<{
    icon: React.ReactNode;
    store: string;
    title: string;
    to: string;
    uppercaseStore?: boolean;
}> = ({ icon, store, title, to, uppercaseStore = false }) => (
    <Link
        to={to}
        data-app-store-badge="true"
        aria-label={`${store} ${title}`}
        className="inline-flex items-center gap-3 min-w-[152px] h-[46px] px-3.5 rounded-[10px] bg-[#111827] text-white border border-[#111827] hover:bg-black shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 shrink-0 select-none"
    >
        <span className="flex items-center justify-center shrink-0">
            {icon}
        </span>
        <span className="flex flex-col text-left leading-none">
            <span
                className={`text-[9.5px] font-medium text-white/80 tracking-[0.02em] whitespace-nowrap ${
                    uppercaseStore ? 'uppercase tracking-[0.06em]' : ''
                }`}
            >
                {store}
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-white mt-0.5 whitespace-nowrap">
                {title}
            </span>
        </span>
    </Link>
);

export const Footer: React.FC<FooterProps> = ({ onOpenSendMoneyFlow, openLegalModal }) => {
    const [region, setRegion] = useState('Global (English)');
    const [isRegionDropdownOpen, setIsRegionDropdownOpen] = useState(false);
    const { t } = useLanguage();

    const handleOpenTerms = () => {
        openComplianceGate('terms');
    };

    const handleOpenPrivacy = () => {
        openComplianceGate('eu');
    };

    const handleOpenLicenses = () => {
        openComplianceGate('us');
    };

    const handleOpenFdic = () => {
        openComplianceGate('us');
    };

    const handleOpenSecurity = () => {
        openComplianceGate('fraud');
    };

    const handleOpenCookies = () => {
        openComplianceGate('cookies');
    };

    return (
        <footer className="relative bg-[#FFFFFF] dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] font-sans border-t border-[#E5E7EB] dark:border-[#1F2937] transition-colors duration-200">
            {/* Minimal Institutional Identity Bar */}
            <div className="border-b border-[#E5E7EB] dark:border-[#1F2937] bg-[#F3F4F6] dark:bg-[#0F172A]">
                <div className="w-full max-w-[1720px] mx-auto px-2.5 sm:px-4 md:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <Link to="/" className="flex items-center gap-2.5 group">
                        <FirstPacificLogo className="w-5 h-5 text-[#012169] dark:text-[#93C5FD]" />
                        <span className="text-base font-bold tracking-tight font-serif text-[#012169] dark:text-white uppercase">
                            First Pacific Bank
                        </span>
                    </Link>

                    <div className="relative">
                        <button 
                            type="button"
                            onClick={() => setIsRegionDropdownOpen(!isRegionDropdownOpen)}
                            className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition-colors bg-white dark:bg-[#12141c] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
                        >
                            <GlobeAmericasIcon className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
                            <span>{region}</span>
                            <ChevronDownIcon className="w-3 h-3" />
                        </button>
                        {isRegionDropdownOpen && (
                            <div className="absolute bottom-full right-0 mb-2 w-48 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-white/15 rounded-xl shadow-2xl py-1 z-50 overflow-hidden">
                                {['Global (English)', 'Americas (USD)', 'EMEA (EUR/GBP)', 'Asia-Pacific (SGD/JPY)', 'Switzerland (CHF)'].map(r => (
                                    <button 
                                        key={r} 
                                        type="button"
                                        onClick={() => {
                                            setRegion(r);
                                            setIsRegionDropdownOpen(false);
                                        }} 
                                        className={`block w-full text-left px-4 py-2 text-xs transition-colors cursor-pointer ${
                                            region === r 
                                                ? 'bg-slate-100 dark:bg-white/10 text-slate-950 dark:text-white font-bold' 
                                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                                        }`}
                                    >
                                        {r}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Navigation Columns */}
            <div className="w-full max-w-[1720px] mx-auto px-2.5 sm:px-4 md:px-6 lg:px-8 py-10 lg:py-14">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 lg:gap-10">
                    {/* Brand Column */}
                    <div className="col-span-1 sm:col-span-2 lg:col-span-2 space-y-6">
                        <div className="space-y-3">
                            <h3 className="text-slate-950 dark:text-white font-extrabold text-lg tracking-tight">Sovereign Wealth & Private Banking</h3>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md font-normal">
                                First Pacific Bank unites the privacy and confidentiality of Swiss private banking with modern real-time settlement rails. Serving global family offices, sovereign entities, and institutional clients across 190+ jurisdictions.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <DownloadButton
                                icon={<AppleIcon className="w-[22px] h-[22px] text-white" />}
                                store="Download on the"
                                title="App Store"
                                to="/mobile-app"
                            />
                            <DownloadButton
                                icon={<GooglePlayIcon className="w-[21px] h-[21px]" />}
                                store="Get it on"
                                title="Google Play"
                                to="/mobile-app"
                                uppercaseStore
                            />
                        </div>

                        {/* Routing & Clearing Quick Info */}
                        <div className="bg-white dark:bg-[#12141c] p-3.5 rounded-xl border border-slate-200 dark:border-white/10 text-[11px] font-mono text-slate-700 dark:text-slate-300 space-y-1">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-500 dark:text-slate-400">Routing (ABA):</span>
                                <span className="font-bold text-slate-950 dark:text-white">{BANK_IDENTITY.routingNumber}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-500 dark:text-slate-400">SWIFT / BIC:</span>
                                <span className="font-bold text-slate-950 dark:text-white">{BANK_IDENTITY.swiftBic}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-500 dark:text-slate-400">NMLS ID:</span>
                                <span className="font-bold text-slate-950 dark:text-white">{BANK_IDENTITY.nmlsId.replace(/^NMLS\s*#?/i, '')}</span>
                            </div>
                        </div>
                    </div>

                    {/* Column 1: Private Wealth */}
                    <div className="space-y-4">
                        <h4 className="font-bold text-slate-950 dark:text-white text-xs uppercase tracking-widest border-b border-slate-200 dark:border-white/10 pb-2.5">
                            {t('footer_private_banking')}
                        </h4>
                        <ul className="space-y-2.5">
                            <FooterLink to="/accounts">{t('header_title_accounts')}</FooterLink>
                            <FooterLink to="/cards">{t('header_title_cards')}</FooterLink>
                            <FooterLink to="/invest">{t('header_title_invest')}</FooterLink>
                            <FooterLink to="/crypto">{t('header_title_crypto')}</FooterLink>
                            <FooterLink to="/loans">{t('header_title_loans')}</FooterLink>
                        </ul>
                    </div>

                    {/* Column 2: Treasury & Services */}
                    <div className="space-y-4">
                        <h4 className="font-bold text-slate-950 dark:text-white text-xs uppercase tracking-widest border-b border-slate-200 dark:border-white/10 pb-2.5">
                            {t('footer_services')}
                        </h4>
                        <ul className="space-y-2.5">
                            <FooterLink onClick={() => onOpenSendMoneyFlow('send')}>{t('quick_actions_send_money')}</FooterLink>
                            <FooterLink to="/flights">{t('header_title_flights')}</FooterLink>
                            <FooterLink to="/insurance">{t('header_title_insurance')}</FooterLink>
                            <FooterLink to="/checkin">{t('header_title_checkin')}</FooterLink>
                            <FooterLink to="/globalAid">{t('header_title_globalAid')}</FooterLink>
                        </ul>
                    </div>

                    {/* Column 3: Governance & Security */}
                    <div className="space-y-4">
                        <h4 className="font-bold text-slate-950 dark:text-white text-xs uppercase tracking-widest border-b border-slate-200 dark:border-white/10 pb-2.5">
                            {t('footer_governance')}
                        </h4>
                        <ul className="space-y-2.5">
                            <FooterLink to="/about">{t('header_title_about')}</FooterLink>
                            <FooterLink to="/support">{t('header_title_support')}</FooterLink>
                            <FooterLink to="/security">{t('header_title_security')}</FooterLink>
                            <FooterLink onClick={handleOpenFdic}>FDIC Insurance Disclosures</FooterLink>
                            <FooterLink onClick={handleOpenSecurity}>Cybersecurity & SOC2</FooterLink>
                            <FooterLink onClick={handleOpenCookies}>Cookie Preferences</FooterLink>
                            <FooterLink onClick={() => openComplianceGate('fraud')}>Guardian Defense™ Fraud Notice</FooterLink>
                        </ul>
                    </div>

                    {/* Column 4: Global Desks & Contact */}
                    <div className="space-y-4">
                        <h4 className="font-bold text-slate-950 dark:text-white text-xs uppercase tracking-widest border-b border-slate-200 dark:border-white/10 pb-2.5">
                            {t('footer_contact')}
                        </h4>
                        <div className="space-y-3.5 text-xs text-slate-600 dark:text-slate-300">
                            <div className="flex items-start gap-2.5">
                                <MapPinIcon className="w-4 h-4 text-slate-950 dark:text-white shrink-0 mt-0.5" />
                                <span className="leading-snug">{BANK_IDENTITY.headquarters}</span>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <PhoneIcon className="w-4 h-4 text-emerald-500 shrink-0" />
                                <a href={`tel:${BANK_IDENTITY.phone.replace(/[^+\d]/g, '')}`} className="hover:text-slate-950 dark:hover:text-white transition-colors">{BANK_IDENTITY.phone}</a>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <ServerIcon className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                                <a href={`mailto:${BANK_IDENTITY.email}`} className="hover:text-slate-950 dark:hover:text-white transition-colors">{BANK_IDENTITY.email}</a>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Regulatory & Institutional Disclosures Section */}
                <div className="mt-12 pt-8 border-t border-slate-200 dark:border-white/10 space-y-4">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                        First Pacific Bank, N.A. is a Member of the Federal Reserve System and Member FDIC. Deposit products are insured by the FDIC up to $250,000 per depositor, per ownership category. Balances participating in the Insured Cash Sweep (ICS®) and CDARS® programs are eligible for multi-million-dollar aggregate coverage through our network of FDIC-insured depository institutions. Investment, cryptocurrency, and digital asset products are NOT deposits, are NOT insured by the FDIC or any government agency, and are subject to investment risks, including possible loss of principal. Equal Housing Lender.
                    </p>

                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs">
                        <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-slate-600 dark:text-slate-300 font-semibold">
                            <button type="button" onClick={handleOpenPrivacy} className="hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer">Privacy Policy</button>
                            <span>•</span>
                            <button type="button" onClick={handleOpenTerms} className="hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer">Terms of Service</button>
                            <span>•</span>
                            <button type="button" onClick={handleOpenLicenses} className="hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer">Licenses & Disclosures</button>
                            <span>•</span>
                            <button type="button" onClick={handleOpenFdic} className="hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer">FDIC Protection</button>
                            <span>•</span>
                            <button type="button" onClick={handleOpenSecurity} className="hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer">Security Protocol</button>
                            <span>•</span>
                            <button type="button" onClick={handleOpenCookies} className="hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer">Cookie Preferences</button>
                            <span>•</span>
                            <button type="button" onClick={() => openComplianceGate('fraud')} className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer text-amber-600 dark:text-amber-400 font-bold">Fraud Defense</button>
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap">
                            <button 
                                type="button" 
                                onClick={handleOpenFdic}
                                className="flex items-center gap-1.5 bg-white dark:bg-[#12141c] hover:bg-slate-100 dark:hover:bg-[#181a24] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                                title="Member FDIC"
                            >
                                <FdicIcon className="h-4" />
                                <span>Member FDIC</span>
                            </button>
                            <button 
                                type="button" 
                                onClick={handleOpenLicenses}
                                className="flex items-center gap-1.5 bg-white dark:bg-[#12141c] hover:bg-slate-100 dark:hover:bg-[#181a24] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                                title="Equal Housing Lender"
                            >
                                <EqualHousingLenderIcon className="h-4" />
                                <span>Equal Housing</span>
                            </button>
                        </div>
                    </div>
                </div>

            </div>

            {/* Classic Institutional Navy Footer Strip (matches Open an Account) */}
            <div
                data-dashboard-navy-bar="true"
                className="bg-[#012169] text-[#E5E7EB] border-t border-[#00184d]"
            >
                <div className="w-full max-w-[1720px] mx-auto px-2.5 sm:px-4 md:px-6 lg:px-8 py-5 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs">
                    <div className="text-center sm:text-left">
                        <span className="font-medium text-white">
                            &copy; {new Date().getFullYear()} First Pacific Bank, N.A. Member FDIC. Equal Housing Lender. NMLS ID: 994821.
                        </span>
                    </div>
                    <div className="flex items-center gap-4">
                        <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X (Twitter)" className="text-white/80 hover:text-white transition-colors" title="X (Twitter)"><XSocialIcon className="w-4 h-4"/></a>
                        <a href="https://www.linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="text-white/80 hover:text-white transition-colors" title="LinkedIn"><LinkedInIcon className="w-4 h-4"/></a>
                        <a href="https://www.instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-white/80 hover:text-white transition-colors" title="Instagram"><InstagramIcon className="w-4 h-4"/></a>
                    </div>
                </div>
            </div>
        </footer>
    );
};
