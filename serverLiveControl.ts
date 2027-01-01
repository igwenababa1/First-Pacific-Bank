export type AnnouncementSeverity = 'info' | 'upgrade' | 'warning' | 'critical';

export interface LiveAnnouncementConfig {
  enabled: boolean;
  id: string;
  title: string;
  message: string;
  severity: AnnouncementSeverity;
  ctaLabel?: string;
  ctaHref?: string;
  dismissible: boolean;
  expiresAt?: string | null;
  updatedAt: string;
  updatedBy?: string;
}

export interface PlatformCopyConfig {
  brandName?: string;
  bankTagline?: string;
  maintenanceTitle?: string;
  maintenanceMessage?: string;
  maintenanceEta?: string;
  supportEmail?: string;
  supportPhone?: string;
  complianceFooter?: string;
  featureLockedTitle?: string;
  featureLockedMessage?: string;
}

export interface SystemConfigRevision {
  revisionId: string;
  version: number;
  summary: string;
  changedKeys: string[];
  updatedBy: string;
  updatedAt: string;
  snapshot: Record<string, any>;
}

export interface ControlledModuleSpec {
  key: string;
  label: string;
  category: 'Core Banking' | 'Wealth & Payments' | 'Identity & Services' | 'Security';
  description: string;
}

export const CONTROLLED_MODULE_SPECS: ControlledModuleSpec[] = [
  { key: 'loans', label: 'Loans & Credit', category: 'Core Banking', description: 'Loan showcase, calculator, and credit application desk.' },
  { key: 'transfers', label: 'Transfers & Wires', category: 'Core Banking', description: 'Internal transfers, ACH, Fedwire, and peer payouts.' },
  { key: 'bill-pay', label: 'Bill Pay', category: 'Core Banking', description: 'Recurring bill payments and payee management.' },
  { key: 'cards', label: 'Cards & Controls', category: 'Core Banking', description: 'Virtual and physical card management and freeze controls.' },
  { key: 'invest', label: 'Investments & Crypto', category: 'Wealth & Payments', description: 'Wealth management, stocks, and digital asset desks.' },
  { key: 'gift-cards', label: 'Gift Cards', category: 'Wealth & Payments', description: 'Retail gift card catalog and distributor checkout.' },
  { key: 'utility-bills', label: 'Utility Bills', category: 'Wealth & Payments', description: 'US carrier, energy, water, and telecom bill settlement.' },
  { key: 'wallets', label: 'Virtual Wallets', category: 'Wealth & Payments', description: 'External card rails and virtual wallet accounts.' },
  { key: 'rewards', label: 'Rewards & Perks', category: 'Wealth & Payments', description: 'Cashback offers, partner perks, and seasonal gifts.' },
  { key: 'id-me', label: 'ID.me Identity Hub', category: 'Identity & Services', description: 'Identity verification, credentials, and regional filing.' },
  { key: 'support', label: 'Support & Concierge', category: 'Identity & Services', description: 'Live chat, secure mailbox, and case filing.' },
  { key: 'security', label: 'Security Center', category: 'Security', description: 'MFA, device trust, and login protection controls.' },
];

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const DEEP_MERGE_KEYS = new Set([
  'globalDesignEngine',
  'ultraModernBankFeatures',
  'accessibilitySettings',
  'emergencyLock',
  'liveAnnouncement',
  'platformCopy',
  'emailGatewayConfig',
  'smsGatewayConfig',
]);

function isPlainObject(val: unknown): val is Record<string, any> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function sanitizeSafeUrl(value: unknown, allowRelative = true): string {
  const raw = sanitizeText(value, 512);
  if (!raw) return '';
  if (allowRelative && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeInternalOrHttpsHref(value: unknown): string {
  const raw = sanitizeText(value, 300);
  if (!raw) return '';
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeAnnouncementPayload(
  raw: any,
  updatedBy: string
): LiveAnnouncementConfig {
  const severities: AnnouncementSeverity[] = ['info', 'upgrade', 'warning', 'critical'];
  const severity: AnnouncementSeverity = severities.includes(raw?.severity)
    ? raw.severity
    : 'info';
  const enabled = Boolean(raw?.enabled);
  const title = sanitizeText(raw?.title, 120);
  const message = sanitizeText(raw?.message, 420);
  const ctaLabel = sanitizeText(raw?.ctaLabel, 48);
  const ctaHref = sanitizeInternalOrHttpsHref(raw?.ctaHref);
  const expiresAtRaw = typeof raw?.expiresAt === 'string' ? raw.expiresAt.trim() : '';
  const expiresAt = expiresAtRaw && !Number.isNaN(Date.parse(expiresAtRaw)) ? new Date(expiresAtRaw).toISOString() : null;

  return {
    enabled: enabled && Boolean(title || message),
    id: sanitizeText(raw?.id, 64) || `ann_${Date.now()}`,
    title,
    message,
    severity,
    ctaLabel: ctaLabel || undefined,
    ctaHref: ctaHref || undefined,
    dismissible: raw?.dismissible !== false,
    expiresAt,
    updatedAt: new Date().toISOString(),
    updatedBy: sanitizeText(updatedBy, 120) || 'Admin',
  };
}

function sanitizeRecursive(input: any, depth = 0): any {
  if (depth > 5) return undefined;
  if (input === null || input === undefined) return input;
  const t = typeof input;
  if (t === 'boolean') return input;
  if (t === 'number') return Number.isFinite(input) ? input : undefined;
  if (t === 'string') return sanitizeText(input, 4000);
  if (Array.isArray(input)) {
    return input
      .slice(0, 120)
      .map((item) => sanitizeRecursive(item, depth + 1))
      .filter((item) => item !== undefined);
  }
  if (isPlainObject(input)) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(input)) {
      if (DANGEROUS_KEYS.has(k)) continue;
      if (k === 'backgroundImageUrl' || k === 'emailBannerUrl' || k === 'activeBankingBackgroundUrl') {
        const cleanUrl = sanitizeSafeUrl(v, true);
        if (cleanUrl || v === '') out[k] = cleanUrl;
        continue;
      }
      if (k === 'ctaHref') {
        const cleanHref = sanitizeInternalOrHttpsHref(v);
        out[k] = cleanHref || undefined;
        continue;
      }
      const nextVal = sanitizeRecursive(v, depth + 1);
      if (nextVal !== undefined) out[k] = nextVal;
    }
    return out;
  }
  return undefined;
}

export function sanitizeLiveControlPatch(rawBody: any): Record<string, any> {
  if (!isPlainObject(rawBody)) return {};
  // Support both `{ options: {...} }` (legacy wrapper) and flat `{ ... }` payloads cleanly
  const source =
    isPlainObject(rawBody.options) && Object.keys(rawBody).every((k) => k === 'options' || k === 'summary')
      ? rawBody.options
      : isPlainObject(rawBody.patch)
        ? rawBody.patch
        : rawBody;

  const cleaned = sanitizeRecursive(source);
  if (!isPlainObject(cleaned)) return {};

  // Strip server-owned metadata fields that callers cannot spoof
  delete cleaned.summary;
  delete cleaned.configVersion;
  delete cleaned.options;

  if (cleaned.globalDisabledFeatures !== undefined) {
    if (Array.isArray(cleaned.globalDisabledFeatures)) {
      cleaned.globalDisabledFeatures = Array.from(
        new Set(
          cleaned.globalDisabledFeatures
            .map((k: any) => sanitizeText(k, 64).toLowerCase())
            .filter(Boolean)
        )
      );
    } else {
      delete cleaned.globalDisabledFeatures;
    }
  }

  if (isPlainObject(cleaned.platformCopy)) {
    const pc = cleaned.platformCopy;
    cleaned.platformCopy = {
      ...(pc.brandName !== undefined ? { brandName: sanitizeText(pc.brandName, 80) } : {}),
      ...(pc.bankTagline !== undefined ? { bankTagline: sanitizeText(pc.bankTagline, 160) } : {}),
      ...(pc.maintenanceTitle !== undefined ? { maintenanceTitle: sanitizeText(pc.maintenanceTitle, 100) } : {}),
      ...(pc.maintenanceMessage !== undefined ? { maintenanceMessage: sanitizeText(pc.maintenanceMessage, 400) } : {}),
      ...(pc.maintenanceEta !== undefined ? { maintenanceEta: sanitizeText(pc.maintenanceEta, 80) } : {}),
      ...(pc.supportEmail !== undefined ? { supportEmail: sanitizeText(pc.supportEmail, 120) } : {}),
      ...(pc.supportPhone !== undefined ? { supportPhone: sanitizeText(pc.supportPhone, 40) } : {}),
      ...(pc.complianceFooter !== undefined ? { complianceFooter: sanitizeText(pc.complianceFooter, 260) } : {}),
      ...(pc.featureLockedTitle !== undefined ? { featureLockedTitle: sanitizeText(pc.featureLockedTitle, 100) } : {}),
      ...(pc.featureLockedMessage !== undefined ? { featureLockedMessage: sanitizeText(pc.featureLockedMessage, 320) } : {}),
    };
  }

  return cleaned;
}

export function deepMergeSystemOptions(
  base: Record<string, any>,
  patch: Record<string, any>
): Record<string, any> {
  const result: Record<string, any> = { ...(isPlainObject(base) ? base : {}) };
  for (const [key, val] of Object.entries(patch || {})) {
    if (DANGEROUS_KEYS.has(key)) continue;
    if (DEEP_MERGE_KEYS.has(key) && isPlainObject(val)) {
      result[key] = {
        ...(isPlainObject(result[key]) ? result[key] : {}),
        ...val,
      };
    } else {
      result[key] = val;
    }
  }
  return result;
}

export function computeChangedPaths(
  before: Record<string, any>,
  after: Record<string, any>,
  prefix = ''
): string[] {
  const changes: string[] = [];
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  for (const key of keys) {
    if (key === 'updatedAt' || key === 'updatedBy' || key === 'configVersion') continue;
    const prevVal = before?.[key];
    const nextVal = after?.[key];
    if (JSON.stringify(prevVal) === JSON.stringify(nextVal)) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(prevVal) && isPlainObject(nextVal) && !prefix.includes('.')) {
      const nested = computeChangedPaths(prevVal, nextVal, path);
      changes.push(...(nested.length ? nested : [path]));
    } else {
      changes.push(path);
    }
  }
  return changes.slice(0, 40);
}

export function cloneSerializableSnapshot(obj: Record<string, any>): Record<string, any> {
  try {
    return JSON.parse(JSON.stringify(obj || {}));
  } catch {
    return {};
  }
}

export function makeRevisionId(version: number): string {
  return `REV-${version}-${Date.now().toString(36).toUpperCase()}`;
}
