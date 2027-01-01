/**
 * Canonical institutional identity and cryptographic document helpers
 * for First Pacific Bank, N.A. Official Documents, Letters & Statements.
 */
export const BANK_IDENTITY = {
  legalName: 'First Pacific Bank, N.A.',
  shortName: 'First Pacific Bank',
  monogram: 'FPB',
  division: 'Private Banking & Treasury Services',
  tagline: 'National Banking Association · Member FDIC · Equal Housing Lender',
  headquarters: '100 First Pacific Plaza, Suite 4200, San Francisco, CA 94105',
  newYorkDesk: '100 Wall Street, Suite 4800, New York, NY 10005',
  mailingAddress: 'P.O. Box 71400, San Francisco, CA 94105',
  routingNumber: '121000358',
  achRoutingNumber: '121000358',
  swiftBic: 'FPACUS33XXX',
  charterNumber: 'OCC #18642',
  fdicCertificate: 'FDIC #28491',
  nmlsId: 'NMLS #418205',
  phone: '+1 (800) 555-0194',
  email: 'treasury@firstpacificbank.com',
  website: 'https://firstpacificbank.com',
  palette: {
    navy: '#0B1F3A',
    navySoft: '#16325C',
    brass: '#9A7B3E',
    brassLight: '#C5A96A',
    ink: '#111827',
    muted: '#4B5563',
    subtle: '#6B7280',
    rule: '#D8DEE6',
    paper: '#FFFFFF',
    paperTint: '#F8F9FB',
    verified: '#065F46',
    verifiedBg: '#ECFDF5',
    stampBlue: '#1B3B6F',
    stampCrimson: '#7F1D1D',
  },
  signatories: {
    treasury: {
      name: 'Margaret E. Thornton',
      title: 'Senior Vice President, Treasury Operations',
      division: 'Institutional Deposit & Settlement Services',
    },
    compliance: {
      name: 'David R. Castellano',
      title: 'Chief Compliance & Records Officer',
      division: 'Regulatory Assurance & Client Verification',
    },
    privateBanking: {
      name: 'Sarah L. Sterling',
      title: 'Managing Director, Private Client Services',
      division: 'First Pacific Private Banking',
    },
  },
} as const;

/**
 * Generates a deterministic, realistic institutional document reference number.
 */
export function formatDocumentReference(
  docTypeCode: string,
  seed: string,
  date: Date = new Date()
): string {
  const cleanCode = String(docTypeCode || 'DOC')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const suffix = (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(-6);
  return `FPB-${cleanCode}-${year}${month}-${suffix}`;
}

/**
 * Computes a real SHA-256 hex digest using the browser Web Crypto API,
 * falling back to a deterministic 64-char hex digest only when SubtleCrypto is unavailable.
 */
export async function computeDocumentDigest(canonicalPayload: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(canonicalPayload);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {}
  // Deterministic fallback (non-cryptographic) only in environments lacking SubtleCrypto
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < canonicalPayload.length; i++) {
    const ch = canonicalPayload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `${part(h1)}${part(h2)}${part(h1 ^ h2)}${part(h1 + h2)}${part(h2 ^ 0x517cc1b7)}${part(h1 ^ 0x27d4eb2f)}${part(h1 * 3)}${part(h2 * 5)}`;
}

/**
 * Builds the verification URL encoded into QR verification blocks across letters & statements.
 */
export function buildDocumentVerifyUrl(params: {
  ref: string;
  docType: string;
  digest?: string;
}): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : BANK_IDENTITY.website;
  const qs = new URLSearchParams({
    ref: params.ref,
    type: params.docType,
    ...(params.digest ? { sha256: params.digest.slice(0, 16) } : {}),
  });
  return `${origin}/verify?${qs.toString()}`;
}

/**
 * Escapes untrusted strings before interpolation into printable HTML templates.
 */
export function escapeDocumentHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
