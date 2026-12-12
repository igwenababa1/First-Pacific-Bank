/**
 * Industrial-grade IBAN, US ABA Routing, and Account Number Validator
 * Implements ISO 13616 MOD-97 algorithm and Federal Reserve ABA routing checksum.
 */

// ISO 13616 IBAN Country Specifications & Expected Lengths
export const IBAN_COUNTRY_LENGTHS: Record<string, { length: number; name: string; flag: string; example: string }> = {
  AL: { length: 28, name: 'Albania', flag: '🇦🇱', example: 'AL45 2121 1009 0000 0002 3569 8741' },
  AD: { length: 24, name: 'Andorra', flag: '🇦🇩', example: 'AD12 0001 2030 4050 6070 8090' },
  AT: { length: 20, name: 'Austria', flag: '🇦🇹', example: 'AT61 1904 3002 3457 3201' },
  BE: { length: 16, name: 'Belgium', flag: '🇧🇪', example: 'BE68 5390 0754 7034' },
  BA: { length: 20, name: 'Bosnia & Herzegovina', flag: '🇧🇦', example: 'BA39 1234 5678 9012 3456' },
  BG: { length: 22, name: 'Bulgaria', flag: '🇧🇬', example: 'BG80 BNBG 9123 4567 8901 23' },
  CH: { length: 21, name: 'Switzerland', flag: '🇨🇭', example: 'CH93 0076 2011 6238 5295 7' },
  CY: { length: 28, name: 'Cyprus', flag: '🇨🇾', example: 'CY17 0020 0128 0000 0012 0052 7600' },
  CZ: { length: 24, name: 'Czech Republic', flag: '🇨🇿', example: 'CZ48 0800 0000 0000 1234 5678' },
  DE: { length: 22, name: 'Germany', flag: '🇩🇪', example: 'DE89 3704 0044 0532 0130 00' },
  DK: { length: 18, name: 'Denmark', flag: '🇩🇰', example: 'DK00 2000 0123 4567 89' },
  EE: { length: 20, name: 'Estonia', flag: '🇪🇪', example: 'EE38 2200 2210 2014 5689' },
  ES: { length: 24, name: 'Spain', flag: '🇪🇸', example: 'ES60 0049 1500 0512 3456 7892' },
  FI: { length: 18, name: 'Finland', flag: '🇫🇮', example: 'FI21 1234 5600 0007 85' },
  FR: { length: 27, name: 'France', flag: '🇫🇷', example: 'FR14 2004 1010 0505 0001 3M02 606' },
  GB: { length: 22, name: 'United Kingdom', flag: '🇬🇧', example: 'GB29 NWBK 6016 1331 9268 19' },
  GI: { length: 23, name: 'Gibraltar', flag: '🇬🇮', example: 'GI33 GIBL 0000 0000 1234 567' },
  GR: { length: 27, name: 'Greece', flag: '🇬🇷', example: 'GR16 0110 1250 0000 0123 4567 890' },
  HR: { length: 21, name: 'Croatia', flag: '🇭🇷', example: 'HR12 1001 0051 8632 4210 9' },
  HU: { length: 28, name: 'Hungary', flag: '🇭🇺', example: 'HU44 1177 3016 1111 1118 0000 0000' },
  IE: { length: 22, name: 'Ireland', flag: '🇮🇪', example: 'IE29 AIBK 9311 5212 3456 78' },
  IS: { length: 26, name: 'Iceland', flag: '🇮🇸', example: 'IS89 0159 2600 7654 5510 1023 45' },
  IT: { length: 27, name: 'Italy', flag: '🇮🇹', example: 'IT60 X054 2811 1010 0000 0123 456' },
  LI: { length: 21, name: 'Liechtenstein', flag: '🇱🇮', example: 'LI21 0881 1234 5678 9012 3' },
  LT: { length: 20, name: 'Lithuania', flag: '🇱🇹', example: 'LT12 7044 0600 0123 4567' },
  LU: { length: 20, name: 'Luxembourg', flag: '🇱🇺', example: 'LU28 0019 4006 4472 0000' },
  LV: { length: 21, name: 'Latvia', flag: '🇱🇻', example: 'LV80 HABA 0551 0012 3456 7' },
  MC: { length: 27, name: 'Monaco', flag: '🇲🇨', example: 'MC58 3000 2005 5000 0001 2345 660' },
  MT: { length: 31, name: 'Malta', flag: '🇲🇹', example: 'MT84 VALL 2201 3000 0000 1234 5678 901' },
  NL: { length: 18, name: 'Netherlands', flag: '🇳🇱', example: 'NL91 ABNA 0417 1643 00' },
  NO: { length: 15, name: 'Norway', flag: '🇳🇴', example: 'NO93 8601 1117 947' },
  PL: { length: 28, name: 'Poland', flag: '🇵🇱', example: 'PL61 1090 1014 0000 0712 1981 2874' },
  PT: { length: 25, name: 'Portugal', flag: '🇵🇹', example: 'PT50 0002 0123 1234 5678 9015 4' },
  RO: { length: 24, name: 'Romania', flag: '🇷🇴', example: 'RO49 ABNR 0000 0000 0123 4567' },
  SE: { length: 24, name: 'Sweden', flag: '🇸🇪', example: 'SE45 5000 0000 0549 1000 0003' },
  SI: { length: 19, name: 'Slovenia', flag: '🇸🇮', example: 'SI56 1234 5678 9012 345' },
  SK: { length: 24, name: 'Slovakia', flag: '🇸🇰', example: 'SK31 1200 0000 0019 8742 6375' },
  SM: { length: 27, name: 'San Marino', flag: '🇸🇲', example: 'SM88 A032 6009 8000 0000 0123 456' },
  TR: { length: 26, name: 'Turkey', flag: '🇹🇷', example: 'TR33 0006 1005 1234 5678 9012 34' },
  AE: { length: 23, name: 'United Arab Emirates', flag: '🇦🇪', example: 'AE07 0331 2345 6789 0123 456' },
  SA: { length: 24, name: 'Saudi Arabia', flag: '🇸🇦', example: 'SA03 8000 0000 6080 1016 7519' },
  QA: { length: 29, name: 'Qatar', flag: '🇶🇦', example: 'QA58 QNBA 0000 0000 1234 5678 9012 3' },
  SG: { length: 18, name: 'Singapore', flag: '🇸🇬', example: 'SG33 1234 5678 9012 34' },
  US: { length: 10, name: 'United States (Direct)', flag: '🇺🇸', example: '1029384756' }
};

export interface IbanValidationResult {
  isValid: boolean;
  type: 'IBAN' | 'US_ACCOUNT' | 'ROUTING_TRANSIT' | 'INTERNAL_FPB' | 'UNKNOWN';
  countryCode?: string;
  countryName?: string;
  flag?: string;
  formatted: string;
  raw: string;
  expectedLength?: number;
  currentLength: number;
  bankName?: string;
  error?: string;
  statusMessage?: string;
}

/**
 * Validates Federal Reserve ABA 9-Digit Routing Transit Number using the standard modulo-10 weighted sum.
 * Checksum: (3*(d0 + d3 + d6) + 7*(d1 + d4 + d7) + 1*(d2 + d5 + d8)) % 10 === 0
 */
export const validateAbaRoutingNumber = (routing: string): boolean => {
  const clean = routing.replace(/\D/g, '');
  if (clean.length !== 9) return false;

  const d = clean.split('').map(Number);
  const sum = 3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + 1 * (d[2] + d[5] + d[8]);
  return sum % 10 === 0;
};

/**
 * Performs ISO 13616 MOD-97 checksum calculation on an IBAN string.
 */
export const checkIbanMod97 = (ibanClean: string): boolean => {
  if (ibanClean.length < 5) return false;

  // Rearrange: move first 4 characters to the back
  const rearranged = ibanClean.substring(4) + ibanClean.substring(0, 4);

  // Convert letters to numbers: A = 10, B = 11, ..., Z = 35
  let numericString = '';
  for (let i = 0; i < rearranged.length; i++) {
    const char = rearranged[i];
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      // Uppercase A-Z
      numericString += (code - 55).toString();
    } else if (code >= 48 && code <= 57) {
      // Digit 0-9
      numericString += char;
    } else {
      return false; // Invalid character
    }
  }

  // Calculate modulo 97 in chunks of 7-9 digits to prevent integer overflow
  let remainder = 0;
  for (let i = 0; i < numericString.length; i += 7) {
    const chunk = remainder.toString() + numericString.substring(i, Math.min(i + 7, numericString.length));
    remainder = parseInt(chunk, 10) % 97;
  }

  return remainder === 1;
};

/**
 * Formats an IBAN with spaces every 4 characters.
 */
export const formatIbanDisplay = (input: string): string => {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.replace(/(.{4})/g, '$1 ').trim();
};

/**
 * Formats a domestic account number (e.g. 102-938-4756 or blocks).
 */
export const formatAccountNumberDisplay = (input: string): string => {
  const clean = input.replace(/\D/g, '');
  if (clean.length <= 4) return clean;
  if (clean.length <= 8) return `${clean.slice(0, 4)} ${clean.slice(4)}`;
  if (clean.length <= 12) return `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8)}`;
  return `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8, 12)} ${clean.slice(12, 17)}`;
};

/**
 * Universal Comprehensive Validator for IBANs, US Accounts, and Internal FPB Nodes.
 */
export const validateIbanOrAccount = (input: string): IbanValidationResult => {
  const raw = (input || '').trim();
  const cleanUpper = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');

  if (!cleanUpper) {
    return {
      isValid: false,
      type: 'UNKNOWN',
      formatted: '',
      raw: '',
      currentLength: 0,
      error: 'Please enter a valid IBAN or Account Number.'
    };
  }

  // 1. Check for Internal First Pacific Bank Account / Sovereign ID
  if (cleanUpper.startsWith('FPB') || cleanUpper.startsWith('PRB') || cleanUpper.startsWith('SOV')) {
    const isValidFpb = cleanUpper.length >= 8 && cleanUpper.length <= 24;
    return {
      isValid: isValidFpb,
      type: 'INTERNAL_FPB',
      countryCode: 'US',
      countryName: 'First Pacific Sovereign Enclave',
      flag: '🏛️',
      formatted: cleanUpper,
      raw,
      expectedLength: 12,
      currentLength: cleanUpper.length,
      bankName: 'First Pacific Bank N.A. (Direct Internal Transit)',
      error: isValidFpb ? undefined : 'Internal First Pacific Bank ID must be at least 8 alphanumeric characters.',
      statusMessage: isValidFpb ? 'Direct Internal Bank Transfer · Instant Zero-Fee Settlement' : undefined
    };
  }

  // 2. Check if starts with 2 letters => International IBAN Candidate
  const isLikelyIban = /^[A-Z]{2}/.test(cleanUpper);

  if (isLikelyIban) {
    const countryCode = cleanUpper.substring(0, 2);
    const countryInfo = IBAN_COUNTRY_LENGTHS[countryCode];
    const formatted = formatIbanDisplay(cleanUpper);

    if (!countryInfo) {
      return {
        isValid: false,
        type: 'IBAN',
        countryCode,
        flag: '🌐',
        formatted,
        raw,
        currentLength: cleanUpper.length,
        error: `Unknown country code "${countryCode}" in IBAN prefix.`
      };
    }

    // Check Length
    if (cleanUpper.length < countryInfo.length) {
      return {
        isValid: false,
        type: 'IBAN',
        countryCode,
        countryName: countryInfo.name,
        flag: countryInfo.flag,
        formatted,
        raw,
        expectedLength: countryInfo.length,
        currentLength: cleanUpper.length,
        statusMessage: `${countryInfo.name} IBAN requires ${countryInfo.length} characters (${countryInfo.length - cleanUpper.length} more needed)`
      };
    }

    if (cleanUpper.length > countryInfo.length) {
      return {
        isValid: false,
        type: 'IBAN',
        countryCode,
        countryName: countryInfo.name,
        flag: countryInfo.flag,
        formatted,
        raw,
        expectedLength: countryInfo.length,
        currentLength: cleanUpper.length,
        error: `${countryInfo.name} IBAN length exceeded (${cleanUpper.length}/${countryInfo.length} characters).`
      };
    }

    // Length matches! Now calculate ISO MOD-97 Checksum
    const isMod97Valid = checkIbanMod97(cleanUpper);

    if (!isMod97Valid) {
      return {
        isValid: false,
        type: 'IBAN',
        countryCode,
        countryName: countryInfo.name,
        flag: countryInfo.flag,
        formatted,
        raw,
        expectedLength: countryInfo.length,
        currentLength: cleanUpper.length,
        error: `Invalid IBAN check digits: MOD-97 verification failed for ${countryInfo.name}.`
      };
    }

    // Successfully Verified International IBAN
    return {
      isValid: true,
      type: 'IBAN',
      countryCode,
      countryName: countryInfo.name,
      flag: countryInfo.flag,
      formatted,
      raw,
      expectedLength: countryInfo.length,
      currentLength: cleanUpper.length,
      bankName: `SEPA / SWIFT Node (${countryInfo.name})`,
      statusMessage: `Verified ${countryInfo.name} IBAN · ISO 13616 Standard Cleared`
    };
  }

  // 3. Digits Only => US Domestic Account Number or Routing
  const isDigitsOnly = /^\d+$/.test(cleanUpper);

  if (isDigitsOnly) {
    const formatted = formatAccountNumberDisplay(cleanUpper);

    // If exactly 9 digits, test for ABA Routing Transit Number
    if (cleanUpper.length === 9) {
      const isAbaValid = validateAbaRoutingNumber(cleanUpper);
      if (isAbaValid) {
        return {
          isValid: true,
          type: 'ROUTING_TRANSIT',
          countryCode: 'US',
          countryName: 'United States',
          flag: '🇺🇸',
          formatted,
          raw,
          expectedLength: 9,
          currentLength: cleanUpper.length,
          bankName: 'Federal Reserve Wire / ACH Routing Node',
          statusMessage: 'Valid Federal Reserve 9-Digit Routing Transit Number'
        };
      }
    }

    // Standard Domestic Account Number: 8 to 17 digits
    if (cleanUpper.length >= 8 && cleanUpper.length <= 17) {
      return {
        isValid: true,
        type: 'US_ACCOUNT',
        countryCode: 'US',
        countryName: 'United States',
        flag: '🇺🇸',
        formatted,
        raw,
        expectedLength: 10,
        currentLength: cleanUpper.length,
        bankName: 'Domestic Depository Account Number',
        statusMessage: `Valid US Domestic Account Number (${cleanUpper.length} Digits)`
      };
    }

    if (cleanUpper.length < 8) {
      return {
        isValid: false,
        type: 'US_ACCOUNT',
        countryCode: 'US',
        countryName: 'United States',
        flag: '🇺🇸',
        formatted,
        raw,
        expectedLength: 10,
        currentLength: cleanUpper.length,
        statusMessage: `Account number must be at least 8 digits (${8 - cleanUpper.length} more needed)`
      };
    }

    return {
      isValid: false,
      type: 'US_ACCOUNT',
      countryCode: 'US',
      countryName: 'United States',
      flag: '🇺🇸',
      formatted,
      raw,
      expectedLength: 17,
      currentLength: cleanUpper.length,
      error: 'Account number cannot exceed 17 digits.'
    };
  }

  // 4. Fallback alphanumeric account format
  const isAlphanumeric = /^[A-Z0-9]{8,24}$/.test(cleanUpper);
  return {
    isValid: isAlphanumeric,
    type: 'UNKNOWN',
    formatted: cleanUpper,
    raw,
    currentLength: cleanUpper.length,
    error: isAlphanumeric ? undefined : 'Account identifier must be 8-24 characters (letters & digits only).'
  };
};
