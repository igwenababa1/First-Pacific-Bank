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
  lightOnly?: boolean;
}

export const CitizenshipSelector: React.FC<CitizenshipSelectorProps> = ({
  selectedCountryCodeOrName,
  value,
  onSelect,
  onChange,
  id,
  className,
  disabled = false,
  compact = false,
  lightOnly = false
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
        id={id}
        className={
          className ||
          (lightOnly
            ? `w-full bg-[#FFFFFF] border border-[#9CA3AF] text-[#111827] px-3.5 py-2.5 rounded-md focus:ring-2 focus:ring-[#012169] focus:border-[#012169] outline-none transition-colors flex items-center justify-between group hover:border-[#012169] text-left ${
                disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              }`
            : `w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white p-4 rounded-2xl focus:ring-2 focus:ring-primary outline-none transition-all flex items-center justify-between group hover:border-primary/50 text-left ${
                disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              }`)
        }
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`relative shrink-0 w-8 h-6 rounded-md overflow-hidden shadow-xs flex items-center justify-center ${
              lightOnly
                ? 'border border-[#D1D5DB] bg-[#F3F4F6]'
                : 'border border-slate-300 dark:border-slate-700 bg-slate-100'
            }`}
          >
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
              <span
                className={`font-semibold text-sm tracking-tight truncate ${
                  lightOnly ? 'text-[#111827]' : 'text-zinc-950 dark:text-white font-bold'
                }`}
              >
                {currentCountry.name}
              </span>
              <span
                className={`text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                  lightOnly
                    ? 'bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]'
                    : 'bg-slate-200 dark:bg-slate-700 text-zinc-800 dark:text-slate-200 font-black'
                }`}
              >
                {currentCountry.code}
              </span>
            </div>
            {!compact && (
              <p
                className={`text-[10px] truncate flex items-center gap-1.5 mt-0.5 ${
                  lightOnly ? 'text-[#4B5563]' : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                <span
                  className={`font-medium ${
                    lightOnly ? 'text-[#15803D]' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {currentCountry.acceptedGovernmentIds.length} Official Bank KYC IDs Accepted
                </span>
                <span>•</span>
                <span>{currentCountry.region}</span>
              </p>
            )}
          </div>
        </div>

        <div
          className={`flex items-center gap-2 pl-3 shrink-0 transition-colors ${
            lightOnly
              ? 'text-[#6B7280] group-hover:text-[#012169]'
              : 'text-zinc-400 group-hover:text-primary'
          }`}
        >
          <ChevronDown className="w-5 h-5 transition-transform group-hover:translate-y-0.5" />
        </div>
      </button>

      {/* Modal / Search Dialog */}
      {isOpen && (
        <div
          data-keep-light={lightOnly ? 'true' : undefined}
          data-native-theme={lightOnly ? 'true' : undefined}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fade-in"
          onClick={() => setIsOpen(false)}
        >
          <div
            className={
              lightOnly
                ? 'bg-[#FFFFFF] border border-[#D1D5DB] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-scale-up text-[#111827]'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-scale-up'
            }
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              className={`p-5 border-b flex items-center justify-between shrink-0 ${
                lightOnly
                  ? 'border-[#E5E7EB] bg-[#F3F4F6]'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    lightOnly
                      ? 'bg-[#FFFFFF] border border-[#D1D5DB] text-[#012169]'
                      : 'bg-primary/10 text-primary shadow-sm'
                  }`}
                >
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    className={`text-lg font-bold tracking-tight ${
                      lightOnly ? 'text-[#012169]' : 'text-zinc-950 dark:text-white font-black uppercase'
                    }`}
                  >
                    Select Country of Citizenship
                  </h3>
                  <p className={`text-xs ${lightOnly ? 'text-[#4B5563]' : 'text-zinc-500 dark:text-slate-400'}`}>
                    Real-time global banking requirements &amp; officially accepted government IDs.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  lightOnly
                    ? 'text-[#4B5563] hover:text-[#111827] hover:bg-[#E5E7EB]'
                    : 'text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
                aria-label="Close citizenship selector"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input Box */}
            <div
              className={`p-4 border-b shrink-0 space-y-3 ${
                lightOnly
                  ? 'border-[#E5E7EB] bg-[#FFFFFF]'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="relative">
                <SearchIcon
                  className={`w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 ${
                    lightOnly ? 'text-[#6B7280]' : 'text-zinc-400'
                  }`}
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 240+ countries by name, code (US, GB, DE), demonym..."
                  className={
                    lightOnly
                      ? 'w-full bg-[#FFFFFF] border border-[#9CA3AF] text-[#111827] placeholder-[#6B7280] p-3 pl-12 pr-10 rounded-lg focus:ring-2 focus:ring-[#012169] focus:border-[#012169] outline-none text-sm font-medium transition-colors'
                      : 'w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-zinc-950 dark:text-white p-3.5 pl-12 pr-10 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm font-semibold transition-all shadow-inner'
                  }
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={`absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer ${
                      lightOnly
                        ? 'text-[#6B7280] hover:text-[#111827]'
                        : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'
                    }`}
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Quick Select Popular Nations */}
              {!searchQuery && (
                <div className="space-y-1.5 pt-1">
                  <span
                    className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                      lightOnly ? 'text-[#6B7280]' : 'text-zinc-400 font-black'
                    }`}
                  >
                    Quick Pick Major Banking Jurisdictions:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {popularCountries.map((pop) => (
                      <button
                        key={pop.code}
                        type="button"
                        onClick={() => handleSelectCountry(pop)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                          currentCountry.code === pop.code
                            ? lightOnly
                              ? 'bg-[#012169] text-[#FFFFFF] border-[#012169]'
                              : 'bg-primary text-white border-primary shadow-sm'
                            : lightOnly
                              ? 'bg-[#F3F4F6] text-[#1F2937] border-[#D1D5DB] hover:border-[#012169]'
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
                    className={`px-3 py-1 rounded-full whitespace-nowrap font-semibold text-xs transition-colors cursor-pointer ${
                      selectedRegion === region
                        ? lightOnly
                          ? 'bg-[#012169] text-[#FFFFFF]'
                          : 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-sm'
                        : lightOnly
                          ? 'bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-zinc-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {region}
                  </button>
                ))}
              </div>
            </div>

            {/* Countries List */}
            <div
              className={`flex-1 overflow-y-auto divide-y p-2 ${
                lightOnly ? 'divide-[#E5E7EB] bg-[#FFFFFF]' : 'divide-slate-100 dark:divide-white/5'
              }`}
            >
              {filteredCountries.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <div
                    className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center ${
                      lightOnly
                        ? 'bg-[#F3F4F6] text-[#6B7280]'
                        : 'bg-slate-100 dark:bg-slate-800 text-zinc-400'
                    }`}
                  >
                    <Globe className="w-6 h-6" />
                  </div>
                  <p className={`text-sm font-bold ${lightOnly ? 'text-[#111827]' : 'text-zinc-950 dark:text-white'}`}>
                    No matching global country found
                  </p>
                  <p className={`text-xs max-w-sm mx-auto ${lightOnly ? 'text-[#4B5563]' : 'text-zinc-500'}`}>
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
                      className={`w-full flex items-center justify-between p-3.5 rounded-xl text-left transition-colors group cursor-pointer ${
                        isSelected
                          ? lightOnly
                            ? 'bg-[#F3F4F6] text-[#012169] font-semibold'
                            : 'bg-primary/10 text-primary font-bold'
                          : lightOnly
                            ? 'hover:bg-[#F3F4F6] text-[#111827]'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-zinc-900 dark:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {/* Real-time Country Flag */}
                        <div
                          className={`relative shrink-0 w-9 h-6 rounded-md overflow-hidden shadow-xs flex items-center justify-center ${
                            lightOnly
                              ? 'border border-[#D1D5DB] bg-[#F3F4F6]'
                              : 'border border-slate-300 dark:border-slate-700 bg-slate-100'
                          }`}
                        >
                          <img
                            src={getFlagUrl(country.code)}
                            alt={`${country.name} Flag`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-semibold text-sm tracking-tight truncate ${
                                lightOnly ? 'text-[#111827]' : 'text-zinc-950 dark:text-white font-bold'
                              }`}
                            >
                              {country.name}
                            </span>
                            <span
                              className={`text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                                lightOnly
                                  ? 'bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]'
                                  : 'bg-slate-100 dark:bg-slate-800 text-zinc-600 dark:text-slate-300 font-black'
                              }`}
                            >
                              {country.code}
                            </span>
                            <span className={`text-[10px] font-mono ${lightOnly ? 'text-[#6B7280]' : 'text-zinc-400'}`}>
                              {country.currency} ({country.symbol})
                            </span>
                          </div>

                          <div
                            className={`flex items-center gap-2 mt-0.5 text-[11px] ${
                              lightOnly ? 'text-[#4B5563]' : 'text-zinc-500 dark:text-slate-400'
                            }`}
                          >
                            <span className="truncate flex items-center gap-1">
                              <Landmark className={`w-3 h-3 shrink-0 ${lightOnly ? 'text-[#012169]' : 'text-primary'}`} />
                              <span className="truncate">{country.bankingAuthority}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 pl-3">
                        <div className="text-right hidden sm:block">
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                              lightOnly
                                ? 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]'
                                : 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/20'
                            }`}
                          >
                            {country.acceptedGovernmentIds.length} IDs
                          </span>
                          <p className={`text-[9px] font-mono mt-0.5 ${lightOnly ? 'text-[#6B7280]' : 'text-zinc-400'}`}>
                            {country.taxIdentifier.shortCode} compliant
                          </p>
                        </div>
                        {isSelected && (
                          <CheckCircleIcon className={`w-5 h-5 shrink-0 ${lightOnly ? 'text-[#012169]' : 'text-primary'}`} />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div
              className={`p-3.5 border-t shrink-0 flex items-center justify-between text-[11px] ${
                lightOnly
                  ? 'border-[#E5E7EB] bg-[#F3F4F6] text-[#4B5563]'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-zinc-500 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <ShieldCheck className={`w-4 h-4 ${lightOnly ? 'text-[#15803D]' : 'text-emerald-500'}`} />
                <span className="font-medium">
                  FATF &amp; Basel Committee Tier-1 Banking Compliance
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
