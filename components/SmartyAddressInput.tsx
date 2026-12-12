import React, { useState, useEffect, useRef } from 'react';
import { MapPin, CheckCircle2 } from 'lucide-react';

const authToken = 'rzJp4AZikSiNfIEKIOMX';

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
  countryIso3?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
  name?: string;
  disabled?: boolean;
  valid?: boolean;
  onBlur?: () => void;
  autoComplete?: string;
}

// Curated global institutional & metropolitan address catalog for instant offline/rate-limit autocomplete fallback
const CURATED_ADDRESS_SUGGESTIONS: Array<AddressDetails & { addressText: string }> = [
  { addressText: '350 Fifth Avenue, New York, NY 10118, USA', street: '350 Fifth Avenue', city: 'New York', state: 'NY', zip: '10118', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '11 Wall Street, New York, NY 10005, USA', street: '11 Wall Street', city: 'New York', state: 'NY', zip: '10005', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '383 Madison Avenue, New York, NY 10179, USA', street: '383 Madison Avenue', city: 'New York', state: 'NY', zip: '10179', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '550 California Street, San Francisco, CA 94104, USA', street: '550 California Street', city: 'San Francisco', state: 'CA', zip: '94104', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '101 California Street, San Francisco, CA 94111, USA', street: '101 California Street', city: 'San Francisco', state: 'CA', zip: '94111', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '742 Sovereign Ridge Boulevard, Aspen, CO 81611, USA', street: '742 Sovereign Ridge Boulevard', city: 'Aspen', state: 'CO', zip: '81611', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '1450 Brickell Avenue, Miami, FL 33131, USA', street: '1450 Brickell Avenue', city: 'Miami', state: 'FL', zip: '33131', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '233 South Wacker Drive, Chicago, IL 60606, USA', street: '233 South Wacker Drive', city: 'Chicago', state: 'IL', zip: '60606', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '400 North Beverly Drive, Beverly Hills, CA 90210, USA', street: '400 North Beverly Drive', city: 'Beverly Hills', state: 'CA', zip: '90210', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '200 Clarendon Street, Boston, MA 02116, USA', street: '200 Clarendon Street', city: 'Boston', state: 'MA', zip: '02116', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '1000 Louisiana Street, Houston, TX 77002, USA', street: '1000 Louisiana Street', city: 'Houston', state: 'TX', zip: '77002', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '400 Fifth Avenue North, Seattle, WA 98109, USA', street: '400 Fifth Avenue North', city: 'Seattle', state: 'WA', zip: '98109', countryIso3: 'USA', countryName: 'United States' },
  { addressText: '1 Canada Square, Canary Wharf, London E14 5AB, GBR', street: '1 Canada Square, Canary Wharf', city: 'London', state: 'Greater London', zip: 'E14 5AB', countryIso3: 'GBR', countryName: 'United Kingdom' },
  { addressText: '25 Bank Street, Canary Wharf, London E14 5JP, GBR', street: '25 Bank Street, Canary Wharf', city: 'London', state: 'Greater London', zip: 'E14 5JP', countryIso3: 'GBR', countryName: 'United Kingdom' },
  { addressText: '100 King Street West, Toronto, ON M5X 1A9, CAN', street: '100 King Street West', city: 'Toronto', state: 'ON', zip: 'M5X 1A9', countryIso3: 'CAN', countryName: 'Canada' },
  { addressText: '10 Marina Boulevard, Marina Bay, Singapore 018983, SGP', street: '10 Marina Boulevard', city: 'Singapore', state: 'Central Singapore', zip: '018983', countryIso3: 'SGP', countryName: 'Singapore' },
  { addressText: 'Bahnhofstrasse 45, Zurich 8001, CHE', street: 'Bahnhofstrasse 45', city: 'Zurich', state: 'ZH', zip: '8001', countryIso3: 'CHE', countryName: 'Switzerland' },
  { addressText: 'Gate Village Building 8, DIFC, Dubai 506773, ARE', street: 'Gate Village Building 8, DIFC', city: 'Dubai', state: 'Dubai', zip: '506773', countryIso3: 'ARE', countryName: 'United Arab Emirates' },
  { addressText: '126 Phillip Street, Sydney, NSW 2000, AUS', street: '126 Phillip Street', city: 'Sydney', state: 'NSW', zip: '2000', countryIso3: 'AUS', countryName: 'Australia' },
  { addressText: 'Taunusanlage 12, Frankfurt am Main 60325, DEU', street: 'Taunusanlage 12', city: 'Frankfurt am Main', state: 'HE', zip: '60325', countryIso3: 'DEU', countryName: 'Germany' }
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
  autoComplete = "street-address"
}) => {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getLocalMatches = (searchText: string) => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    const prioritized = CURATED_ADDRESS_SUGGESTIONS.filter(item =>
      item.addressText.toLowerCase().includes(q) ||
      item.city.toLowerCase().includes(q) ||
      item.zip.toLowerCase().includes(q) ||
      item.state.toLowerCase().includes(q)
    );
    // Boost matches from active country first
    prioritized.sort((a, b) => {
      const aMatch = a.countryIso3 === countryIso3 ? 0 : 1;
      const bMatch = b.countryIso3 === countryIso3 ? 0 : 1;
      return aMatch - bMatch;
    });
    return prioritized.slice(0, 6).map((item, idx) => ({
      addressId: `local_${idx}_${item.zip}`,
      addressText: item.addressText,
      street: item.street,
      locality: item.city,
      administrativeArea: item.state,
      administrativeAreaShort: item.state,
      postalCode: item.zip,
      countryIso3: item.countryIso3,
      countryName: item.countryName,
      entries: 0,
      source: 'Directory'
    }));
  };

  const fetchSuggestions = async (searchText: string) => {
    const clean = searchText.trim();
    if (!clean) {
      setSuggestions([]);
      return;
    }

    const localMatches = getLocalMatches(clean);
    if (localMatches.length > 0) {
      setSuggestions(localMatches);
      setIsOpen(true);
    }

    setIsLoading(true);
    try {
      const url = `https://international-autocomplete.api.smarty.com/v2/lookup?key=${encodeURIComponent(authToken)}&search=${encodeURIComponent(clean)}&country=${encodeURIComponent(countryIso3)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Smarty API HTTP ${res.status}`);
      const data = await res.json();
      const list = data.candidates || data.result || [];
      if (Array.isArray(list) && list.length > 0) {
        const normalized = list.map((item: any) => ({
          addressId: item.address_id || item.addressId || item.id,
          addressText: item.address_text || item.addressText || item.street || item.formatted || '',
          street: item.street || item.address_text || '',
          locality: item.locality || item.city || '',
          administrativeArea: item.administrative_area || item.administrativeArea || '',
          administrativeAreaShort: item.administrative_area_short || item.administrativeAreaShort || '',
          postalCode: item.postal_code || item.postalCode || '',
          countryIso3: item.country_iso3 || item.countryIso3 || countryIso3,
          entries: item.entries || 0,
          source: 'Verified'
        }));
        setSuggestions(normalized);
        setIsOpen(true);
        return;
      }
    } catch {
      // Fallback to OpenStreetMap Nominatim when Smarty is unavailable
      try {
        const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(clean)}`;
        const nomRes = await fetch(nomUrl, { headers: { Accept: 'application/json' } });
        if (nomRes.ok) {
          const nomList = await nomRes.json();
          if (Array.isArray(nomList) && nomList.length > 0) {
            const mapped = nomList.map((item: any, idx: number) => {
              const a = item.address || {};
              const streetLine = [a.house_number, a.road || a.pedestrian || a.neighbourhood].filter(Boolean).join(' ') || item.display_name.split(',')[0];
              const cityVal = a.city || a.town || a.village || a.municipality || a.county || '';
              const stateVal = a.state_code || a.state || a.region || '';
              const zipVal = a.postcode || '';
              const cc = (a.country_code || '').toUpperCase();
              const iso3 = cc === 'US' ? 'USA' : cc === 'GB' ? 'GBR' : cc === 'CA' ? 'CAN' : cc === 'AU' ? 'AUS' : cc === 'CH' ? 'CHE' : cc === 'DE' ? 'DEU' : cc === 'SG' ? 'SGP' : cc === 'AE' ? 'ARE' : countryIso3;
              return {
                addressId: `osm_${item.place_id || idx}`,
                addressText: [streetLine, cityVal, stateVal, zipVal, a.country].filter(Boolean).join(', '),
                street: streetLine,
                locality: cityVal,
                administrativeArea: stateVal,
                administrativeAreaShort: stateVal,
                postalCode: zipVal,
                countryIso3: iso3,
                countryName: a.country || '',
                entries: 0,
                source: 'GeoMatch'
              };
            });
            const merged = [...localMatches, ...mapped].slice(0, 7);
            setSuggestions(merged);
            setIsOpen(merged.length > 0);
            return;
          }
        }
      } catch {
        // Keep localMatches if offline
      }
    } finally {
      setIsLoading(false);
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
      setSuggestions([]);
      setIsOpen(false);
    }
  };

  const handleSuggestionClick = async (suggestion: any) => {
    if (suggestion.entries > 0 && suggestion.addressId && !String(suggestion.addressId).startsWith('local_') && !String(suggestion.addressId).startsWith('osm_')) {
      setIsLoading(true);
      try {
        const url = `https://international-autocomplete.api.smarty.com/v2/lookup?key=${encodeURIComponent(authToken)}&address_id=${encodeURIComponent(suggestion.addressId)}&country=${encodeURIComponent(countryIso3)}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          const list = data.candidates || data.result || [];
          if (list && list.length > 0) {
            const normalized = list.map((item: any) => ({
              addressId: item.address_id || item.addressId || item.id,
              addressText: item.address_text || item.addressText || item.street || '',
              street: item.street || item.address_text || '',
              locality: item.locality || item.city || '',
              administrativeArea: item.administrative_area || item.administrativeArea || '',
              administrativeAreaShort: item.administrative_area_short || item.administrativeAreaShort || '',
              postalCode: item.postal_code || item.postalCode || '',
              countryIso3: item.country_iso3 || item.countryIso3 || countryIso3,
              entries: item.entries || 0
            }));
            const needsFurtherDrillDown = normalized.some((r: any) => r.entries > 0);
            if (needsFurtherDrillDown || normalized.length > 1) {
              setSuggestions(normalized);
              setIsOpen(true);
            } else {
              finalizeAddress(normalized[0]);
            }
            return;
          }
        }
      } catch (err) {
        console.warn("Smarty drilldown notice:", err);
      } finally {
        setIsLoading(false);
      }
    }

    finalizeAddress(suggestion);
  };

  const finalizeAddress = (detail: any) => {
    setIsOpen(false);
    setSuggestions([]);

    const streetVal = detail.street || detail.addressText || '';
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
      countryIso3: detail.countryIso3 || countryIso3,
      countryName: detail.countryName
    });
  };

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {label && (
        <label className="block text-[10px] font-black text-slate-800 dark:text-slate-200 mb-1.5 uppercase tracking-widest pl-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <MapPin className="w-4 h-4 text-slate-500 dark:text-slate-400" />
        </div>
        <input
          type="text"
          name={name}
          value={value}
          onChange={handleInputChange}
          onBlur={onBlur}
          onFocus={() => {
            if (value.trim().length >= 2 && suggestions.length > 0) setIsOpen(true);
          }}
          disabled={disabled}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          className={`w-full bg-slate-100 dark:bg-slate-800 border ${
            error
              ? 'border-rose-500 focus:ring-rose-500/30'
              : valid
                ? 'border-emerald-500/60 focus:ring-emerald-500/30'
                : 'border-slate-200 dark:border-white/10 focus:ring-primary/50'
          } rounded-2xl pl-10 pr-10 py-3.5 text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed`}
        />
        {isLoading ? (
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : valid && !error ? (
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
        ) : null}
      </div>
      {error && <p className="mt-1.5 text-[11px] font-bold text-rose-500 pl-1">{error}</p>}

      {isOpen && suggestions.length > 0 && !disabled && (
        <ul className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl max-h-64 overflow-y-auto">
          {suggestions.map((s, idx) => (
            <li
              key={s.addressId || idx}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSuggestionClick(s);
              }}
              className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 last:border-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <MapPin className="w-4 h-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white block truncate">
                    {s.addressText || s.street}
                  </span>
                  {(s.locality || s.administrativeAreaShort || s.postalCode) && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono block truncate">
                      {[s.locality, s.administrativeAreaShort, s.postalCode].filter(Boolean).join(', ')}
                    </span>
                  )}
                </div>
              </div>
              {s.entries > 1 ? (
                <span className="text-[10px] font-bold px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg whitespace-nowrap">
                  {s.entries} units
                </span>
              ) : s.source ? (
                <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-md whitespace-nowrap">
                  {s.source}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
