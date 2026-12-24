import React, { useState, useMemo, useEffect, useRef } from 'react';
import { GlobalBankingCountry, GLOBAL_BANKING_COUNTRIES, ALL_COUNTRIES_LIST, getGlobalBankingCountry } from '../services/globalBankingKycData';
import { getFlagUrl } from '../utils/flags';
import { SearchIcon, XIcon, CheckCircleIcon } from './Icons';
import { Globe, ShieldCheck, Landmark, ChevronDown } from 'lucide-react';

interface CitizenshipSelectorProps {
  selectedCountryCodeOrName?: string;
  value?: string;
  onSelect?: (country: GlobalBankingCountry) => void;
  onChange?: (country: GlobalBankingCountry) => void;
  id?: string;
  className?: string;
  disabled?: boolean;
  compact?: boolean;
}

export const CitizenshipSelector: React.FC<CitizenshipSelectorProps> = ({
  selectedCountryCodeOrName,
  value,
  onSelect,
  onChange,
  id,
  className,
  disabled = false,
  compact = false
}) => {
  const activeCodeOrName = selectedCountryCodeOrName || value || 'US';
  const handleSelect = onSelect || onChange || (() => {});
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Resolved selected country
  const currentCountry = useMemo(() => {
    return getGlobalBankingCountry(activeCodeOrName);
  }, [activeCodeOrName]);

  // Combined full list
  const fullList: GlobalBankingCountry[] = useMemo(() => {
    // Start with rich predefined list
    const predefinedCodes = new Set(GLOBAL_BANKING_COUNTRIES.map(c => c.code));
    const list: GlobalBankingCountry[] = [...GLOBAL_BANKING_COUNTRIES];

    // Append remaining world countries from ALL_COUNTRIES_LIST
    ALL_COUNTRIES_LIST.forEach(fallback => {
      if (!predefinedCodes.has(fallback.code)) {
        list.push(getGlobalBankingCountry(fallback.code));
      }
    });

    return list;
  }, []);

  // Filtered countries
  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fullList.filter(c => {
      const matchesSearch = 
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.demonym && c.demonym.toLowerCase().includes(q)) ||
        c.currency.toLowerCase().includes(q) ||
        (c.bankingAuthority && c.bankingAuthority.toLowerCase().includes(q));

      const matchesRegion = 
        selectedRegion === 'All' || c.region === selectedRegion;

      return matchesSearch && matchesRegion;
    });
  }, [fullList, searchQuery, selectedRegion]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      document.body.style.overflow = 'auto';
      setSearchQuery('');
      setSelectedRegion('All');
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isOpen]);

  const handleSelectCountry = (country: GlobalBankingCountry) => {
    handleSelect(country);
    setIsOpen(false);
  };

  const regions = ['All', 'North America', 'Europe', 'Asia-Pacific', 'Middle East', 'Latin America', 'Africa'];

  const popularCountries = useMemo(() => {
    return GLOBAL_BANKING_COUNTRIES.filter(c => c.isPopular).slice(0, 8);
  }, []);

  return (
    <>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(true)}
        className={
          className ||
          `w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white p-4 rounded-2xl focus:ring-2 focus:ring-primary outline-none transition-all flex items-center justify-between group hover:border-primary/50 text-left ${
            disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
          }`
        }
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0 w-8 h-6 rounded-md overflow-hidden shadow border border-slate-300 dark:border-slate-700 bg-slate-100 flex items-center justify-center">
            <img
              src={getFlagUrl(currentCountry.code)}
              alt={`${currentCountry.name} Flag`}
              className="w-full h-full object-cover"
              onError={(e) => {
                // Fallback icon if image fails
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight truncate text-zinc-950 dark:text-white">
                {currentCountry.name}
              </span>
              <span className="text-[10px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-zinc-800 dark:text-slate-200">
                {currentCountry.code}
              </span>
            </div>
            {!compact && (
              <p className="text-[10px] text-zinc-500 dark:text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  {currentCountry.acceptedGovernmentIds.length} Official Bank KYC IDs Accepted
                </span>
                <span>•</span>
                <span>{currentCountry.region}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 pl-3 shrink-0 text-zinc-400 group-hover:text-primary transition-colors">
          <ChevronDown className="w-5 h-5 transition-transform group-hover:translate-y-0.5" />
        </div>
      </button>

      {/* Modal / Search Dialog */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between shrink-0 bg-slate-50 dark:bg-slate-800/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-sm">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-zinc-950 dark:text-white uppercase tracking-tight">
                    Select Country of Citizenship
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">
                    Real-time global banking requirements & officially accepted government IDs.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                aria-label="Close citizenship selector"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input Box */}
            <div className="p-4 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 shrink-0 space-y-3">
              <div className="relative">
                <SearchIcon className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 240+ countries by name, code (US, GB, DE), demonym..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white p-3.5 pl-12 pr-10 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm font-semibold transition-all shadow-inner"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Quick Select Popular Nations */}
              {!searchQuery && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-mono font-black uppercase text-zinc-400 tracking-wider">
                    Quick Pick Major Banking Jurisdictions:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {popularCountries.map((pop) => (
                      <button
                        key={pop.code}
                        type="button"
                        onClick={() => handleSelectCountry(pop)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-all ${
                          currentCountry.code === pop.code
                            ? 'bg-primary text-white border-primary shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800 text-zinc-700 dark:text-slate-300 border-slate-200 dark:border-white/5 hover:border-primary/40'
                        }`}
                      >
                        <img
                          src={getFlagUrl(pop.code)}
                          alt={pop.name}
                          className="w-4 h-3 object-cover rounded-xs"
                        />
                        <span>{pop.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Regional Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                {regions.map((region) => (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setSelectedRegion(region)}
                    className={`px-3 py-1 rounded-full whitespace-nowrap font-bold text-xs transition-all ${
                      selectedRegion === region
                        ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-zinc-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {region}
                  </button>
                ))}
              </div>
            </div>

            {/* Countries List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5 p-2">
              {filteredCountries.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-zinc-400 mx-auto flex items-center justify-center">
                    <Globe className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-zinc-950 dark:text-white">
                    No matching global country found
                  </p>
                  <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                    Try searching by full English country name, ISO country code (e.g. &quot;CA&quot;, &quot;GB&quot;), or currency code.
                  </p>
                </div>
              ) : (
                filteredCountries.map((country) => {
                  const isSelected = currentCountry.code === country.code;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => handleSelectCountry(country)}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl text-left transition-all group ${
                        isSelected
                          ? 'bg-primary/10 text-primary font-bold'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-zinc-900 dark:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {/* Real-time Country Flag */}
                        <div className="relative shrink-0 w-9 h-6 rounded-md overflow-hidden shadow-sm border border-slate-300 dark:border-slate-700 bg-slate-100 flex items-center justify-center">
                          <img
                            src={getFlagUrl(country.code)}
                            alt={`${country.name} Flag`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm tracking-tight text-zinc-950 dark:text-white truncate">
                              {country.name}
                            </span>
                            <span className="text-[10px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-zinc-600 dark:text-slate-300">
                              {country.code}
                            </span>
                            <span className="text-[10px] font-mono text-zinc-400">
                              {country.currency} ({country.symbol})
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-zinc-500 dark:text-slate-400">
                            <span className="truncate flex items-center gap-1">
                              <Landmark className="w-3 h-3 text-primary shrink-0" />
                              <span className="truncate">{country.bankingAuthority}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 pl-3">
                        <div className="text-right hidden sm:block">
                          <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                            {country.acceptedGovernmentIds.length} IDs
                          </span>
                          <p className="text-[9px] text-zinc-400 font-mono mt-0.5">
                            {country.taxIdentifier.shortCode} compliant
                          </p>
                        </div>
                        {isSelected && (
                          <CheckCircleIcon className="w-5 h-5 text-primary shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 shrink-0 flex items-center justify-between text-[11px] text-zinc-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span className="font-medium">
                  FATF & Basel Committee Tier-1 Banking Compliance
                </span>
              </div>
              <span className="font-mono">
                {filteredCountries.length} countries available
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
