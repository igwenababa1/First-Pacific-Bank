
import React, { useState, useMemo, useEffect } from 'react';
import { CURRENCIES_LIST } from './constants';
import { SearchIcon, XIcon, CheckCircleIcon } from './Icons';
import { getFlagUrl } from '../utils/flags';

interface CurrencySelectorProps {
    selectedCurrency: string;
    onSelect: (currency: string) => void;
    label: string;
    className?: string;
}

export const CurrencySelector: React.FC<CurrencySelectorProps> = ({ selectedCurrency, onSelect, label, className }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const selectedCurrencyInfo = CURRENCIES_LIST.find(c => c.code === selectedCurrency);

    // Lock body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isOpen]);

    const filteredCurrencies = useMemo(() => {
        return CURRENCIES_LIST.filter(c =>
            c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm]);

    const handleSelect = (currencyCode: string) => {
        onSelect(currencyCode);
        setIsOpen(false);
        setSearchTerm('');
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-full transition-all duration-200 hover:bg-slate-100 dark:hover:bg-slate-800 ${className}`}
                aria-label={label}
                title={label}
            >
                {selectedCurrencyInfo ? (
                    <>
                        <img
                            src={getFlagUrl(selectedCurrencyInfo.countryCode)}
                            alt={`${selectedCurrencyInfo.name} flag`}
                            className="w-4 h-4 rounded-full object-cover shadow-sm"
                        />
                        <span className="font-bold text-xs tracking-wider text-slate-900 dark:text-white">{selectedCurrencyInfo.code}</span>
                        <span className="text-[9px] text-slate-500 dark:text-slate-400">▼</span>
                    </>
                ) : (
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{selectedCurrency}</span>
                )}
            </button>

            {isOpen && (
                 <div 
                    className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[100] flex items-center justify-center animate-fade-in p-4"
                    onClick={() => setIsOpen(false)}
                >
                    <div 
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md h-[80vh] flex flex-col animate-fade-in-up overflow-hidden"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex-shrink-0 p-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Select Currency</h3>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors"
                                aria-label="Close currency selector"
                            >
                                <XIcon className="w-5 h-5"/>
                            </button>
                        </div>
                         <div className="flex-shrink-0 p-4 border-b border-slate-200 dark:border-white/10 relative bg-white dark:bg-slate-900">
                            <SearchIcon className="w-5 h-5 text-slate-400 absolute top-1/2 left-7 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search currency (e.g. EUR, JPY)..."
                                className="w-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 p-3 pl-10 rounded-xl shadow-inner border border-slate-200 dark:border-white/10 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                autoFocus
                            />
                        </div>
                        <ul className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                            {filteredCurrencies.map(c => {
                                const isSelected = selectedCurrency === c.code;
                                return (
                                    <li key={c.code}>
                                        <button
                                            onClick={() => handleSelect(c.code)}
                                            className={`w-full flex items-center justify-between p-3 rounded-xl transition-all group ${isSelected ? 'bg-emerald-500/15 border border-emerald-500/40' : 'hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'}`}
                                        >
                                            <div className="flex items-center space-x-4">
                                                <img src={getFlagUrl(c.countryCode)} alt={c.name} className="w-8 h-8 rounded-full shadow-md object-cover group-hover:scale-110 transition-transform" />
                                                <div className="text-left">
                                                    <div className="flex items-center gap-2">
                                                        <p className={`font-bold font-mono ${isSelected ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-900 dark:text-white'}`}>{c.code}</p>
                                                        <span className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 rounded">{c.symbol}</span>
                                                    </div>
                                                    <p className="text-xs text-slate-600 dark:text-slate-400">{c.name}</p>
                                                </div>
                                            </div>
                                            {isSelected && <CheckCircleIcon className="w-5 h-5 text-primary" />}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>
            )}
            <style>{`
                @keyframes fade-in { 0% { opacity: 0; } 100% { opacity: 1; } }
                .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }
                @keyframes fade-in-up {
                  0% { opacity: 0; transform: translateY(20px) scale(0.95); }
                  100% { opacity: 1; transform: translateY(0) scale(1); }
                }
                .animate-fade-in-up { animation: fade-in-up 0.3s ease-out forwards; }
            `}</style>
        </>
    );
};
