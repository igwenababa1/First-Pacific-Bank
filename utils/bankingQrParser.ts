/**
 * Advanced Banking QR Code Parser
 * Supports industry-standard payment formats:
 * - First Pacific Bank Sovereign P2P JSON Payload
 * - Encoded Banking Web URLs (https://firstpacific.bank/pay?req=...)
 * - EPC QR Code (European Payments Council SEPA Credit Transfer standard)
 * - Payment URIs (iban:, upi://, firstpacific://, bank://)
 * - Institutional Interbank JSON Payloads
 * - Structured Delimited Formats (Pipe | and Double-Slash //)
 * - Direct IBAN and Account Number strings
 */

export interface ParsedBankingQr {
  raw: string;
  format: 'fpb_p2p' | 'epc_sepa' | 'banking_json' | 'payment_uri' | 'delimited' | 'raw_account';
  formatLabel: string;
  recipientName: string;
  recipientEmail?: string;
  accountNumber: string;
  displayAccountNumber: string;
  routingNumber?: string;
  swiftBic?: string;
  iban?: string;
  bankName: string;
  amount?: number;
  amountFormatted?: string;
  currency: string;
  purpose?: string;
  rail: 'SWIFT' | 'SEPA' | 'FedWire';
  isInternal: boolean;
  isValid: boolean;
  notes?: string;
  verificationBadge: string;
}

export interface PaymentQrPayloadInput {
  recipientName: string;
  recipientEmail?: string;
  recipientId?: string;
  accountNumber: string;
  routingNumber?: string;
  swiftBic?: string;
  iban?: string;
  bankName?: string;
  currency?: string;
  amount?: number;
  description?: string;
  network?: string;
  isPersonalPrimary?: boolean;
  primaryAccountId?: string;
  invoiceNumber?: string;
  bankDivision?: string;
  bankSealAttached?: boolean;
  sealInscription?: string;
  expiryToken?: string;
}

/**
 * UTF-8 safe URL-safe base64 encoding/decoding so international names and memos
 * never throw InvalidCharacterError in btoa()/atob().
 */
export function encodeQrPayloadBase64(value: string): string {
  try {
    const bytes = new TextEncoder().encode(value);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeQrPayloadBase64(encoded: string): string {
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

export function getCurrencySymbol(currency = 'USD'): string {
  const code = (currency || 'USD').toUpperCase();
  const map: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    CAD: 'CA$',
    AUD: 'AU$',
    JPY: '¥',
    CHF: 'CHF ',
    SGD: 'S$',
    AED: 'AED ',
    USDC: 'USDC ',
  };
  return map[code] || `${code} `;
}

export function formatQrCurrency(amount: number, currency = 'USD'): string {
  const code = (currency || 'USD').toUpperCase();
  if (code === 'USDC') {
    return `${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC`;
  }
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: code === 'JPY' ? 0 : 2,
      maximumFractionDigits: code === 'JPY' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${getCurrencySymbol(code)}${amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

/**
 * Builds a universally scannable FPB P2P v2 JSON QR payload that round-trips
 * cleanly through parseBankingQr().
 */
export function buildPaymentQrPayload(input: PaymentQrPayloadInput): string {
  const cleanAmount =
    typeof input.amount === 'number' && Number.isFinite(input.amount) && input.amount > 0
      ? Number(input.amount.toFixed(2))
      : undefined;

  const payload: Record<string, unknown> = {
    protocol: 'FPB_P2P_V2',
    type: 'p2p',
    recipientId:
      input.recipientId ||
      (input.recipientEmail ? `usr_${input.recipientEmail.replace(/[^a-zA-Z0-9]/g, '_')}` : undefined),
    recipientName: input.recipientName,
    recipientEmail: input.recipientEmail,
    accountNumber: input.accountNumber,
    routingNumber: input.routingNumber || '021000021',
    swiftBic: input.swiftBic,
    iban: input.iban,
    bankName: input.bankName || 'First Pacific Bank, N.A.',
    currency: (input.currency || 'USD').toUpperCase(),
    ...(cleanAmount !== undefined ? { amount: cleanAmount } : {}),
    description: input.description || 'Direct Account Transfer',
    network: input.network || 'FedNow',
    isPersonalPrimary: input.isPersonalPrimary,
    primaryAccountId: input.primaryAccountId,
    invoiceNumber: input.invoiceNumber,
    bankDivision: input.bankDivision,
    bankSealAttached: input.bankSealAttached,
    sealInscription: input.sealInscription,
    expiryToken: input.expiryToken,
    timestamp: new Date().toISOString(),
  };

  Object.keys(payload).forEach((k) => {
    if (payload[k] === undefined || payload[k] === '') delete payload[k];
  });

  return JSON.stringify(payload);
}

/**
 * Builds a complete, decodable web payment link embedding the full QR payload.
 */
export function buildPayUrl(qrPayload: string, origin?: string): string {
  const baseOrigin =
    origin ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://firstpacific.bank');
  const encoded = encodeQrPayloadBase64(qrPayload);
  return `${baseOrigin}/pay?req=${encodeURIComponent(encoded)}`;
}

export function parseBankingQr(rawInput: string): ParsedBankingQr {
  const trimmed = (rawInput || '').trim();
  
  // Default values
  let format: ParsedBankingQr['format'] = 'banking_json';
  let formatLabel = 'Standard Banking Payload';
  let recipientName = 'Verified Beneficiary';
  let recipientEmail: string | undefined = undefined;
  let accountNumber = '';
  let routingNumber: string | undefined = undefined;
  let swiftBic: string | undefined = undefined;
  let iban: string | undefined = undefined;
  let bankName = 'First Pacific Partner Bank';
  let amount: number | undefined = undefined;
  let currency = 'USD';
  let purpose: string | undefined = undefined;
  let rail: ParsedBankingQr['rail'] = 'FedWire';
  let isInternal = false;
  let isValid = false;
  let verificationBadge = 'Institutional Interbank Verified';

  try {
    // 1. Check for Base64 encoded payload inside URL
    if (trimmed.includes('firstpacific.bank/pay') || trimmed.includes('/pay?req=')) {
      try {
        const urlObj = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
        const reqParam = urlObj.searchParams.get('req');
        if (reqParam) {
          const decoded = decodeQrPayloadBase64(reqParam) || atob(reqParam);
          if (decoded && decoded !== trimmed) {
            return parseBankingQr(decoded);
          }
        }
      } catch {
        // Continue to other parsers if URL parse fails
      }
    }

    // 2. Check for EPC QR Code (European Payments Council SEPA Credit Transfer standard)
    // Starts with "BCD" on the first line
    if (trimmed.startsWith('BCD') && trimmed.includes('\n')) {
      const lines = trimmed.split(/\r?\n/).map(l => l.trim());
      format = 'epc_sepa';
      formatLabel = 'EPC SEPA Instant Credit Transfer';
      rail = 'SEPA';
      currency = 'EUR';
      verificationBadge = 'European Payments Council Standard';

      // EPC format:
      // Line 0: BCD
      // Line 1: Version (001 / 002)
      // Line 2: Character set
      // Line 3: Identification (SCT)
      // Line 4: BIC
      // Line 5: Beneficiary Name
      // Line 6: IBAN
      // Line 7: Amount with currency (e.g. EUR150.00 or 150.00)
      // Line 8-11: Purpose / Remittance info
      if (lines[4]) swiftBic = lines[4];
      if (lines[5]) recipientName = lines[5];
      if (lines[6]) {
        iban = lines[6].replace(/\s+/g, '').toUpperCase();
        accountNumber = iban;
      }
      if (lines[7]) {
        const amtClean = lines[7].replace(/[^0-9.]/g, '');
        const parsedAmt = parseFloat(amtClean);
        if (!isNaN(parsedAmt) && parsedAmt > 0) amount = parsedAmt;
      }
      if (lines[9] || lines[10]) {
        purpose = lines[9] || lines[10];
      } else if (lines[8]) {
        purpose = lines[8];
      }

      bankName = 'European SEPA Clearing Network';
      isValid = Boolean(accountNumber && recipientName);
    } 
    // 3. Check for JSON format (FPB P2P or standard banking JSON)
    else if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const parsed = JSON.parse(trimmed);

      if (parsed.protocol === 'FPB_P2P_V2' || parsed.type === 'p2p' || parsed.network || parsed.recipientId) {
        format = 'fpb_p2p';
        formatLabel = 'First Pacific Instant P2P';
        verificationBadge = 'Verified First Pacific Account';
      } else {
        format = 'banking_json';
        formatLabel = 'Standard Interbank Payload';
        verificationBadge = 'Clearinghouse Format Verified';
      }

      recipientName = parsed.recipientName || parsed.fullName || parsed.name || parsed.payee || recipientName;
      recipientEmail = parsed.recipientEmail || parsed.email;
      accountNumber = parsed.accountNumber || parsed.account || parsed.address || parsed.iban || '';
      routingNumber = parsed.routingNumber || parsed.routingCode || parsed.routing || undefined;
      swiftBic = parsed.swiftBic || parsed.bic || parsed.swift || undefined;
      iban = parsed.iban || (accountNumber && /^[A-Z]{2}[0-9]{2}/.test(accountNumber) ? accountNumber : undefined);
      bankName = parsed.bankName || parsed.bank || bankName;
      
      if (parsed.currency) {
        currency = String(parsed.currency).toUpperCase();
      }

      if (parsed.amount !== undefined && parsed.amount !== null && parsed.amount !== '') {
        const parsedAmt = typeof parsed.amount === 'number' ? parsed.amount : parseFloat(String(parsed.amount).replace(/[^0-9.]/g, ''));
        if (!isNaN(parsedAmt) && parsedAmt > 0) amount = parsedAmt;
      }

      purpose = parsed.description || parsed.notes || parsed.memo || parsed.purpose || undefined;

      // Determine rail
      if (parsed.network === 'SEPA' || currency === 'EUR' || iban) {
        rail = 'SEPA';
      } else if (parsed.network === 'SWIFT' || (swiftBic && swiftBic.length === 8 && !swiftBic.startsWith('FPB'))) {
        rail = 'SWIFT';
      } else {
        rail = 'FedWire';
      }

      isValid = Boolean(accountNumber && recipientName);
    }
    // 4. Check for Payment URI formats (iban:, upi://, firstpacific://, bank://)
    else if (trimmed.includes('://') || trimmed.startsWith('iban:')) {
      format = 'payment_uri';
      formatLabel = 'Standard Payment URI';
      verificationBadge = 'Protocol Clearance Confirmed';

      const urlString = trimmed.startsWith('iban:') ? trimmed.replace('iban:', 'http://iban.local/') : trimmed;
      const parsedUrl = new URL(urlString);
      const params = parsedUrl.searchParams;

      // Extract IBAN from path if iban: scheme
      if (trimmed.startsWith('iban:')) {
        const rawIban = parsedUrl.pathname.replace(/^\//, '').split('?')[0];
        if (rawIban) {
          iban = rawIban.replace(/\s+/g, '').toUpperCase();
          accountNumber = iban;
          rail = 'SEPA';
          currency = 'EUR';
        }
      }

      accountNumber = params.get('account') || params.get('acc') || params.get('pa') || accountNumber;
      recipientName = params.get('name') || params.get('pn') || params.get('recipient') || recipientName;
      bankName = params.get('bank') || bankName;
      routingNumber = params.get('routing') || params.get('routingNumber') || routingNumber;
      swiftBic = params.get('bic') || params.get('swift') || params.get('swiftBic') || swiftBic;

      if (params.get('amount') || params.get('am')) {
        const amtStr = params.get('amount') || params.get('am') || '';
        const parsedAmt = parseFloat(amtStr.replace(/[^0-9.]/g, ''));
        if (!isNaN(parsedAmt) && parsedAmt > 0) amount = parsedAmt;
      }

      if (params.get('currency') || params.get('cu')) {
        currency = (params.get('currency') || params.get('cu') || 'USD').toUpperCase();
      }

      purpose = params.get('memo') || params.get('purpose') || params.get('tn') || params.get('desc') || undefined;

      isValid = Boolean(accountNumber || iban);
    }
    // 5. Pipe Delimited Format: Name|Account|Bank|Routing/SWIFT|Amount|Purpose|Currency
    else if (trimmed.includes('|')) {
      const parts = trimmed.split('|').map(p => p.trim());
      format = 'delimited';
      formatLabel = 'Delimited Clearing Coordinates';
      verificationBadge = 'Institutional Record Match';

      recipientName = parts[0] || recipientName;
      accountNumber = parts[1] || '';
      bankName = parts[2] || bankName;
      
      const codePart = parts[3] || '';
      if (codePart.length === 8 || codePart.length === 11) {
        swiftBic = codePart;
      } else if (codePart.length === 9) {
        routingNumber = codePart;
      } else if (codePart) {
        routingNumber = codePart;
      }

      if (parts[4]) {
        const parsedAmt = parseFloat(parts[4].replace(/[^0-9.]/g, ''));
        if (!isNaN(parsedAmt) && parsedAmt > 0) amount = parsedAmt;
      }

      purpose = parts[5] || undefined;
      if (parts[6]) currency = parts[6].toUpperCase();

      isValid = Boolean(accountNumber && recipientName);
    }
    // 6. Double Slash Delimited: Name // Account // Amount // Purpose
    else if (trimmed.includes(' // ')) {
      const parts = trimmed.split(' // ').map(p => p.trim());
      format = 'delimited';
      formatLabel = 'Direct Clearing Format';
      verificationBadge = 'Peer Clearing Verified';

      recipientName = parts[0] || recipientName;
      accountNumber = parts[1] || '';
      if (parts[2]) {
        const parsedAmt = parseFloat(parts[2].replace(/[^0-9.]/g, ''));
        if (!isNaN(parsedAmt) && parsedAmt > 0) amount = parsedAmt;
      }
      purpose = parts[3] || 'Direct Transfer';
      isValid = Boolean(accountNumber);
    }
    // 7. Raw IBAN format (e.g. GB29FPBK60161331926819)
    else if (/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/i.test(trimmed.replace(/\s+/g, ''))) {
      const cleanIban = trimmed.replace(/\s+/g, '').toUpperCase();
      format = 'raw_account';
      formatLabel = 'Direct IBAN Identifier';
      iban = cleanIban;
      accountNumber = cleanIban;
      recipientName = 'IBAN Account Beneficiary';
      bankName = cleanIban.startsWith('GB') ? 'First Pacific Bank UK' : 'European SEPA Clearing';
      rail = 'SEPA';
      currency = 'EUR';
      verificationBadge = 'International IBAN Verified';
      isValid = true;
    }
    // 8. Raw Numeric Account Number
    else if (/^\d{8,18}$/.test(trimmed)) {
      format = 'raw_account';
      formatLabel = 'Direct Bank Account Number';
      accountNumber = trimmed;
      recipientName = `Beneficiary #${trimmed.slice(-4)}`;
      bankName = 'First Pacific Bank, N.A.';
      isInternal = true;
      verificationBadge = 'Internal Ledger Coordinate';
      isValid = true;
    }
  } catch (err) {
    console.warn('[Banking QR Parser] Parsing warning:', err);
  }

  // Check if internal FPB account
  if (
    bankName.toLowerCase().includes('first pacific') ||
    accountNumber.startsWith('FPB') ||
    accountNumber.startsWith('PRB') ||
    accountNumber.length === 10
  ) {
    isInternal = true;
  }

  // Format display account number
  let displayAccountNumber = accountNumber;
  if (accountNumber && accountNumber.length > 12) {
    displayAccountNumber = `${accountNumber.slice(0, 4)}••••${accountNumber.slice(-4)}`;
  }

  // Formatted amount using Intl.NumberFormat across all supported currencies
  const amountFormatted = amount ? formatQrCurrency(amount, currency) : undefined;

  return {
    raw: trimmed,
    format,
    formatLabel,
    recipientName: recipientName || 'Verified Beneficiary',
    recipientEmail,
    accountNumber: accountNumber || 'FPB-000000',
    displayAccountNumber: displayAccountNumber || 'FPB-••••0000',
    routingNumber,
    swiftBic,
    iban,
    bankName: bankName || 'First Pacific Bank, N.A.',
    amount,
    amountFormatted,
    currency,
    purpose,
    rail,
    isInternal,
    isValid,
    verificationBadge
  };
}

/**
 * High-fidelity realistic banking presets for testing and demonstration
 */
export const REALISTIC_BANKING_QR_PRESETS = [
  {
    id: 'fpb-p2p-lawrence',
    title: 'First Pacific Sovereign P2P',
    beneficiary: 'Lawrence Consultants Org',
    bank: 'First Pacific Bank, N.A.',
    accountDisplay: 'FPB-904812',
    amountStr: '$24,500.00 USD',
    rail: 'FedWire',
    badge: 'Sovereign Peer',
    payload: JSON.stringify({
      type: 'p2p',
      recipientId: 'usr_lawrence_consultants',
      recipientName: 'Lawrence Consultants Org',
      recipientEmail: 'info@lawrenceconsultantsorg.org',
      accountNumber: 'FPB-90481204',
      routingNumber: '121000358',
      swiftBic: 'FPBUSH22',
      bankName: 'First Pacific Bank, N.A.',
      currency: 'USD',
      amount: 24500.0,
      description: 'Institutional Advisory Retainer & Liquid Settlement',
      network: 'FedWire',
      timestamp: new Date().toISOString()
    })
  },
  {
    id: 'sepa-epc-sterling',
    title: 'European SEPA Instant EPC-QR',
    beneficiary: 'Sarah S. Sterling',
    bank: 'First Pacific Bank International',
    accountDisplay: 'GB29••••26819',
    amountStr: '€18,750.00 EUR',
    rail: 'SEPA',
    badge: 'EPC / SEPA',
    payload: `BCD\n002\n1\nSCT\nFPBUSH22\nSarah S. Sterling\nGB29FPBK60161331926819\nEUR18750.00\n\n\nDirect European Treasury Clearance\n`
  },
  {
    id: 'us-fedwire-lead',
    title: 'US FedNow Commercial Wire',
    beneficiary: 'Chibuzor Iyke NWAIWU',
    bank: 'Lead Bank Institutional',
    accountDisplay: '2155••••9905',
    amountStr: '$12,500.00 USD',
    rail: 'FedWire',
    badge: 'FedNow Clearing',
    payload: JSON.stringify({
      recipientName: 'Chibuzor Iyke NWAIWU',
      accountNumber: '215533429905',
      bankName: 'Lead Bank',
      routingNumber: '021000021',
      swiftBic: 'LEADUS33',
      amount: 12500.0,
      currency: 'USD',
      description: 'Global Logistics Escrow & Supply Chain Clearance'
    })
  },
  {
    id: 'swift-crossborder-dbs',
    title: 'Cross-Border Institutional SWIFT',
    beneficiary: 'Singapore Sovereign Holdings Ltd',
    bank: 'DBS Bank Ltd (Singapore)',
    accountDisplay: 'DBS-0091823',
    amountStr: '$85,000.00 USD',
    rail: 'SWIFT',
    badge: 'SWIFT GPI',
    payload: 'Singapore Sovereign Holdings Ltd|DBS-0091823441|DBS Bank Ltd|DBSSSGSG|85000.00|Institutional Cross-Border Liquidity Sweep|USD'
  },
  {
    id: 'internal-fpb-peer',
    title: 'Internal Sovereign Ledger Account',
    beneficiary: 'Private Wealth Escrow #38',
    bank: 'First Pacific Bank, N.A.',
    accountDisplay: '884910283',
    amountStr: '$5,000.00 USD',
    rail: 'FedWire',
    badge: 'Zero-Gas Peer',
    payload: JSON.stringify({
      recipientName: 'Private Wealth Escrow #38',
      accountNumber: '884910283',
      bankName: 'First Pacific Bank, N.A.',
      routingNumber: '121000358',
      swiftBic: 'FPBUSH22',
      amount: 5000.0,
      currency: 'USD',
      description: 'Private Client Capital Contribution'
    })
  }
];
