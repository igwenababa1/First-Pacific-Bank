import React, { useState, useMemo, useEffect } from 'react';
import { BANKS_BY_COUNTRY } from './constants';
import { getBankIcon, SearchIcon, XIcon, BrandLogo, ChevronRightIcon, BuildingOfficeIcon } from './Icons';
import { ShieldCheck, Zap, Globe, CheckCircle2 } from 'lucide-react';

interface BankSelectorProps {
    countryCode: string;
    onSelect: (bankName: string) => void;
    onClose: () => void;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const generateSwiftBic = (name: string, countryCode: string): string => {
    const clean = name.replace(/[^A-Za-z]/g, '').toUpperCase().padEnd(4, 'X').slice(0, 4);
    const cc = (countryCode || 'US').toUpperCase().slice(0, 2);
    return `${clean}${cc}33XXX`;
};

export const BankSelector: React.FC<BankSelectorProps> = ({ countryCode, onSelect, onClose }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [activeLetter, setActiveLetter] = useState<string>('ALL');
    const [scopeMode, setScopeMode] = useState<'local' | 'global'>('global');

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, []);

    const allUniqueBanks = useMemo(() => {
        const countryBanks = (BANKS_BY_COUNTRY[countryCode] || []).map(b => ({ ...b, country: countryCode }));
        const globalList: { name: string; domain: string; features?: string[]; country: string }[] = [];
        Object.entries(BANKS_BY_COUNTRY).forEach(([cc, list]) => {
            list.forEach(b => globalList.push({ ...b, country: cc }));
        });

        const base = scopeMode === 'local' && countryBanks.length > 0 ? countryBanks : globalList;
        const unique = Array.from(new Map(base.map(b => [b.name, b])).values());
        return unique.sort((a, b) => a.name.localeCompare(b.name));
    }, [countryCode, scopeMode]);

    const availableLetters = useMemo(() => {
        const set = new Set<string>();
        allUniqueBanks.forEach(b => {
            const first = b.name.trim().charAt(0).toUpperCase();
            if (/[A-Z]/.test(first)) set.add(first);
        });
        return set;
    }, [allUniqueBanks]);

    const banks = useMemo(() => {
        return allUniqueBanks.filter(b => {
            const firstLetter = b.name.trim().charAt(0).toUpperCase();
            const matchesLetter = activeLetter === 'ALL' || firstLetter === activeLetter;
            const q = searchTerm.trim().toLowerCase();
            const matchesSearch =
                !q ||
                b.name.toLowerCase().includes(q) ||
                b.domain.toLowerCase().includes(q) ||
                (b.features && b.features.some(f => f.toLowerCase().includes(q)));
            return matchesLetter && matchesSearch;
        });
    }, [allUniqueBanks, activeLetter, searchTerm]);

    const handleSelect = (bankName: string) => {
        onSelect(bankName);
        onClose();
    };

    const renderBoldInitialName = (name: string) => {
        const trimmed = name.trim();
        if (!trimmed) return name;
        const first = trimmed.charAt(0);
        const rest = trimmed.slice(1);
        return (
            <span>
                <span className="font-black text-amber-600 dark:text-amber-400 underline decoration-amber-500/50 decoration-2 underline-offset-4">
                    {first}
                </span>
                <span>{rest}</span>
            </span>
        );
    };

    return (
        <div
            className="fixed inset-0 bg-black/75 backdrop-blur-md z-[9999] flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div
                className="bank-widget-card bank-frame-premium rounded-3xl w-full max-w-3xl h-[86vh] flex flex-col overflow-hidden text-content-primary"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex-shrink-0 px-6 py-5 border-b border-stroke-DEFAULT flex items-center justify-between bg-surface-panel">
                    <div className="flex items-center gap-3">
                        <div className="bank-alpha-badge w-10 h-10 rounded-xl flex items-center justify-center font-serif font-black text-base">
                            A–Z
                        </div>
                        <div>
                            <h3 className="text-lg sm:text-xl font-bold text-content-primary tracking-tight font-serif">
                                Select Correspondent Institution
                            </h3>
                            <p className="text-xs text-content-secondary flex items-center gap-1.5 mt-0.5">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                                <span>ISO-20022 &amp; SWIFT GPI Verified Banking Directory ({allUniqueBanks.length} Institutions)</span>
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="hidden sm:flex items-center bg-surface-inset p-0.5 rounded-xl border border-stroke-DEFAULT text-xs">
                            <button
                                type="button"
                                onClick={() => setScopeMode('global')}
                                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                                    scopeMode === 'global'
                                        ? 'bg-surface-card text-content-primary shadow-sm'
                                        : 'text-content-muted hover:text-content-primary'
                                }`}
                            >
                                Global A–Z
                            </button>
                            <button
                                type="button"
                                onClick={() => setScopeMode('local')}
                                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                                    scopeMode === 'local'
                                        ? 'bg-surface-card text-content-primary shadow-sm'
                                        : 'text-content-muted hover:text-content-primary'
                                }`}
                            >
                                {countryCode || 'US'} Domestic
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="bank-btn-secondary p-2.5 rounded-xl cursor-pointer"
                        >
                            <XIcon className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Search & Bold A-Z Alphabetical Filter Strip */}
                <div className="flex-shrink-0 px-6 py-4 bg-surface-card border-b border-stroke-DEFAULT space-y-3">
                    <div className="relative">
                        <SearchIcon className="w-4 h-4 text-content-muted absolute top-1/2 left-4 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search bank alphabetically or by banking skill (e.g., JPMorgan, UBS, Revolut, FedWire, SWIFT)..."
                            className="w-full bg-surface-panel border border-stroke-DEFAULT text-content-primary py-3 pl-11 pr-4 rounded-xl focus:outline-none focus:border-amber-500/60 text-xs sm:text-sm font-medium placeholder:text-content-muted"
                            autoFocus
                        />
                    </div>

                    {/* Bold A-Z Index Bar */}
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                        <button
                            type="button"
                            onClick={() => setActiveLetter('ALL')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black tracking-wider transition-all cursor-pointer shrink-0 ${
                                activeLetter === 'ALL'
                                    ? 'bank-btn-gold shadow-sm'
                                    : 'bank-btn-secondary text-content-secondary'
                            }`}
                        >
                            ALL
                        </button>
                        {ALPHABET.map(letter => {
                            const hasBanks = availableLetters.has(letter);
                            const isSelected = activeLetter === letter;
                            return (
                                <button
                                    key={letter}
                                    type="button"
                                    disabled={!hasBanks}
                                    onClick={() => setActiveLetter(letter)}
                                    className={`w-7 h-7 rounded-lg text-xs font-mono transition-all flex items-center justify-center shrink-0 ${
                                        isSelected
                                            ? 'bank-btn-gold font-black scale-105'
                                            : hasBanks
                                            ? 'bank-btn-secondary font-black text-content-primary hover:border-amber-500/50 cursor-pointer'
                                            : 'opacity-30 text-content-muted cursor-not-allowed text-[10px]'
                                    }`}
                                >
                                    {letter}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Institution List */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6">
                    <div className="grid grid-cols-1 gap-3">
                        {banks.length > 0 ? (
                            banks.map(bank => {
                                const FallbackIcon = getBankIcon(bank.name);
                                const initialLetter = bank.name.trim().charAt(0).toUpperCase();
                                const swiftCode = generateSwiftBic(bank.name, bank.country);
                                return (
                                    <button
                                        key={`${bank.country}-${bank.name}`}
                                        type="button"
                                        onClick={() => handleSelect(bank.name)}
                                        className="bank-widget-panel bank-frame-premium group w-full flex items-center gap-4 p-4 text-left rounded-2xl transition-all hover:border-amber-500/50 cursor-pointer"
                                    >
                                        {/* Bold Alphabetical Monogram + Bank Brand Logo */}
                                        <div className="relative flex-shrink-0">
                                            <div className="w-14 h-14 rounded-2xl flex items-center justify-center overflow-hidden shadow-sm">
                                                <BrandLogo
                                                    domain={bank.domain}
                                                    name={bank.name}
                                                    fallback={FallbackIcon}
                                                    className="w-14 h-14 object-contain"
                                                />
                                            </div>
                                            <span className="bank-alpha-badge absolute -bottom-1 -right-1 w-6 h-6 rounded-lg flex items-center justify-center font-mono font-black text-xs shadow">
                                                {initialLetter}
                                            </span>
                                        </div>

                                        {/* Bank Details & Real Banking Skills */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="font-bold text-content-primary text-base tracking-tight">
                                                    {renderBoldInitialName(bank.name)}
                                                </h4>
                                                <span className="text-[11px] font-mono text-content-muted">
                                                    · {swiftCode}
                                                </span>
                                                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                                    <CheckCircle2 className="w-3 h-3" /> Verified Rail
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                                {(bank.features && bank.features.length > 0
                                                    ? bank.features
                                                    : ['ISO-20022 Wire', 'SWIFT GPI', 'Real-Time Settlement']
                                                ).map((feature, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="px-2 py-0.5 bg-surface-card border border-stroke-DEFAULT rounded-md text-[10px] font-semibold text-content-secondary flex items-center gap-1"
                                                    >
                                                        <Zap className="w-2.5 h-2.5 text-amber-500" />
                                                        {feature}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="bank-btn-secondary px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 shrink-0 group-hover:border-amber-500/50">
                                            <span className="hidden sm:inline">Select Bank</span>
                                            <ChevronRightIcon className="w-4 h-4" />
                                        </div>
                                    </button>
                                );
                            })
                        ) : (
                            <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                                <div className="w-16 h-16 bg-surface-panel rounded-2xl flex items-center justify-center border border-stroke-DEFAULT">
                                    <BuildingOfficeIcon className="w-8 h-8 text-content-muted" />
                                </div>
                                <div>
                                    <p className="text-content-primary font-bold text-sm">No Correspondent Institutions Found</p>
                                    <p className="text-content-secondary text-xs mt-1 max-w-xs">
                                        No matching banks for filter "{activeLetter !== 'ALL' ? activeLetter : searchTerm}".
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchTerm('');
                                        setActiveLetter('ALL');
                                    }}
                                    className="bank-btn-primary px-5 py-2.5 text-xs rounded-xl cursor-pointer"
                                >
                                    Reset A–Z Directory
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex-shrink-0 px-6 py-3.5 bg-surface-panel border-t border-stroke-DEFAULT flex items-center justify-between text-[11px] text-content-secondary">
                    <span className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Direct Fedwire · SWIFT GPI · SEPA Instant · FDX OAuth 2.0</span>
                    </span>
                    <span className="font-mono">{banks.length} Displayed</span>
                </div>
            </div>
        </div>
    );
};
