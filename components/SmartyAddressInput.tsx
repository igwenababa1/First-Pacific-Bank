import React, { useState, useEffect, useRef } from 'react';
import { MapPin, CheckCircle2 } from 'lucide-react';
import {
  CountryInput,
  normalizeCountry,
  searchAddresses,
  AddressSuggestion,
} from '../utils/addressLookup';

export interface AddressDetails {
  street: string;
  city: string;
  state: string;
  zip: string;
  countryIso3: string;
  countryName?: string;
}

interface SmartyAddressInputProps {
  label?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddressSelect: (details: AddressDetails) => void;
  countryIso3?: CountryInput;
  placeholder?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  valid?: boolean;
  onBlur?: () => void;
  autoComplete?: string;
  lightOnly?: boolean;
}

// Curated global institutional & metropolitan address catalog for instant offline/rate-limit autocomplete fallback
const CURATED_ADDRESS_SUGGESTIONS: Array<AddressDetails & { addressText: string }> = [
  { addressText: '350 Fifth Avenue, New York, NY 10118, United States', street: '350 Fifth Avenue', city: 'New York', state: 'NY', zip: '10118', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '11 Wall Street, New York, NY 10005, United States', street: '11 Wall Street', city: 'New York', state: 'NY', zip: '10005', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '383 Madison Avenue, New York, NY 10179, United States', street: '383 Madison Avenue', city: 'New York', state: 'NY', zip: '10179', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '550 California Street, San Francisco, CA 94104, United States', street: '550 California Street', city: 'San Francisco', state: 'CA', zip: '94104', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '101 California Street, San Francisco, CA 94111, United States', street: '101 California Street', city: 'San Francisco', state: 'CA', zip: '94111', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '450 Sutter Street, San Francisco, CA 94108, United States', street: '450 Sutter Street', city: 'San Francisco', state: 'CA', zip: '94108', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '1450 Brickell Avenue, Miami, FL 33131, United States', street: '1450 Brickell Avenue', city: 'Miami', state: 'FL', zip: '33131', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '233 South Wacker Drive, Chicago, IL 60606, United States', street: '233 South Wacker Drive', city: 'Chicago', state: 'IL', zip: '60606', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '400 North Beverly Drive, Beverly Hills, CA 90210, United States', street: '400 North Beverly Drive', city: 'Beverly Hills', state: 'CA', zip: '90210', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '200 Clarendon Street, Boston, MA 02116, United States', street: '200 Clarendon Street', city: 'Boston', state: 'MA', zip: '02116', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '1000 Louisiana Street, Houston, TX 77002, United States', street: '1000 Louisiana Street', city: 'Houston', state: 'TX', zip: '77002', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '400 Fifth Avenue North, Seattle, WA 98109, United States', street: '400 Fifth Avenue North', city: 'Seattle', state: 'WA', zip: '98109', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '1 Canada Square, Canary Wharf, London E14 5AB, United Kingdom', street: '1 Canada Square, Canary Wharf', city: 'London', state: 'Greater London', zip: 'E14 5AB', countryIso3: 'GBR', countryName: 'United Kingdom' },
  { addressText: '25 Bank Street, Canary Wharf, London E14 5JP, United Kingdom', street: '25 Bank Street, Canary Wharf', city: 'London', state: 'Greater London', zip: 'E14 5JP', countryIso3: 'GBR', countryName: 'United Kingdom' },
  { addressText: '100 King Street West, Toronto, ON M5X 1A9, Canada', street: '100 King Street West', city: 'Toronto', state: 'ON', zip: 'M5X 1A9', countryIso3: 'CAN', countryName: 'Canada' },
  { addressText: '10 Marina Boulevard, Marina Bay, Singapore 018983, Singapore', street: '10 Marina Boulevard', city: 'Singapore', state: 'Central Singapore', zip: '018983', countryIso3: 'SGP', countryName: 'Singapore' },
  { addressText: 'Bahnhofstrasse 45, Zurich 8001, Switzerland', street: 'Bahnhofstrasse 45', city: 'Zurich', state: 'ZH', zip: '8001', countryIso3: 'CHE', countryName: 'Switzerland' },
  { addressText: 'Gate Village Building 8, DIFC, Dubai 506773, United Arab Emirates', street: 'Gate Village Building 8, DIFC', city: 'Dubai', state: 'Dubai', zip: '506773', countryIso3: 'ARE', countryName: 'United Arab Emirates' },
  { addressText: '126 Phillip Street, Sydney, NSW 2000, Australia', street: '126 Phillip Street', city: 'Sydney', state: 'NSW', zip: '2000', countryIso3: 'AUS', countryName: 'Australia' },
  { addressText: 'Taunusanlage 12, Frankfurt am Main 60325, Germany', street: 'Taunusanlage 12', city: 'Frankfurt am Main', state: 'HE', zip: '60325', countryIso3: 'DEU', countryName: 'Germany' }
];

export const SmartyAddressInput: React.FC<SmartyAddressInputProps> = ({
  label = "Street Address",
  value,
  onChange,
  onAddressSelect,
  countryIso3 = "USA",
  placeholder = "Start typing street, city, or postal code...",
  error,
  required,
  name = "addressStreet",
  disabled = false,
  valid = false,
  onBlur,
  autoComplete = "street-address",
  lightOnly = false
}) => {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const normalizedCountry = normalizeCountry(countryIso3);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const getLocalMatches = (searchText: string): AddressSuggestion[] => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    const prioritized = CURATED_ADDRESS_SUGGESTIONS.filter(item =>
      item.addressText.toLowerCase().includes(q) ||
      item.city.toLowerCase().includes(q) ||
      item.zip.toLowerCase().includes(q) ||
      item.state.toLowerCase().includes(q)
    );
    prioritized.sort((a, b) => {
      const aMatch = a.countryIso3 === normalizedCountry.iso3 ? 0 : 1;
      const bMatch = b.countryIso3 === normalizedCountry.iso3 ? 0 : 1;
      return aMatch - bMatch;
    });
    return prioritized.slice(0, 5).map((item, idx) => {
      const nc = normalizeCountry(item.countryIso3);
      return {
        addressId: `local_${idx}_${item.zip}`,
        addressText: item.addressText,
        street: item.street,
        locality: item.city,
        administrativeArea: item.state,
        administrativeAreaShort: item.state,
        postalCode: item.zip,
        countryIso2: nc.iso2,
        countryIso3: item.countryIso3,
        countryName: item.countryName || nc.name,
        entries: 0,
        source: 'Directory',
      };
    });
  };

  const fetchSuggestions = async (searchText: string) => {
    const clean = searchText.trim();
    if (clean.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    const localMatches = getLocalMatches(clean);
    if (localMatches.length > 0) {
      setSuggestions(localMatches);
      setIsOpen(true);
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    try {
      const remoteResults = await searchAddresses(clean, normalizedCountry.iso2, controller.signal);
      if (controller.signal.aborted) return;

      const seen = new Set<string>();
      const merged: AddressSuggestion[] = [];
      for (const item of [...remoteResults, ...localMatches]) {
        const key = item.addressText.toLowerCase().trim();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        merged.push(item);
      }

      if (merged.length > 0) {
        setSuggestions(merged.slice(0, 7));
        setIsOpen(true);
        setActiveIndex(-1);
      } else {
        setSuggestions([]);
        setIsOpen(false);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e);
    const val = e.target.value;

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (val.trim().length >= 2) {
      debounceRef.current = setTimeout(() => {
        fetchSuggestions(val);
      }, 260);
    } else {
      if (abortRef.current) abortRef.current.abort();
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
    }
  };

  const finalizeAddress = (detail: AddressSuggestion) => {
    setIsOpen(false);
    setSuggestions([]);
    setActiveIndex(-1);

    const streetVal = detail.street || detail.locality || detail.addressText || '';
    const syntheticEvent = {
      target: {
        name,
        value: streetVal
      }
    } as React.ChangeEvent<HTMLInputElement>;
    onChange(syntheticEvent);

    onAddressSelect({
      street: streetVal,
      city: detail.locality || '',
      state: detail.administrativeAreaShort || detail.administrativeArea || '',
      zip: detail.postalCode || '',
      countryIso3: detail.countryIso3 || normalizedCountry.iso3,
      countryName: detail.countryName || normalizedCountry.name
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      finalizeAddress(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {label && (
        <label className={`block text-[10px] font-black mb-1.5 uppercase tracking-widest pl-1 ${lightOnly ? 'text-[#1F2937]' : 'text-slate-800 dark:text-slate-200'}`}>
          {label} {required && <span className="text-[#C41230]">*</span>}
        </label>
      )}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <MapPin className={`w-4 h-4 ${lightOnly ? 'text-[#6B7280]' : 'text-slate-500 dark:text-slate-400'}`} />
        </div>
        <input
          type="text"
          name={name}
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onBlur={onBlur}
          onFocus={() => {
            if (value.trim().length >= 2 && suggestions.length > 0) setIsOpen(true);
          }}
          disabled={disabled}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          className={
            lightOnly
              ? `w-full bg-[#FFFFFF] border ${
                  error
                    ? 'border-[#DC2626] focus:ring-[#DC2626]/20'
                    : valid
                      ? 'border-[#15803D] focus:ring-[#15803D]/20'
                      : 'border-[#9CA3AF] focus:border-[#012169] focus:ring-[#012169]/20'
                } rounded-md pl-10 pr-10 py-2.5 text-sm font-normal text-[#111827] placeholder-[#6B7280] focus:outline-none focus:ring-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed`
              : `w-full bg-slate-100 dark:bg-slate-800 border ${
                  error
                    ? 'border-rose-500 focus:ring-rose-500/30'
                    : valid
                      ? 'border-emerald-500/60 focus:ring-emerald-500/30'
                      : 'border-slate-200 dark:border-white/10 focus:ring-primary/50'
                } rounded-2xl pl-10 pr-10 py-3.5 text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed`
          }
        />
        {isLoading ? (
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
            <div className="w-4 h-4 border-2 border-[#012169] dark:border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : valid && !error ? (
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
            <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-emerald-400" />
          </div>
        ) : null}
      </div>
      {error && <p className="mt-1.5 text-[11px] font-bold text-[#B91C1C] dark:text-rose-400 pl-1">{error}</p>}

      {isOpen && suggestions.length > 0 && !disabled && (
        <ul
          role="listbox"
          className={`absolute z-50 w-full mt-2 border rounded-lg shadow-xl max-h-64 overflow-y-auto ${lightOnly ? 'bg-[#FFFFFF] border-[#D1D5DB]' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'}`}
        >
          {suggestions.map((s, idx) => (
            <li
              key={s.addressId || idx}
              role="option"
              aria-selected={idx === activeIndex}
              onMouseDown={(e) => {
                e.preventDefault();
                finalizeAddress(s);
              }}
              onMouseEnter={() => setActiveIndex(idx)}
              className={`px-4 py-3 cursor-pointer flex items-center justify-between gap-3 border-b last:border-0 transition-colors ${
                lightOnly
                  ? `${idx === activeIndex ? 'bg-[#EFF6FF]' : 'hover:bg-[#F3F4F6]'} border-[#E5E7EB]`
                  : `${idx === activeIndex ? 'bg-slate-100 dark:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800'} border-slate-100 dark:border-slate-800`
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <MapPin className={`w-4 h-4 shrink-0 ${lightOnly ? 'text-[#012169]' : 'text-primary'}`} />
                <div className="min-w-0">
                  <span className={`text-xs sm:text-sm font-semibold block truncate ${lightOnly ? 'text-[#111827]' : 'text-slate-900 dark:text-white'}`}>
                    {s.addressText || s.street}
                  </span>
                  {(s.locality || s.administrativeAreaShort || s.postalCode) && (
                    <span className={`text-[11px] font-mono block truncate ${lightOnly ? 'text-[#4B5563]' : 'text-slate-500 dark:text-slate-400'}`}>
                      {[s.locality, s.administrativeAreaShort, s.postalCode].filter(Boolean).join(', ')}
                    </span>
                  )}
                </div>
              </div>
              {s.source && (
                <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-md whitespace-nowrap">
                  {s.source}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
