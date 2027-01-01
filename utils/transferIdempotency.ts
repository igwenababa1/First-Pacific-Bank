/**
 * Universal User-Scoped Transfer & Payment Idempotency Guard
 *
 * Prevents customers from accidentally executing duplicate transfers, payments,
 * wires, deposits, withdrawals, or QR settlements at the same millisecond,
 * second, minute, or hour — across rapid clicks, reloads, and browser tabs.
 *
 * Every lock is strictly scoped to the authenticated user (userId / normalized
 * email), so the guard always recognizes your own account and never collides
 * with other users.
 */

export const DUPLICATE_WINDOW_MS = 60 * 60 * 1000; // 1 full hour (3,600,000 ms)
const STORAGE_KEY = 'fpb_tx_idempotency_ledger_v1';
const MAX_STORED_RECORDS = 150;

export interface TransferGuardInput {
  userKey: string; // Authenticated user email or userId
  operation?: string; // e.g., 'TX', 'WIRE', 'QR', 'DEPOSIT', 'WITHDRAW', 'GIFTCARD'
  sourceAccountId?: string;
  recipientKey?: string; // Email, account number, phone, or normalized recipient name
  recipientLabel?: string; // Friendly name for user-facing error messages
  amount: number;
  fee?: number;
  complianceFee?: number;
  currency?: string;
  type?: 'debit' | 'credit' | 'transfer' | string;
}

interface StoredGuardRecord {
  fingerprint: string;
  idempotencyKey: string;
  userKey: string;
  amountFormatted: string;
  recipientLabel: string;
  referenceId?: string;
  status: 'in_flight' | 'completed';
  createdAtMs: number;
  completedAtMs?: number;
}

export type TransferGuardResult =
  | {
      allowed: true;
      fingerprint: string;
      idempotencyKey: string;
    }
  | {
      allowed: false;
      code: 'DUPLICATE_IN_FLIGHT' | 'DUPLICATE_RECENT';
      fingerprint: string;
      existingRef?: string;
      elapsedLabel: string;
      message: string;
    };

// Synchronous same-tab in-flight mutex (blocks double-clicks in < 1ms)
const inFlightMutex = new Map<string, StoredGuardRecord>();

function normalizeStr(val: unknown): string {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function stableHashHex(input: string): string {
  // Fast deterministic 64-bit-style dual FNV-1a hex hash (no async SubtleCrypto delay!)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${p1}${p2}`;
}

function formatElapsed(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  if (sec < 5) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  return `${hr}h ago`;
}

function formatMoney(amount: number, currency = 'USD'): string {
  try {
    return Number(amount || 0).toLocaleString('en-US', {
      style: 'currency',
      currency: currency.toUpperCase() || 'USD',
    });
  } catch {
    return `$${Number(amount || 0).toFixed(2)}`;
  }
}

function readPersistedRecords(): StoredGuardRecord[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - DUPLICATE_WINDOW_MS;
    // Prune stale entries older than 1 hour automatically
    return parsed.filter(
      (rec: StoredGuardRecord) =>
        rec &&
        typeof rec.fingerprint === 'string' &&
        typeof rec.createdAtMs === 'number' &&
        (rec.completedAtMs ?? rec.createdAtMs) >= cutoff
    );
  } catch {
    return [];
  }
}

function writePersistedRecords(records: StoredGuardRecord[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const trimmed = records.slice(0, MAX_STORED_RECORDS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function buildTransferFingerprint(input: TransferGuardInput): {
  fingerprint: string;
  idempotencyKey: string;
  amountFormatted: string;
  recipientLabel: string;
  userKey: string;
} {
  const userKey = normalizeStr(input.userKey) || 'anonymous_client';
  const op = normalizeStr(input.operation || 'tx').replace(/[^a-z0-9_-]/g, '');
  const srcId = normalizeStr(input.sourceAccountId || 'default');
  const recKey = normalizeStr(input.recipientKey || input.recipientLabel || 'self');
  const currency = normalizeStr(input.currency || 'usd').toUpperCase();
  const txType = normalizeStr(input.type || 'debit');
  const amountCents = Math.round((Number(input.amount) || 0) * 100);
  const feeCents = Math.round(((Number(input.fee) || 0) + (Number(input.complianceFee) || 0)) * 100);

  const canonical = [
    userKey,
    op,
    txType,
    srcId,
    recKey,
    currency,
    String(amountCents),
    String(feeCents),
  ].join('|');

  const hash = stableHashHex(canonical);
  // Hour-bucketed deterministic key so retries across tabs/reloads share the same server key
  const hourBucket = Math.floor(Date.now() / DUPLICATE_WINDOW_MS);
  const fingerprint = `fp_${hash}`;
  const idempotencyKey = `fpb_${op || 'tx'}_${hash}_${hourBucket}`;

  return {
    fingerprint,
    idempotencyKey,
    amountFormatted: formatMoney(input.amount, currency),
    recipientLabel: String(input.recipientLabel || input.recipientKey || 'recipient').trim(),
    userKey,
  };
}

/**
 * Synchronously checks in-flight mutex AND 60-minute persistent ledger for this user.
 * If allowed, immediately reserves an in-flight lock to block double-clicks/double-taps.
 */
export function acquireTransferGuard(input: TransferGuardInput): TransferGuardResult {
  const now = Date.now();
  const { fingerprint, idempotencyKey, amountFormatted, recipientLabel, userKey } =
    buildTransferFingerprint(input);

  // 1. Check synchronous in-flight mutex (blocks same-millisecond double click / Enter)
  const inFlight = inFlightMutex.get(fingerprint);
  if (inFlight && now - inFlight.createdAtMs < 60_000) {
    const elapsedLabel = formatElapsed(now - inFlight.createdAtMs);
    return {
      allowed: false,
      code: 'DUPLICATE_IN_FLIGHT',
      fingerprint,
      existingRef: inFlight.referenceId,
      elapsedLabel,
      message: `Duplicate prevented: an identical ${amountFormatted} transfer to ${recipientLabel} is already processing (${elapsedLabel}). Please wait and do not submit twice.`,
    };
  }

  // 2. Check persistent 60-minute rolling duplicate window (across reloads & tabs!)
  const persisted = readPersistedRecords();
  const recentMatch = persisted.find(
    (rec) =>
      rec.fingerprint === fingerprint &&
      rec.userKey === userKey &&
      (now - (rec.completedAtMs ?? rec.createdAtMs)) < DUPLICATE_WINDOW_MS
  );

  if (recentMatch) {
    const elapsedLabel = formatElapsed(now - (recentMatch.completedAtMs ?? recentMatch.createdAtMs));
    const refNote = recentMatch.referenceId ? ` (Ref: ${recentMatch.referenceId})` : '';
    const isProcessing = recentMatch.status === 'in_flight' && now - recentMatch.createdAtMs < 60_000;
    if (isProcessing || recentMatch.status === 'completed') {
      return {
        allowed: false,
        code: isProcessing ? 'DUPLICATE_IN_FLIGHT' : 'DUPLICATE_RECENT',
        fingerprint,
        existingRef: recentMatch.referenceId,
        elapsedLabel,
        message: isProcessing
          ? `Duplicate prevented: an identical ${amountFormatted} transfer to ${recipientLabel} is currently processing (${elapsedLabel}).`
          : `Duplicate transfer blocked: you already submitted ${amountFormatted} to ${recipientLabel} ${elapsedLabel}${refNote}. Wait 1 hour or change the amount/recipient to avoid a double charge.`,
      };
    }
  }

  // 3. Reserve lock synchronously right now before any await runs!
  const record: StoredGuardRecord = {
    fingerprint,
    idempotencyKey,
    userKey,
    amountFormatted,
    recipientLabel,
    status: 'in_flight',
    createdAtMs: now,
  };
  inFlightMutex.set(fingerprint, record);
  const cleaned = persisted.filter((r) => !(r.fingerprint === fingerprint && r.userKey === userKey));
  writePersistedRecords([record, ...cleaned]);

  return {
    allowed: true,
    fingerprint,
    idempotencyKey,
  };
}

/** Mark transfer/payment as completed and lock identical repeats for a full 60 minutes. */
export function commitTransferGuard(fingerprint: string, referenceId?: string): void {
  const existing = inFlightMutex.get(fingerprint);
  inFlightMutex.delete(fingerprint);

  const now = Date.now();
  const persisted = readPersistedRecords();
  const idx = persisted.findIndex((r) => r.fingerprint === fingerprint);
  if (idx >= 0) {
    persisted[idx] = {
      ...persisted[idx],
      status: 'completed',
      referenceId: referenceId || persisted[idx].referenceId,
      completedAtMs: now,
    };
    writePersistedRecords(persisted);
  } else if (existing) {
    writePersistedRecords([
      {
        ...existing,
        status: 'completed',
        referenceId,
        completedAtMs: now,
      },
      ...persisted,
    ]);
  }
}

/** Release lock when a transfer is declined, fails validation, or is cancelled/undone. */
export function releaseTransferGuard(fingerprint: string): void {
  inFlightMutex.delete(fingerprint);
  const persisted = readPersistedRecords();
  const next = persisted.filter((r) => r.fingerprint !== fingerprint);
  if (next.length !== persisted.length) {
    writePersistedRecords(next);
  }
}

/** Safely deduplicate transactions so optimistic + Firestore/Socket pushes never show twice. */
export function dedupeTransactionsById<T extends { id?: string }>(list: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of list) {
    if (!item) continue;
    const key = String(item.id || '');
    if (key) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    out.push(item);
  }
  return out;
}
