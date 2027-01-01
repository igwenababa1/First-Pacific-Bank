export const DEFAULT_CURRENCY = 'USD' as const;

export const CURRENCY_EXPONENTS: Readonly<Record<string, number>> = Object.freeze({
  USD: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  AUD: 2,
  CHF: 2,
  NZD: 2,
  SGD: 2,
  HKD: 2,
  SEK: 2,
  NOK: 2,
  DKK: 2,
  MXN: 2,
  BRL: 2,
  INR: 2,
  CNY: 2,
  NGN: 2,
  ZAR: 2,
  KES: 2,
  GHS: 2,
  AED: 2,
  SAR: 2,
  JPY: 0,
  KRW: 0,
  VND: 0,
  CLP: 0,
  BHD: 3,
  KWD: 3,
  OMR: 3,
  JOD: 3,
});

export function normalizeCurrency(currency?: string | null): string {
  const code = String(currency || DEFAULT_CURRENCY).trim().toUpperCase().slice(0, 6);
  return /^[A-Z]{3}$/.test(code) ? code : DEFAULT_CURRENCY;
}

export function getCurrencyExponent(currency?: string | null): number {
  const code = normalizeCurrency(currency);
  return Object.prototype.hasOwnProperty.call(CURRENCY_EXPONENTS, code)
    ? CURRENCY_EXPONENTS[code]
    : 2;
}

export function assertSafeMinorInt(value: unknown, label = 'amountMinor'): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || !Number.isSafeInteger(value)) {
    throw new Error(`Invalid integer minor unit for ${label}.`);
  }
  return value;
}

/**
 * Converts a major-unit monetary value (e.g. "19.99" or 19.99 USD) into an exact
 * integer minor unit (1999 cents) using decimal string parsing to prevent IEEE-754 drift.
 */
export function toMinorUnits(amount: number | string, currency: string = DEFAULT_CURRENCY): number {
  const exponent = getCurrencyExponent(currency);
  const raw = typeof amount === 'number'
    ? (Number.isFinite(amount) ? amount.toFixed(exponent) : '')
    : String(amount).trim().replace(/,/g, '');

  if (!raw) {
    throw new Error('Monetary amount must be a finite number.');
  }

  const match = raw.match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if (!match) {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      throw new Error('Monetary amount must be a valid decimal number.');
    }
    return toMinorUnits(parsed.toFixed(exponent), currency);
  }

  const sign = match[1] === '-' ? -1 : 1;
  const wholePart = match[2];
  const fracRaw = match[3] || '';

  let minorStr: string;
  let roundUp = false;
  if (exponent === 0) {
    minorStr = wholePart;
    roundUp = fracRaw.length > 0 && Number(fracRaw[0]) >= 5;
  } else if (fracRaw.length <= exponent) {
    minorStr = wholePart + fracRaw.padEnd(exponent, '0');
  } else {
    minorStr = wholePart + fracRaw.slice(0, exponent);
    roundUp = Number(fracRaw[exponent]) >= 5;
  }

  const base = Number(minorStr) + (roundUp ? 1 : 0);
  const result = base === 0 ? 0 : sign * base;
  return assertSafeMinorInt(result, 'toMinorUnits');
}

export function fromMinorUnits(amountMinor: number, currency: string = DEFAULT_CURRENCY): number {
  const safe = assertSafeMinorInt(amountMinor, 'fromMinorUnits');
  const exponent = getCurrencyExponent(currency);
  if (exponent === 0) return safe;
  const factor = 10 ** exponent;
  return Number((safe / factor).toFixed(exponent));
}

export function addMinor(a: number, b: number): number {
  return assertSafeMinorInt(assertSafeMinorInt(a, 'addMinor.a') + assertSafeMinorInt(b, 'addMinor.b'), 'addMinor.result');
}

export function subtractMinor(a: number, b: number): number {
  return assertSafeMinorInt(assertSafeMinorInt(a, 'subtractMinor.a') - assertSafeMinorInt(b, 'subtractMinor.b'), 'subtractMinor.result');
}

export function formatMinorUnits(
  amountMinor: number,
  currency: string = DEFAULT_CURRENCY,
  options?: { showCode?: boolean; signed?: boolean }
): string {
  const code = normalizeCurrency(currency);
  const safe = assertSafeMinorInt(amountMinor, 'formatMinorUnits');
  const exponent = getCurrencyExponent(code);
  const absMajor = fromMinorUnits(Math.abs(safe), code);

  let formatted: string;
  try {
    formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: exponent,
      maximumFractionDigits: exponent,
    }).format(absMajor);
  } catch {
    formatted = `$${absMajor.toLocaleString('en-US', {
      minimumFractionDigits: exponent,
      maximumFractionDigits: exponent,
    })}`;
  }

  const signPrefix = safe < 0 ? '-' : options?.signed && safe > 0 ? '+' : '';
  const suffix = options?.showCode ? ` ${code}` : '';
  return `${signPrefix}${formatted}${suffix}`;
}

export function formatMinorCompact(amountMinor: number, currency: string = DEFAULT_CURRENCY): string {
  const code = normalizeCurrency(currency);
  const exponent = getCurrencyExponent(code);
  if (exponent === 2) return `${amountMinor.toLocaleString('en-US')}¢`;
  return `${amountMinor.toLocaleString('en-US')} minor`;
}

export function generateIdempotencyKey(prefix = 'fpb'): string {
  const rand =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}-${rand}`;
}
