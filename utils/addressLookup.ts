/**
 * Shared Address Autocomplete & Postal/ZIP Lookup Utility
 *
 * Normalizes ISO-2, ISO-3, country names, and Country objects safely,
 * queries the backend proxy routes (/api/address/search & /api/address/zip)
 * to avoid browser CORS / missing User-Agent rejections on Nominatim,
 * and falls back gracefully to Zippopotam.us when needed.
 */

export interface NormalizedCountry {
  iso2: string; // e.g. 'US'
  iso3: string; // e.g. 'USA'
  name: string; // e.g. 'United States'
}

export interface AddressSuggestion {
  addressId: string;
  addressText: string;
  street: string;
  locality: string;
  administrativeArea: string;
  administrativeAreaShort: string;
  postalCode: string;
  countryIso2: string;
  countryIso3: string;
  countryName: string;
  entries?: number;
  source: 'Verified' | 'GeoMatch' | 'Postal' | 'Directory';
}

export interface PostalLookupResult {
  postalCode: string;
  city: string;
  state: string;
  stateCode: string;
  countryIso2: string;
  countryIso3: string;
  countryName: string;
}

const COUNTRY_MAP: Array<{ iso2: string; iso3: string; name: string; aliases?: string[] }> = [
  { iso2: 'US', iso3: 'USA', name: 'United States', aliases: ['united states of america', 'u.s.', 'u.s.a.', 'america'] },
  { iso2: 'GB', iso3: 'GBR', name: 'United Kingdom', aliases: ['uk', 'great britain', 'england', 'britain'] },
  { iso2: 'CA', iso3: 'CAN', name: 'Canada' },
  { iso2: 'AU', iso3: 'AUS', name: 'Australia' },
  { iso2: 'DE', iso3: 'DEU', name: 'Germany', aliases: ['deutschland'] },
  { iso2: 'FR', iso3: 'FRA', name: 'France' },
  { iso2: 'ES', iso3: 'ESP', name: 'Spain', aliases: ['espana', 'españa'] },
  { iso2: 'IT', iso3: 'ITA', name: 'Italy', aliases: ['italia'] },
  { iso2: 'NL', iso3: 'NLD', name: 'Netherlands', aliases: ['holland'] },
  { iso2: 'CH', iso3: 'CHE', name: 'Switzerland', aliases: ['schweiz', 'suisse'] },
  { iso2: 'IE', iso3: 'IRL', name: 'Ireland' },
  { iso2: 'PT', iso3: 'PRT', name: 'Portugal' },
  { iso2: 'BE', iso3: 'BEL', name: 'Belgium' },
  { iso2: 'AT', iso3: 'AUT', name: 'Austria' },
  { iso2: 'SE', iso3: 'SWE', name: 'Sweden' },
  { iso2: 'NO', iso3: 'NOR', name: 'Norway' },
  { iso2: 'DK', iso3: 'DNK', name: 'Denmark' },
  { iso2: 'FI', iso3: 'FIN', name: 'Finland' },
  { iso2: 'PL', iso3: 'POL', name: 'Poland' },
  { iso2: 'JP', iso3: 'JPN', name: 'Japan' },
  { iso2: 'SG', iso3: 'SGP', name: 'Singapore' },
  { iso2: 'AE', iso3: 'ARE', name: 'United Arab Emirates', aliases: ['uae', 'dubai'] },
  { iso2: 'MX', iso3: 'MEX', name: 'Mexico' },
  { iso2: 'BR', iso3: 'BRA', name: 'Brazil' },
  { iso2: 'IN', iso3: 'IND', name: 'India' },
  { iso2: 'NG', iso3: 'NGA', name: 'Nigeria' },
  { iso2: 'GH', iso3: 'GHA', name: 'Ghana' },
  { iso2: 'KE', iso3: 'KEN', name: 'Kenya' },
  { iso2: 'ZA', iso3: 'ZAF', name: 'South Africa' },
  { iso2: 'NZ', iso3: 'NZL', name: 'New Zealand' },
  { iso2: 'KR', iso3: 'KOR', name: 'South Korea', aliases: ['korea'] },
  { iso2: 'CN', iso3: 'CHN', name: 'China' },
  { iso2: 'HK', iso3: 'HKG', name: 'Hong Kong' },
  { iso2: 'PH', iso3: 'PHL', name: 'Philippines' },
  { iso2: 'CO', iso3: 'COL', name: 'Colombia' },
  { iso2: 'AR', iso3: 'ARG', name: 'Argentina' },
  { iso2: 'CL', iso3: 'CHL', name: 'Chile' },
];

export type CountryInput = string | { code?: string; iso3?: string; name?: string } | null | undefined;

export function normalizeCountry(input: CountryInput): NormalizedCountry {
  if (!input) return { iso2: 'US', iso3: 'USA', name: 'United States' };

  let raw = '';
  if (typeof input === 'string') {
    raw = input.trim();
  } else if (typeof input === 'object') {
    raw = String(input.code || input.iso3 || input.name || '').trim();
  }
  if (!raw) return { iso2: 'US', iso3: 'USA', name: 'United States' };

  const lower = raw.toLowerCase();
  const upper = raw.toUpperCase();
  const match = COUNTRY_MAP.find(
    (c) =>
      c.iso2 === upper ||
      c.iso3 === upper ||
      c.name.toLowerCase() === lower ||
      (c.aliases && c.aliases.includes(lower))
  );
  if (match) return { iso2: match.iso2, iso3: match.iso3, name: match.name };

  if (upper.length === 2) return { iso2: upper, iso3: upper, name: raw };
  if (upper.length === 3) return { iso2: upper.slice(0, 2), iso3: upper, name: raw };
  return { iso2: 'US', iso3: 'USA', name: raw };
}

export function cleanPostalCode(raw: string, countryInput?: CountryInput): string {
  const { iso2 } = normalizeCountry(countryInput);
  const trimmed = String(raw || '').toUpperCase().replace(/[^A-Z0-9\s-]/g, '');
  if (iso2 === 'US') {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length > 5) return `${digits.slice(0, 5)}-${digits.slice(5, 9)}`;
    return digits.slice(0, 5);
  }
  return trimmed.slice(0, 12);
}

export function isLikelyCompletePostalCode(raw: string, countryInput?: CountryInput): boolean {
  const code = String(raw || '').trim().toUpperCase();
  if (!code) return false;
  const { iso2 } = normalizeCountry(countryInput);
  if (iso2 === 'US') return /^\d{5}(-\d{4})?$/.test(code);
  if (iso2 === 'GB') return /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/.test(code);
  if (iso2 === 'CA') return /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/.test(code);
  return /^[A-Z0-9\s-]{4,12}$/.test(code);
}

const postalClientCache = new Map<string, PostalLookupResult | null>();

export async function lookupPostalCode(
  postalCode: string,
  countryInput?: CountryInput,
  signal?: AbortSignal
): Promise<PostalLookupResult | null> {
  const { iso2, iso3, name } = normalizeCountry(countryInput);
  const rawClean = String(postalCode || '').trim().toUpperCase();
  if (!isLikelyCompletePostalCode(rawClean, iso2)) return null;

  const normalizedQueryCode = iso2 === 'US' ? rawClean.replace(/\D/g, '').slice(0, 5) : rawClean;
  const cacheKey = `${iso2}:${normalizedQueryCode}`;
  if (postalClientCache.has(cacheKey)) {
    return postalClientCache.get(cacheKey) || null;
  }

  // 1. Primary: Backend proxy (supports US, CA, UK, EU, global with Nominatim fallback)
  try {
    const res = await fetch(
      `/api/address/zip?code=${encodeURIComponent(normalizedQueryCode)}&country=${encodeURIComponent(iso2)}`,
      { signal }
    );
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      const data = await res.json();
      if (data?.success && data?.result && data.result.city) {
        const result: PostalLookupResult = {
          postalCode: rawClean,
          city: String(data.result.city),
          state: String(data.result.state || data.result.stateCode || ''),
          stateCode: String(data.result.stateCode || data.result.state || ''),
          countryIso2: String(data.result.countryIso2 || iso2),
          countryIso3: String(data.result.countryIso3 || iso3),
          countryName: String(data.result.countryName || name),
        };
        postalClientCache.set(cacheKey, result);
        return result;
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') return null;
  }

  // 2. Direct fallback: Zippopotam.us (CORS-enabled free public postal API)
  try {
    const zipCodeForApi =
      iso2 === 'CA'
        ? normalizedQueryCode.replace(/\s+/g, '').slice(0, 3)
        : iso2 === 'GB'
          ? normalizedQueryCode.split(/\s+/)[0]
          : normalizedQueryCode;
    const zipRes = await fetch(
      `https://api.zippopotam.us/${iso2.toLowerCase()}/${encodeURIComponent(zipCodeForApi)}`,
      { signal }
    );
    if (zipRes.ok) {
      const zipData = await zipRes.json();
      const place = Array.isArray(zipData?.places) ? zipData.places[0] : null;
      if (place) {
        const result: PostalLookupResult = {
          postalCode: rawClean,
          city: String(place['place name'] || ''),
          state: String(place['state'] || place['state abbreviation'] || ''),
          stateCode: String(place['state abbreviation'] || place['state'] || ''),
          countryIso2: iso2,
          countryIso3: iso3,
          countryName: String(zipData['country'] || name),
        };
        postalClientCache.set(cacheKey, result);
        return result;
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') return null;
  }

  postalClientCache.set(cacheKey, null);
  return null;
}

export async function searchAddresses(
  query: string,
  countryInput?: CountryInput,
  signal?: AbortSignal
): Promise<AddressSuggestion[]> {
  const clean = String(query || '').trim();
  if (clean.length < 2) return [];
  const { iso2, iso3 } = normalizeCountry(countryInput);

  // 1. Primary: Backend proxy (/api/address/search)
  try {
    const res = await fetch(
      `/api/address/search?q=${encodeURIComponent(clean)}&country=${encodeURIComponent(iso2)}`,
      { signal }
    );
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      const data = await res.json();
      if (Array.isArray(data?.results) && data.results.length > 0) {
        return data.results as AddressSuggestion[];
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') return [];
  }

  // 2. Fallback: If query is a postal code, resolve via Zippopotam.us
  if (isLikelyCompletePostalCode(clean, iso2)) {
    const zip = await lookupPostalCode(clean, iso2, signal);
    if (zip) {
      return [
        {
          addressId: `zip_${zip.countryIso2}_${zip.postalCode}`,
          addressText: [zip.city, zip.stateCode || zip.state, zip.postalCode, zip.countryName]
            .filter(Boolean)
            .join(', '),
          street: '',
          locality: zip.city,
          administrativeArea: zip.state,
          administrativeAreaShort: zip.stateCode || zip.state,
          postalCode: zip.postalCode,
          countryIso2: zip.countryIso2,
          countryIso3: zip.countryIso3,
          countryName: zip.countryName,
          entries: 0,
          source: 'Postal',
        },
      ];
    }
  }

  // 3. Last-resort direct Nominatim fallback
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&q=${encodeURIComponent(clean)}&countrycodes=${encodeURIComponent(iso2.toLowerCase())}`;
    const nomRes = await fetch(nomUrl, { headers: { Accept: 'application/json' }, signal });
    if (nomRes.ok) {
      const list = await nomRes.json();
      if (Array.isArray(list) && list.length > 0) {
        return list.map((item: any, idx: number) => {
          const a = item.address || {};
          const streetLine =
            [a.house_number, a.road || a.pedestrian || a.neighbourhood].filter(Boolean).join(' ') ||
            String(item.display_name || '').split(',')[0];
          const cityVal = a.city || a.town || a.village || a.municipality || a.county || '';
          const stateVal = a.state_code || a.state || a.region || '';
          const zipVal = a.postcode || '';
          const cc = String(a.country_code || iso2).toUpperCase();
          const nc = normalizeCountry(cc);
          return {
            addressId: `osm_${item.place_id || idx}`,
            addressText: [streetLine, cityVal, stateVal, zipVal, a.country || nc.name]
              .filter(Boolean)
              .join(', '),
            street: streetLine,
            locality: cityVal,
            administrativeArea: stateVal,
            administrativeAreaShort: stateVal,
            postalCode: zipVal,
            countryIso2: nc.iso2,
            countryIso3: nc.iso3 || iso3,
            countryName: a.country || nc.name,
            entries: 0,
            source: 'GeoMatch',
          };
        });
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') return [];
  }

  return [];
}
