import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  DEFAULT_CURRENCY,
  addMinor,
  assertSafeMinorInt,
  formatMinorUnits,
  fromMinorUnits,
  normalizeCurrency,
  subtractMinor,
  toMinorUnits,
} from './utils/money.ts';

export type AccountClass = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
export type EntrySide = 'debit' | 'credit';

export type LedgerEntryType =
  | 'opening_balance'
  | 'transfer'
  | 'own_account_transfer'
  | 'p2p_transfer'
  | 'deposit'
  | 'pending_deposit_hold'
  | 'withdrawal'
  | 'payment_settlement'
  | 'gift_card_purchase'
  | 'gift_card_refund'
  | 'admin_credit'
  | 'admin_debit'
  | 'manual_adjustment'
  | 'reversal';

export interface LedgerAccountRef {
  code: string;
  name: string;
  accountClass: AccountClass;
  currency: string;
  ownerUserId?: string;
  ownerEmail?: string;
  accountId?: string;
}

export interface LedgerLine {
  lineNumber: number;
  accountCode: string;
  accountName: string;
  accountClass: AccountClass;
  side: EntrySide;
  amountMinor: number;
  currency: string;
  ownerUserId?: string;
  ownerEmail?: string;
  accountId?: string;
  memo?: string;
}

export interface ImmutableJournalEntry {
  readonly entryId: string;
  readonly sequenceNumber: number;
  readonly type: LedgerEntryType;
  readonly status: 'posted';
  readonly currency: string;
  readonly totalDebitMinor: number;
  readonly totalCreditMinor: number;
  readonly description: string;
  readonly referenceNumber: string;
  readonly externalTxId?: string;
  readonly idempotencyKey?: string;
  readonly reversesEntryId?: string;
  readonly postedAt: string;
  readonly postedBy: string;
  readonly postedByRole: string;
  readonly sourceChannel: string;
  readonly lines: ReadonlyArray<Readonly<LedgerLine>>;
  readonly prevHash: string;
  readonly entryHash: string;
  readonly metadata?: Readonly<Record<string, string | number | boolean>>;
}

export interface ReversalLinkRecord {
  originalEntryId: string;
  reversalEntryId: string;
  reason: string;
  reversedBy: string;
  reversedByRole: string;
  reversedAt: string;
  amountMinor: number;
  currency: string;
}

export interface IdempotencyRecord {
  idempotencyKey: string;
  scope: string;
  actorKey: string;
  requestHash: string;
  status: 'in_flight' | 'completed';
  httpStatus?: number;
  responseBody?: any;
  createdAt: string;
  completedAt?: string;
  replayCount: number;
}

export type ReconciliationExceptionType =
  | 'balance_drift'
  | 'missing_in_ledger'
  | 'missing_in_provider'
  | 'amount_mismatch'
  | 'duplicate_reference'
  | 'chain_integrity_error';

export interface ReconciliationException {
  id: string;
  type: ReconciliationExceptionType;
  severity: 'high' | 'medium' | 'low';
  source: 'subledger' | 'gift_card_provider' | 'payment_rail' | 'webhook' | 'chain';
  reference: string;
  expectedMinor: number;
  actualMinor: number;
  varianceMinor: number;
  currency: string;
  detail: string;
  resolved: boolean;
  resolutionNote?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface ReconciliationRun {
  runId: string;
  executedAt: string;
  executedBy: string;
  currency: string;
  chainIntegrityValid: boolean;
  chainErrorCount: number;
  trialBalanceBalanced: boolean;
  totalDebitsMinor: number;
  totalCreditsMinor: number;
  trialVarianceMinor: number;
  journalCount: number;
  checkedAccounts: number;
  checkedGiftCardOrders: number;
  checkedPaymentIntents: number;
  checkedWebhooks: number;
  matchedCount: number;
  exceptionCount: number;
  unresolvedCount: number;
  exceptions: ReconciliationException[];
}

export interface TrialBalanceAccountRow {
  accountCode: string;
  accountName: string;
  accountClass: AccountClass;
  currency: string;
  debitMinor: number;
  creditMinor: number;
  netBalanceMinor: number;
  normalSide: EntrySide;
  lineCount: number;
  ownerEmail?: string;
  accountId?: string;
}

export interface CoreLedgerSnapshot {
  version: 2;
  defaultCurrency: string;
  journals: ImmutableJournalEntry[];
  reversals: ReversalLinkRecord[];
  reconciliationRuns: ReconciliationRun[];
  idempotencyRecords: IdempotencyRecord[];
  baselinedAccountKeys: string[];
}

export const COA = Object.freeze({
  CASH_CLEARING_USD: {
    code: '1010:CASH_CLEARING_USD',
    name: 'Federal Reserve & Cash Clearing (USD)',
    accountClass: 'asset' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  PAYMENT_RAIL_SETTLEMENT_USD: {
    code: '1020:PAYMENT_RAIL_SETTLEMENT_USD',
    name: 'Payment Rail Settlement Clearing (USD)',
    accountClass: 'asset' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  EXTERNAL_WIRE_TRANSIT_USD: {
    code: '1030:EXTERNAL_WIRE_TRANSIT_USD',
    name: 'External Wire & ACH Outbound Transit (USD)',
    accountClass: 'asset' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  GIFT_CARD_INVENTORY_USD: {
    code: '1040:GIFT_CARD_INVENTORY_USD',
    name: 'Digital Gift Card Provider Settlement (USD)',
    accountClass: 'asset' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  PENDING_DEPOSITS_SUSPENSE_USD: {
    code: '2150:PENDING_DEPOSITS_SUSPENSE_USD',
    name: 'Pending Deposits Suspense (USD)',
    accountClass: 'liability' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  TAX_PAYABLE_USD: {
    code: '2200:TAX_PAYABLE_USD',
    name: 'Bank & Sales Tax Payable (USD)',
    accountClass: 'liability' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  BANK_CAPITAL_USD: {
    code: '3010:BANK_CAPITAL_USD',
    name: 'Opening Balances & Bank Capital (USD)',
    accountClass: 'equity' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  TRANSFER_FEE_REVENUE_USD: {
    code: '4010:TRANSFER_FEE_REVENUE_USD',
    name: 'Transfer & Wire Fee Revenue (USD)',
    accountClass: 'revenue' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  COMPLIANCE_FEE_REVENUE_USD: {
    code: '4020:COMPLIANCE_FEE_REVENUE_USD',
    name: 'Compliance & Verification Fee Revenue (USD)',
    accountClass: 'revenue' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  GIFT_CARD_ACTIVATION_FEE_USD: {
    code: '4030:GIFT_CARD_ACTIVATION_FEE_USD',
    name: 'Gift Card Activation Fee Revenue (USD)',
    accountClass: 'revenue' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
  ADJUSTMENTS_EXPENSE_USD: {
    code: '5010:ADJUSTMENTS_EXPENSE_USD',
    name: 'Operational Adjustments & Goodwill Expense (USD)',
    accountClass: 'expense' as AccountClass,
    currency: DEFAULT_CURRENCY,
  },
});

export function customerDepositAccount(params: {
  accountId: string;
  accountName?: string;
  ownerUserId?: string;
  ownerEmail?: string;
  currency?: string;
}): LedgerAccountRef {
  const currency = normalizeCurrency(params.currency || DEFAULT_CURRENCY);
  const cleanId = String(params.accountId || 'primary').trim();
  const label = params.accountName ? `Customer Deposit · ${params.accountName}` : `Customer Deposit · ${cleanId}`;
  return {
    code: `2100:CUSTOMER_DEPOSITS_${currency}:${cleanId}`,
    name: label.slice(0, 120),
    accountClass: 'liability',
    currency,
    ownerUserId: params.ownerUserId,
    ownerEmail: params.ownerEmail ? params.ownerEmail.trim().toLowerCase() : undefined,
    accountId: cleanId,
  };
}

export function findStaticAccountRef(code: string): LedgerAccountRef | null {
  const all = Object.values(COA) as LedgerAccountRef[];
  return all.find((a) => a.code === code) || null;
}

const GENESIS_HASH = '0'.repeat(64);
const LEDGER_FILE = path.resolve(process.cwd(), '.fpb-core-ledger.json');
const MAX_STORED_JOURNALS = 2500;
const MAX_STORED_IDEMPOTENCY = 1500;
const MAX_STORED_RECON_RUNS = 40;

let initialized = false;
let journals: ImmutableJournalEntry[] = [];
let journalById = new Map<string, ImmutableJournalEntry>();
let reversalsByOriginalId = new Map<string, ReversalLinkRecord>();
let reversalsList: ReversalLinkRecord[] = [];
let reconciliationRuns: ReconciliationRun[] = [];
let idempotencyMap = new Map<string, IdempotencyRecord>();
let baselinedAccountKeys = new Set<string>();

// Optional Firestore persistence hooks wired from server.ts
let onJournalPersistHook: ((entry: ImmutableJournalEntry) => void) | null = null;
let onReversalPersistHook: ((link: ReversalLinkRecord) => void) | null = null;
let onReconPersistHook: ((run: ReconciliationRun) => void) | null = null;

export function registerLedgerPersistenceHooks(hooks: {
  onJournalPosted?: (entry: ImmutableJournalEntry) => void;
  onReversalLinked?: (link: ReversalLinkRecord) => void;
  onReconciliationCompleted?: (run: ReconciliationRun) => void;
}): void {
  if (hooks.onJournalPosted) onJournalPersistHook = hooks.onJournalPosted;
  if (hooks.onReversalLinked) onReversalPersistHook = hooks.onReversalLinked;
  if (hooks.onReconciliationCompleted) onReconPersistHook = hooks.onReconciliationCompleted;
}

function deepFreezeEntry(entry: ImmutableJournalEntry): ImmutableJournalEntry {
  const frozenLines = Object.freeze(entry.lines.map((l) => Object.freeze({ ...l })));
  const frozenMeta = entry.metadata ? Object.freeze({ ...entry.metadata }) : undefined;
  return Object.freeze({
    ...entry,
    lines: frozenLines,
    ...(frozenMeta ? { metadata: frozenMeta } : {}),
  });
}

function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalStringify).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`).join(',')}}`;
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function computeEntryHash(entry: Omit<ImmutableJournalEntry, 'entryHash'>): string {
  const payload = canonicalStringify({
    entryId: entry.entryId,
    sequenceNumber: entry.sequenceNumber,
    type: entry.type,
    status: entry.status,
    currency: entry.currency,
    totalDebitMinor: entry.totalDebitMinor,
    totalCreditMinor: entry.totalCreditMinor,
    description: entry.description,
    referenceNumber: entry.referenceNumber,
    externalTxId: entry.externalTxId || '',
    idempotencyKey: entry.idempotencyKey || '',
    reversesEntryId: entry.reversesEntryId || '',
    postedAt: entry.postedAt,
    postedBy: entry.postedBy,
    postedByRole: entry.postedByRole,
    sourceChannel: entry.sourceChannel,
    prevHash: entry.prevHash,
    lines: entry.lines.map((l) => ({
      lineNumber: l.lineNumber,
      accountCode: l.accountCode,
      accountClass: l.accountClass,
      side: l.side,
      amountMinor: l.amountMinor,
      currency: l.currency,
      accountId: l.accountId || '',
      ownerEmail: l.ownerEmail || '',
    })),
  });
  return sha256Hex(payload);
}

let saveScheduled = false;
function schedulePersistLedgerToDisk(): void {
  if (saveScheduled) return;
  saveScheduled = true;
  setTimeout(() => {
    saveScheduled = false;
    try {
      const payload: CoreLedgerSnapshot = {
        version: 2,
        defaultCurrency: DEFAULT_CURRENCY,
        journals: journals.slice(-MAX_STORED_JOURNALS),
        reversals: reversalsList.slice(-MAX_STORED_JOURNALS),
        reconciliationRuns: reconciliationRuns.slice(0, MAX_STORED_RECON_RUNS),
        idempotencyRecords: Array.from(idempotencyMap.values())
          .filter((r) => r.status === 'completed')
          .slice(-MAX_STORED_IDEMPOTENCY),
        baselinedAccountKeys: Array.from(baselinedAccountKeys),
      };
      const tmpPath = `${LEDGER_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
      fs.renameSync(tmpPath, LEDGER_FILE);
    } catch (err: any) {
      // Read-only filesystem safe fallback (remains consistent in memory)
      console.warn('[CORE_LEDGER] Disk snapshot skipped:', err?.message || err);
    }
  }, 50);
}

export function initCoreLedger(): void {
  if (initialized) return;
  initialized = true;
  try {
    if (!fs.existsSync(LEDGER_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(LEDGER_FILE, 'utf8')) as Partial<CoreLedgerSnapshot>;
    if (Array.isArray(raw.journals)) {
      journals = raw.journals
        .filter((j) => j && typeof j.entryId === 'string' && Array.isArray(j.lines))
        .sort((a, b) => Number(a.sequenceNumber || 0) - Number(b.sequenceNumber || 0))
        .map((j) => deepFreezeEntry(j as ImmutableJournalEntry));
      journalById = new Map(journals.map((j) => [j.entryId, j]));
    }
    if (Array.isArray(raw.reversals)) {
      reversalsList = raw.reversals.filter((r) => r && r.originalEntryId && r.reversalEntryId);
      reversalsByOriginalId = new Map(reversalsList.map((r) => [r.originalEntryId, r]));
    }
    if (Array.isArray(raw.reconciliationRuns)) {
      reconciliationRuns = raw.reconciliationRuns.slice(0, MAX_STORED_RECON_RUNS);
    }
    if (Array.isArray(raw.idempotencyRecords)) {
      for (const rec of raw.idempotencyRecords) {
        if (rec?.idempotencyKey && rec?.actorKey && rec?.scope) {
          idempotencyMap.set(`${rec.scope}:${rec.actorKey}:${rec.idempotencyKey}`, rec);
        }
      }
    }
    if (Array.isArray(raw.baselinedAccountKeys)) {
      baselinedAccountKeys = new Set(raw.baselinedAccountKeys.map(String));
    }
  } catch (err: any) {
    console.warn('[CORE_LEDGER] Failed to hydrate core ledger file; starting fresh:', err?.message || err);
  }
}

// ─── Deadlock-Free Multi-Account Lock Manager ────────────────────────────────
const accountLockChains = new Map<string, Promise<void>>();

function acquireSingleKeyLock(key: string): Promise<() => void> {
  const prev = accountLockChains.get(key) || Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = prev.then(() => gate);
  accountLockChains.set(key, tail);
  return prev.then(() => () => {
    release();
    if (accountLockChains.get(key) === tail) {
      accountLockChains.delete(key);
    }
  });
}

export async function withMultiAccountLocks<T>(keys: string[], task: () => Promise<T>): Promise<T> {
  const uniqueSorted = Array.from(
    new Set(keys.map((k) => String(k || '').trim().toLowerCase()).filter(Boolean))
  ).sort();
  if (uniqueSorted.length === 0) return task();

  const releases: Array<() => void> = [];
  try {
    for (const k of uniqueSorted) {
      releases.push(await acquireSingleKeyLock(k));
    }
    return await task();
  } finally {
    for (let i = releases.length - 1; i >= 0; i--) {
      releases[i]();
    }
  }
}

// ─── Universal Idempotency Engine ─────────────────────────────────────────────
export function extractIdempotencyKey(rawHeader: unknown, rawBodyKey?: unknown): string | null {
  const candidate =
    typeof rawHeader === 'string' && rawHeader.trim()
      ? rawHeader.trim()
      : typeof rawBodyKey === 'string' && rawBodyKey.trim()
        ? rawBodyKey.trim()
        : '';
  if (!candidate) return null;
  const cleaned = candidate.slice(0, 128);
  if (!/^[a-zA-Z0-9._:\-]+$/.test(cleaned)) return null;
  return cleaned;
}

const DUPLICATE_FINGERPRINT_WINDOW_MS = 60 * 60 * 1000; // 1 full hour
const recentFingerprintMap = new Map<string, { status: 'in_flight' | 'completed'; atMs: number; txRef?: string; httpStatus?: number; body?: any }>();

export async function runIdempotentOperation<T = any>(params: {
  idempotencyKey: string | null;
  scope: string;
  actorKey: string;
  payload: unknown;
  execute: () => Promise<{ status: number; body: any }>;
}): Promise<{ status: number; body: T; replayed: boolean; conflict?: boolean }> {
  initCoreLedger();

  const normActor = params.actorKey.toLowerCase().trim() || 'anonymous';
  const requestHash = sha256Hex(canonicalStringify(params.payload));
  const fpKey = `${params.scope}::${normActor}::${requestHash}`;
  const nowMs = Date.now();

  // Prune stale fingerprint entries lazily when map grows large
  if (recentFingerprintMap.size > 4000) {
    for (const [k, v] of recentFingerprintMap.entries()) {
      if (nowMs - v.atMs > DUPLICATE_FINGERPRINT_WINDOW_MS) {
        recentFingerprintMap.delete(k);
      }
    }
  }

  // 1. Check explicit Idempotency-Key match first (replay exact original response)
  const mapKey = params.idempotencyKey
    ? `${params.scope}:${normActor}:${params.idempotencyKey}`
    : null;
  if (mapKey) {
    const existing = idempotencyMap.get(mapKey);
    if (existing) {
      if (existing.requestHash !== requestHash) {
        return {
          status: 409,
          conflict: true,
          replayed: false,
          body: {
            success: false,
            code: 'IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD',
            message: 'This Idempotency-Key was already used for a different request payload. Generate a new key for a new transaction.',
          } as unknown as T,
        };
      }
      if (existing.status === 'in_flight') {
        return {
          status: 409,
          conflict: true,
          replayed: false,
          body: {
            success: false,
            code: 'DUPLICATE_TRANSFER_IN_FLIGHT',
            message: 'An identical transaction is currently processing. Please wait for completion and do not submit twice.',
          } as unknown as T,
        };
      }
      existing.replayCount += 1;
      schedulePersistLedgerToDisk();
      return {
        status: existing.httpStatus || 200,
        body: existing.responseBody as T,
        replayed: true,
      };
    }
  }

  // 2. Universal 60-minute semantic duplicate fingerprint guard (catches missing/new keys across tabs & retries!)
  const existingFp = recentFingerprintMap.get(fpKey);
  if (existingFp && nowMs - existingFp.atMs < DUPLICATE_FINGERPRINT_WINDOW_MS) {
    if (existingFp.status === 'in_flight') {
      return {
        status: 409,
        conflict: true,
        replayed: false,
        body: {
          success: false,
          code: 'DUPLICATE_TRANSFER_IN_FLIGHT',
          message: 'An identical transfer or payment is already processing. Duplicate execution blocked.',
        } as unknown as T,
      };
    }
    const elapsedSec = Math.max(1, Math.floor((nowMs - existingFp.atMs) / 1000));
    const elapsedLabel = elapsedSec < 60 ? `${elapsedSec}s ago` : `${Math.floor(elapsedSec / 60)}m ago`;
    const refPart = existingFp.txRef ? ` (Ref: ${existingFp.txRef})` : '';
    return {
      status: 409,
      conflict: true,
      replayed: false,
      body: {
        success: false,
        code: 'DUPLICATE_TRANSFER_BLOCKED',
        existingReference: existingFp.txRef,
        message: `Duplicate transaction blocked: an identical request for your account was already completed ${elapsedLabel}${refPart}. To protect your funds, identical repeats are blocked for 60 minutes.`,
      } as unknown as T,
    };
  }

  // 3. Reserve both in-flight locks synchronously before awaiting execute()
  recentFingerprintMap.set(fpKey, { status: 'in_flight', atMs: nowMs });

  const record: IdempotencyRecord | null = mapKey
    ? {
        idempotencyKey: params.idempotencyKey!,
        scope: params.scope,
        actorKey: normActor,
        requestHash,
        status: 'in_flight',
        createdAt: new Date().toISOString(),
        replayCount: 0,
      }
    : null;
  if (mapKey && record) {
    idempotencyMap.set(mapKey, record);
  }

  try {
    const out = await params.execute();
    if (out.status >= 200 && out.status < 300) {
      const txRef =
        out.body?.transaction?.id ||
        out.body?.transaction?.referenceNumber ||
        out.body?.id ||
        undefined;
      recentFingerprintMap.set(fpKey, {
        status: 'completed',
        atMs: Date.now(),
        txRef: typeof txRef === 'string' ? txRef : undefined,
        httpStatus: out.status,
        body: out.body,
      });
      if (record) {
        record.status = 'completed';
        record.httpStatus = out.status;
        record.responseBody = out.body;
        record.completedAt = new Date().toISOString();
        if (idempotencyMap.size > MAX_STORED_IDEMPOTENCY) {
          const oldestKey = idempotencyMap.keys().next().value;
          if (oldestKey) idempotencyMap.delete(oldestKey);
        }
        schedulePersistLedgerToDisk();
      }
    } else {
      // Allow retrying safely after deterministic 4xx / 5xx rejection
      recentFingerprintMap.delete(fpKey);
      if (mapKey) idempotencyMap.delete(mapKey);
    }
    return { ...out, replayed: false };
  } catch (err) {
    recentFingerprintMap.delete(fpKey);
    if (mapKey) idempotencyMap.delete(mapKey);
    throw err;
  }
}

// ─── Balanced Double-Entry Posting ────────────────────────────────────────────
export interface JournalLineInput {
  account: LedgerAccountRef;
  side: EntrySide;
  amountMinor: number;
  memo?: string;
}

export function postDoubleEntryJournal(params: {
  type: LedgerEntryType;
  currency?: string;
  description: string;
  referenceNumber: string;
  externalTxId?: string;
  idempotencyKey?: string;
  reversesEntryId?: string;
  postedBy: string;
  postedByRole: string;
  sourceChannel: string;
  lines: JournalLineInput[];
  metadata?: Record<string, string | number | boolean>;
}): ImmutableJournalEntry {
  initCoreLedger();

  const currency = normalizeCurrency(params.currency || DEFAULT_CURRENCY);
  if (!Array.isArray(params.lines) || params.lines.length < 2) {
    throw new Error('DOUBLE_ENTRY_ERROR: Journal entry requires at least 2 lines.');
  }

  let totalDebitMinor = 0;
  let totalCreditMinor = 0;
  const builtLines: LedgerLine[] = params.lines.map((line, idx) => {
    const amountMinor = assertSafeMinorInt(line.amountMinor, `line[${idx}].amountMinor`);
    if (amountMinor <= 0) {
      throw new Error(`DOUBLE_ENTRY_ERROR: Line ${idx + 1} amountMinor must be positive.`);
    }
    const lineCurrency = normalizeCurrency(line.account.currency || currency);
    if (lineCurrency !== currency) {
      throw new Error(
        `CURRENCY_MISMATCH: Line ${idx + 1} uses ${lineCurrency}, expected journal currency ${currency}.`
      );
    }
    if (line.side === 'debit') {
      totalDebitMinor = addMinor(totalDebitMinor, amountMinor);
    } else {
      totalCreditMinor = addMinor(totalCreditMinor, amountMinor);
    }
    return {
      lineNumber: idx + 1,
      accountCode: line.account.code,
      accountName: line.account.name,
      accountClass: line.account.accountClass,
      side: line.side,
      amountMinor,
      currency,
      ...(line.account.ownerUserId ? { ownerUserId: line.account.ownerUserId } : {}),
      ...(line.account.ownerEmail ? { ownerEmail: line.account.ownerEmail.toLowerCase() } : {}),
      ...(line.account.accountId ? { accountId: line.account.accountId } : {}),
      ...(line.memo ? { memo: String(line.memo).slice(0, 180) } : {}),
    };
  });

  if (totalDebitMinor !== totalCreditMinor) {
    throw new Error(
      `UNBALANCED_JOURNAL: Debits (${totalDebitMinor}) do not equal credits (${totalCreditMinor}) in ${currency}.`
    );
  }

  const sequenceNumber = journals.length > 0 ? journals[journals.length - 1].sequenceNumber + 1 : 1;
  const prevHash = journals.length > 0 ? journals[journals.length - 1].entryHash : GENESIS_HASH;
  const entryId = `JRN-${String(sequenceNumber).padStart(6, '0')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const draft: Omit<ImmutableJournalEntry, 'entryHash'> = {
    entryId,
    sequenceNumber,
    type: params.type,
    status: 'posted',
    currency,
    totalDebitMinor,
    totalCreditMinor,
    description: String(params.description || 'Ledger posting').trim().slice(0, 260),
    referenceNumber: String(params.referenceNumber || entryId).trim().slice(0, 80),
    ...(params.externalTxId ? { externalTxId: String(params.externalTxId).slice(0, 80) } : {}),
    ...(params.idempotencyKey ? { idempotencyKey: String(params.idempotencyKey).slice(0, 128) } : {}),
    ...(params.reversesEntryId ? { reversesEntryId: String(params.reversesEntryId).slice(0, 80) } : {}),
    postedAt: new Date().toISOString(),
    postedBy: String(params.postedBy || 'system').trim().toLowerCase().slice(0, 160),
    postedByRole: String(params.postedByRole || 'system').trim().toLowerCase().slice(0, 40),
    sourceChannel: String(params.sourceChannel || 'Core Banking Engine').trim().slice(0, 80),
    lines: builtLines,
    prevHash,
    ...(params.metadata ? { metadata: params.metadata } : {}),
  };

  const entryHash = computeEntryHash(draft);
  const frozen = deepFreezeEntry({ ...draft, entryHash });

  journals.push(frozen);
  journalById.set(frozen.entryId, frozen);
  if (journals.length > MAX_STORED_JOURNALS) {
    journals = journals.slice(-MAX_STORED_JOURNALS);
  }
  schedulePersistLedgerToDisk();
  try {
    onJournalPersistHook?.(frozen);
  } catch {
    // non-fatal external persistence hook
  }

  return frozen;
}

/**
 * Ensures an existing customer account has an opening balance journal entry posted
 * so its double-entry liability sub-ledger equals its balance prior to a mutation.
 */
export function ensureAccountOpeningBaseline(params: {
  accountId: string;
  accountName?: string;
  ownerUserId?: string;
  ownerEmail?: string;
  currency?: string;
  balanceBeforeMinor: number;
  postedBy?: string;
}): ImmutableJournalEntry | null {
  initCoreLedger();
  const currency = normalizeCurrency(params.currency || DEFAULT_CURRENCY);
  const key = `${currency}:${String(params.accountId || '').trim()}`;
  if (!params.accountId || baselinedAccountKeys.has(key)) return null;

  baselinedAccountKeys.add(key);
  schedulePersistLedgerToDisk();

  const existingBal = getCustomerSubledgerBalanceMinor(params.accountId, currency);
  const diffMinor = subtractMinor(assertSafeMinorInt(params.balanceBeforeMinor), existingBal);
  if (diffMinor === 0) return null;

  const custRef = customerDepositAccount({
    accountId: params.accountId,
    accountName: params.accountName,
    ownerUserId: params.ownerUserId,
    ownerEmail: params.ownerEmail,
    currency,
  });

  const capitalRef: LedgerAccountRef =
    currency === DEFAULT_CURRENCY
      ? COA.BANK_CAPITAL_USD
      : {
          code: `3010:BANK_CAPITAL_${currency}`,
          name: `Opening Balances & Bank Capital (${currency})`,
          accountClass: 'equity',
          currency,
        };

  const absDiff = Math.abs(diffMinor);
  return postDoubleEntryJournal({
    type: 'opening_balance',
    currency,
    description: `Opening balance baseline for ${params.accountName || params.accountId}`,
    referenceNumber: `OPEN-${String(params.accountId).slice(-8).toUpperCase()}`,
    postedBy: params.postedBy || 'system',
    postedByRole: 'system',
    sourceChannel: 'Core Ledger Baseline',
    lines:
      diffMinor > 0
        ? [
            { account: capitalRef, side: 'debit', amountMinor: absDiff, memo: 'Opening equity offset' },
            { account: custRef, side: 'credit', amountMinor: absDiff, memo: 'Customer deposit opening balance' },
          ]
        : [
            { account: custRef, side: 'debit', amountMinor: absDiff, memo: 'Opening overdraft baseline' },
            { account: capitalRef, side: 'credit', amountMinor: absDiff, memo: 'Opening equity offset' },
          ],
  });
}

// ─── Balance & Trial Balance Queries ──────────────────────────────────────────
export function getCustomerSubledgerBalanceMinor(accountId: string, currency: string = DEFAULT_CURRENCY): number {
  initCoreLedger();
  const code = `2100:CUSTOMER_DEPOSITS_${normalizeCurrency(currency)}:${String(accountId || '').trim()}`;
  let balance = 0;
  for (const j of journals) {
    for (const line of j.lines) {
      if (line.accountCode === code) {
        // Liability normal balance is credit
        balance = line.side === 'credit' ? addMinor(balance, line.amountMinor) : subtractMinor(balance, line.amountMinor);
      }
    }
  }
  return balance;
}

export function computeTrialBalance(currencyFilter?: string): {
  currency: string;
  balanced: boolean;
  totalDebitsMinor: number;
  totalCreditsMinor: number;
  varianceMinor: number;
  byClassMinor: Record<AccountClass, number>;
  accounts: TrialBalanceAccountRow[];
} {
  initCoreLedger();
  const targetCurrency = currencyFilter ? normalizeCurrency(currencyFilter) : DEFAULT_CURRENCY;
  const map = new Map<string, TrialBalanceAccountRow>();
  let totalDebitsMinor = 0;
  let totalCreditsMinor = 0;

  for (const j of journals) {
    if (normalizeCurrency(j.currency) !== targetCurrency) continue;
    for (const line of j.lines) {
      const existing = map.get(line.accountCode);
      const normalSide: EntrySide =
        line.accountClass === 'asset' || line.accountClass === 'expense' ? 'debit' : 'credit';

      const row: TrialBalanceAccountRow = existing || {
        accountCode: line.accountCode,
        accountName: line.accountName,
        accountClass: line.accountClass,
        currency: line.currency,
        debitMinor: 0,
        creditMinor: 0,
        netBalanceMinor: 0,
        normalSide,
        lineCount: 0,
        ...(line.ownerEmail ? { ownerEmail: line.ownerEmail } : {}),
        ...(line.accountId ? { accountId: line.accountId } : {}),
      };

      if (line.side === 'debit') {
        row.debitMinor = addMinor(row.debitMinor, line.amountMinor);
        totalDebitsMinor = addMinor(totalDebitsMinor, line.amountMinor);
      } else {
        row.creditMinor = addMinor(row.creditMinor, line.amountMinor);
        totalCreditsMinor = addMinor(totalCreditsMinor, line.amountMinor);
      }
      row.netBalanceMinor =
        normalSide === 'debit'
          ? subtractMinor(row.debitMinor, row.creditMinor)
          : subtractMinor(row.creditMinor, row.debitMinor);
      row.lineCount += 1;
      map.set(line.accountCode, row);
    }
  }

  const byClassMinor: Record<AccountClass, number> = {
    asset: 0,
    liability: 0,
    equity: 0,
    revenue: 0,
    expense: 0,
  };
  const accounts = Array.from(map.values()).sort((a, b) => a.accountCode.localeCompare(b.accountCode));
  for (const a of accounts) {
    byClassMinor[a.accountClass] = addMinor(byClassMinor[a.accountClass], a.netBalanceMinor);
  }

  const varianceMinor = subtractMinor(totalDebitsMinor, totalCreditsMinor);
  return {
    currency: targetCurrency,
    balanced: varianceMinor === 0,
    totalDebitsMinor,
    totalCreditsMinor,
    varianceMinor,
    byClassMinor,
    accounts,
  };
}

// ─── Cryptographic Hash-Chain & Invariant Verifier ────────────────────────────
export function verifyChainIntegrity(): {
  valid: boolean;
  checkedEntries: number;
  brokenAtSequence: number | null;
  errors: Array<{ entryId: string; sequenceNumber: number; reason: string }>;
} {
  initCoreLedger();
  const errors: Array<{ entryId: string; sequenceNumber: number; reason: string }> = [];
  let prevHash = GENESIS_HASH;
  let expectedSeq = journals.length > 0 ? journals[0].sequenceNumber : 1;

  for (const entry of journals) {
    if (entry.sequenceNumber !== expectedSeq) {
      errors.push({
        entryId: entry.entryId,
        sequenceNumber: entry.sequenceNumber,
        reason: `Sequence gap: expected ${expectedSeq}, found ${entry.sequenceNumber}.`,
      });
    }
    if (entry.sequenceNumber > 1 && entry.prevHash !== prevHash) {
      errors.push({
        entryId: entry.entryId,
        sequenceNumber: entry.sequenceNumber,
        reason: 'Previous hash link mismatch.',
      });
    }
    let debitSum = 0;
    let creditSum = 0;
    for (const l of entry.lines) {
      if (l.side === 'debit') debitSum = addMinor(debitSum, l.amountMinor);
      else creditSum = addMinor(creditSum, l.amountMinor);
    }
    if (debitSum !== creditSum || debitSum !== entry.totalDebitMinor || creditSum !== entry.totalCreditMinor) {
      errors.push({
        entryId: entry.entryId,
        sequenceNumber: entry.sequenceNumber,
        reason: `Unbalanced lines (D=${debitSum}, C=${creditSum}).`,
      });
    }
    const recomputed = computeEntryHash(entry);
    if (recomputed !== entry.entryHash) {
      errors.push({
        entryId: entry.entryId,
        sequenceNumber: entry.sequenceNumber,
        reason: 'SHA-256 entry hash verification failed.',
      });
    }
    prevHash = entry.entryHash;
    expectedSeq = entry.sequenceNumber + 1;
  }

  return {
    valid: errors.length === 0,
    checkedEntries: journals.length,
    brokenAtSequence: errors.length > 0 ? errors[0].sequenceNumber : null,
    errors,
  };
}

// ─── Auditable Reversals (Immutable Mirror Entries) ───────────────────────────
export function getReversalForEntry(originalEntryId: string): ReversalLinkRecord | null {
  initCoreLedger();
  return reversalsByOriginalId.get(originalEntryId) || null;
}

export function getJournalById(entryId: string): ImmutableJournalEntry | null {
  initCoreLedger();
  return journalById.get(entryId) || null;
}

export function planReversalAccountDeltas(original: ImmutableJournalEntry): Array<{
  ownerEmail: string;
  accountId: string;
  deltaMinor: number; // positive credits customer liability, negative debits customer liability
  currency: string;
}> {
  const deltas: Array<{ ownerEmail: string; accountId: string; deltaMinor: number; currency: string }> = [];
  for (const line of original.lines) {
    if (line.accountClass === 'liability' && line.accountCode.startsWith('2100:CUSTOMER_DEPOSITS_') && line.accountId && line.ownerEmail) {
      // Flipping the original side: original credit becomes debit (-), original debit becomes credit (+)
      const deltaMinor = line.side === 'credit' ? -line.amountMinor : line.amountMinor;
      deltas.push({
        ownerEmail: line.ownerEmail.toLowerCase(),
        accountId: line.accountId,
        deltaMinor,
        currency: line.currency,
      });
    }
  }
  return deltas;
}

export function commitReversalEntry(params: {
  originalEntryId: string;
  reason: string;
  reversedBy: string;
  reversedByRole: string;
}): { reversalEntry: ImmutableJournalEntry; link: ReversalLinkRecord } {
  initCoreLedger();
  const original = journalById.get(params.originalEntryId);
  if (!original) {
    throw new Error('NOT_FOUND: Original posted journal entry does not exist.');
  }
  if (original.type === 'reversal') {
    throw new Error('CANNOT_REVERSE_REVERSAL: Post a new corrective adjustment instead of reversing a reversal entry.');
  }
  if (reversalsByOriginalId.has(original.entryId)) {
    throw new Error(`ALREADY_REVERSED: Journal entry ${original.entryId} was already reversed.`);
  }
  const cleanReason = String(params.reason || '').trim();
  if (cleanReason.length < 5) {
    throw new Error('REASON_REQUIRED: Provide an audit reason of at least 5 characters.');
  }

  const mirrorLines: JournalLineInput[] = original.lines.map((line) => {
    const accountRef: LedgerAccountRef = {
      code: line.accountCode,
      name: line.accountName,
      accountClass: line.accountClass,
      currency: line.currency,
      ...(line.ownerUserId ? { ownerUserId: line.ownerUserId } : {}),
      ...(line.ownerEmail ? { ownerEmail: line.ownerEmail } : {}),
      ...(line.accountId ? { accountId: line.accountId } : {}),
    };
    return {
      account: accountRef,
      side: line.side === 'debit' ? 'credit' : 'debit',
      amountMinor: line.amountMinor,
      memo: `Reversal of ${original.entryId}: ${cleanReason.slice(0, 100)}`,
    };
  });

  const reversalEntry = postDoubleEntryJournal({
    type: 'reversal',
    currency: original.currency,
    description: `REVERSAL of ${original.entryId} (${original.description.slice(0, 90)}) — ${cleanReason}`,
    referenceNumber: `REV-${original.referenceNumber}`.slice(0, 80),
    reversesEntryId: original.entryId,
    postedBy: params.reversedBy,
    postedByRole: params.reversedByRole,
    sourceChannel: 'Admin Reversal Console',
    lines: mirrorLines,
    metadata: {
      originalEntryId: original.entryId,
      auditReason: cleanReason.slice(0, 180),
    },
  });

  const link: ReversalLinkRecord = {
    originalEntryId: original.entryId,
    reversalEntryId: reversalEntry.entryId,
    reason: cleanReason.slice(0, 300),
    reversedBy: params.reversedBy.toLowerCase(),
    reversedByRole: params.reversedByRole.toLowerCase(),
    reversedAt: reversalEntry.postedAt,
    amountMinor: reversalEntry.totalDebitMinor,
    currency: reversalEntry.currency,
  };
  reversalsList.unshift(link);
  reversalsByOriginalId.set(link.originalEntryId, link);
  schedulePersistLedgerToDisk();
  try {
    onReversalPersistHook?.(link);
  } catch {
    // non-fatal
  }

  return { reversalEntry, link };
}

// ─── Provider Reconciliation Engine ───────────────────────────────────────────
export function runProviderReconciliation(params: {
  executedBy: string;
  accounts: Array<{ accountId: string; ownerEmail: string; balanceMajor: number; currency: string; nickname?: string }>;
  giftCardOrders: Array<{ id: string; status: string; totalCharge: number; currency?: string; debitTxId?: string }>;
  paymentIntents: Array<{ id: string; status: string; amount: number; currency?: string }>;
  webhookLogs: Array<{ id: string; status?: string; gateway?: string; payload?: any; amount?: number; reference?: string }>;
}): ReconciliationRun {
  initCoreLedger();
  const exceptions: ReconciliationException[] = [];
  let matchedCount = 0;

  const chainCheck = verifyChainIntegrity();
  if (!chainCheck.valid) {
    for (const err of chainCheck.errors.slice(0, 20)) {
      exceptions.push({
        id: `EX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'chain_integrity_error',
        severity: 'high',
        source: 'chain',
        reference: err.entryId,
        expectedMinor: 0,
        actualMinor: 0,
        varianceMinor: 0,
        currency: DEFAULT_CURRENCY,
        detail: `Sequence #${err.sequenceNumber}: ${err.reason}`,
        resolved: false,
      });
    }
  }

  const trial = computeTrialBalance(DEFAULT_CURRENCY);

  // Build quick lookup maps for ledger entries
  const byExternalTxId = new Map<string, ImmutableJournalEntry[]>();
  const byReference = new Map<string, ImmutableJournalEntry[]>();
  for (const j of journals) {
    if (j.externalTxId) {
      const list = byExternalTxId.get(j.externalTxId) || [];
      list.push(j);
      byExternalTxId.set(j.externalTxId, list);
    }
    const refList = byReference.get(j.referenceNumber) || [];
    refList.push(j);
    byReference.set(j.referenceNumber, refList);
  }

  // 1. Check customer sub-ledger balances against cached account balances
  for (const acc of params.accounts) {
    const currency = normalizeCurrency(acc.currency || DEFAULT_CURRENCY);
    const key = `${currency}:${acc.accountId}`;
    if (!baselinedAccountKeys.has(key)) {
      // Not yet mutated under double-entry baseline — count cleanly once baselined on next mutation
      matchedCount += 1;
      continue;
    }
    const expectedMinor = getCustomerSubledgerBalanceMinor(acc.accountId, currency);
    let actualMinor = 0;
    try {
      actualMinor = toMinorUnits(acc.balanceMajor, currency);
    } catch {
      actualMinor = 0;
    }
    const varianceMinor = subtractMinor(actualMinor, expectedMinor);
    if (varianceMinor !== 0) {
      exceptions.push({
        id: `EX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'balance_drift',
        severity: 'high',
        source: 'subledger',
        reference: acc.accountId,
        expectedMinor,
        actualMinor,
        varianceMinor,
        currency,
        detail: `Account ${acc.nickname || acc.accountId} (${acc.ownerEmail}) cached balance ${formatMinorUnits(actualMinor, currency)} differs from double-entry sub-ledger ${formatMinorUnits(expectedMinor, currency)}.`,
        resolved: false,
      });
    } else {
      matchedCount += 1;
    }
  }

  // 2. Reconcile Gift Card orders against ledger journal references
  const seenGcRefs = new Set<string>();
  for (const order of params.giftCardOrders) {
    const currency = normalizeCurrency(order.currency || DEFAULT_CURRENCY);
    if (seenGcRefs.has(order.id)) {
      exceptions.push({
        id: `EX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'duplicate_reference',
        severity: 'high',
        source: 'gift_card_provider',
        reference: order.id,
        expectedMinor: 0,
        actualMinor: 0,
        varianceMinor: 0,
        currency,
        detail: `Duplicate gift card order reference ${order.id} detected.`,
        resolved: false,
      });
      continue;
    }
    seenGcRefs.add(order.id);
    const matches =
      (order.debitTxId ? byExternalTxId.get(order.debitTxId) : undefined) ||
      byReference.get(order.id) ||
      [];
    const nonReversal = matches.filter((m) => m.type === 'gift_card_purchase');
    if (nonReversal.length === 0) {
      // Only flag as missing if created after ledger started recording gift card purchases
      if (journals.some((j) => j.type === 'gift_card_purchase')) {
        const expectedMinor = toMinorUnits(order.totalCharge || 0, currency);
        exceptions.push({
          id: `EX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          type: 'missing_in_ledger',
          severity: order.status === 'fulfilled' ? 'high' : 'low',
          source: 'gift_card_provider',
          reference: order.id,
          expectedMinor,
          actualMinor: 0,
          varianceMinor: -expectedMinor,
          currency,
          detail: `Gift card order ${order.id} (${order.status}) has no matching double-entry purchase posting.`,
          resolved: false,
        });
      }
      continue;
    }
    const ledgerEntry = nonReversal[0];
    const orderMinor = toMinorUnits(order.totalCharge || 0, currency);
    if (ledgerEntry.totalDebitMinor !== orderMinor) {
      exceptions.push({
        id: `EX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'amount_mismatch',
        severity: 'high',
        source: 'gift_card_provider',
        reference: order.id,
        expectedMinor: orderMinor,
        actualMinor: ledgerEntry.totalDebitMinor,
        varianceMinor: subtractMinor(ledgerEntry.totalDebitMinor, orderMinor),
        currency,
        detail: `Gift card order ${order.id} charge ${formatMinorUnits(orderMinor, currency)} differs from ledger ${formatMinorUnits(ledgerEntry.totalDebitMinor, currency)}.`,
        resolved: false,
      });
    } else {
      matchedCount += 1;
    }
  }

  // 3. Reconcile confirmed Payment Intents against ledger entries
  for (const intent of params.paymentIntents) {
    if (intent.status !== 'succeeded') continue;
    const currency = normalizeCurrency(intent.currency || DEFAULT_CURRENCY);
    const matching = journals.filter(
      (j) =>
        j.metadata?.intentId === intent.id ||
        j.referenceNumber === intent.id ||
        j.referenceNumber === `FPB-${intent.id.slice(-8).toUpperCase()}`
    );
    if (matching.length === 0) {
      const expectedMinor = toMinorUnits(intent.amount || 0, currency);
      exceptions.push({
        id: `EX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'missing_in_ledger',
        severity: 'medium',
        source: 'payment_rail',
        reference: intent.id,
        expectedMinor,
        actualMinor: 0,
        varianceMinor: -expectedMinor,
        currency,
        detail: `Succeeded payment intent ${intent.id} has no linked double-entry settlement journal yet.`,
        resolved: false,
      });
    } else {
      matchedCount += 1;
    }
  }

  // 4. Inspect failed/unresolved webhook events for reconciliation attention
  let checkedWebhooks = 0;
  for (const wh of params.webhookLogs) {
    checkedWebhooks += 1;
    const st = String(wh.status || '').toLowerCase();
    if (st === 'failed' || st === 'error' || st === 'unreconciled') {
      const amtMajor = Number(wh.amount ?? wh.payload?.amount ?? 0);
      const amtMinor = Number.isFinite(amtMajor) && amtMajor > 0 ? toMinorUnits(amtMajor, DEFAULT_CURRENCY) : 0;
      exceptions.push({
        id: `EX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        type: 'missing_in_provider',
        severity: 'medium',
        source: 'webhook',
        reference: wh.reference || wh.id,
        expectedMinor: amtMinor,
        actualMinor: 0,
        varianceMinor: amtMinor,
        currency: DEFAULT_CURRENCY,
        detail: `Webhook ${wh.id} (${wh.gateway || 'gateway'}) is in status "${wh.status}" and requires reconciliation.`,
        resolved: false,
      });
    } else {
      matchedCount += 1;
    }
  }

  const run: ReconciliationRun = {
    runId: `REC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    executedAt: new Date().toISOString(),
    executedBy: params.executedBy.toLowerCase(),
    currency: DEFAULT_CURRENCY,
    chainIntegrityValid: chainCheck.valid,
    chainErrorCount: chainCheck.errors.length,
    trialBalanceBalanced: trial.balanced,
    totalDebitsMinor: trial.totalDebitsMinor,
    totalCreditsMinor: trial.totalCreditsMinor,
    trialVarianceMinor: trial.varianceMinor,
    journalCount: journals.length,
    checkedAccounts: params.accounts.length,
    checkedGiftCardOrders: params.giftCardOrders.length,
    checkedPaymentIntents: params.paymentIntents.filter((p) => p.status === 'succeeded').length,
    checkedWebhooks,
    matchedCount,
    exceptionCount: exceptions.length,
    unresolvedCount: exceptions.filter((e) => !e.resolved).length,
    exceptions,
  };

  reconciliationRuns.unshift(run);
  if (reconciliationRuns.length > MAX_STORED_RECON_RUNS) {
    reconciliationRuns.length = MAX_STORED_RECON_RUNS;
  }
  schedulePersistLedgerToDisk();
  try {
    onReconPersistHook?.(run);
  } catch {
    // non-fatal
  }

  return run;
}

export function resolveReconciliationException(params: {
  runId: string;
  exceptionId: string;
  note: string;
  resolvedBy: string;
}): ReconciliationRun {
  initCoreLedger();
  const run = reconciliationRuns.find((r) => r.runId === params.runId);
  if (!run) throw new Error('NOT_FOUND: Reconciliation run not found.');
  const ex = run.exceptions.find((e) => e.id === params.exceptionId);
  if (!ex) throw new Error('NOT_FOUND: Reconciliation exception not found.');
  ex.resolved = true;
  ex.resolutionNote = String(params.note || 'Reviewed and cleared by administrator.').trim().slice(0, 300);
  ex.resolvedBy = params.resolvedBy.toLowerCase();
  ex.resolvedAt = new Date().toISOString();
  run.unresolvedCount = run.exceptions.filter((e) => !e.resolved).length;
  schedulePersistLedgerToDisk();
  return run;
}

// ─── Query Helpers ────────────────────────────────────────────────────────────
export function listJournalsForAdmin(filters?: {
  q?: string;
  type?: string;
  limit?: number;
  offset?: number;
}): {
  total: number;
  entries: Array<ImmutableJournalEntry & { reversalLink: ReversalLinkRecord | null }>;
} {
  initCoreLedger();
  const q = String(filters?.q || '').trim().toLowerCase();
  const type = String(filters?.type || 'all').trim().toLowerCase();
  const limit = Math.min(200, Math.max(1, Number(filters?.limit || 50)));
  const offset = Math.max(0, Number(filters?.offset || 0));

  let ordered = [...journals].reverse();
  if (type && type !== 'all') {
    ordered = ordered.filter((j) => j.type === type);
  }
  if (q) {
    ordered = ordered.filter(
      (j) =>
        j.entryId.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q) ||
        j.referenceNumber.toLowerCase().includes(q) ||
        (j.externalTxId || '').toLowerCase().includes(q) ||
        j.postedBy.toLowerCase().includes(q) ||
        j.lines.some(
          (l) =>
            l.accountCode.toLowerCase().includes(q) ||
            (l.ownerEmail || '').toLowerCase().includes(q) ||
            (l.accountId || '').toLowerCase().includes(q)
        )
    );
  }

  return {
    total: ordered.length,
    entries: ordered.slice(offset, offset + limit).map((j) => ({
      ...j,
      reversalLink: reversalsByOriginalId.get(j.entryId) || null,
    })),
  };
}

export function listJournalsForCustomer(params: {
  ownerEmail: string;
  ownerUserId?: string;
  accountIds?: string[];
  limit?: number;
}): Array<ImmutableJournalEntry & { reversalLink: ReversalLinkRecord | null; customerDeltaMinor: number }> {
  initCoreLedger();
  const normEmail = params.ownerEmail.trim().toLowerCase();
  const acctSet = new Set((params.accountIds || []).map((id) => String(id).trim()));
  const limit = Math.min(100, Math.max(1, Number(params.limit || 40)));

  const matched: Array<ImmutableJournalEntry & { reversalLink: ReversalLinkRecord | null; customerDeltaMinor: number }> = [];
  for (let i = journals.length - 1; i >= 0 && matched.length < limit; i--) {
    const j = journals[i];
    const ownedLines = j.lines.filter(
      (l) =>
        l.accountClass === 'liability' &&
        ((l.ownerEmail && l.ownerEmail === normEmail) ||
          (params.ownerUserId && l.ownerUserId === params.ownerUserId) ||
          (l.accountId && acctSet.has(l.accountId)))
    );
    if (ownedLines.length === 0) continue;

    let customerDeltaMinor = 0;
    for (const l of ownedLines) {
      customerDeltaMinor = l.side === 'credit' ? addMinor(customerDeltaMinor, l.amountMinor) : subtractMinor(customerDeltaMinor, l.amountMinor);
    }

    // Strip other users' private line metadata for strict customer isolation
    const safeLines = j.lines.map((l) => {
      const isMine =
        (l.ownerEmail && l.ownerEmail === normEmail) ||
        (params.ownerUserId && l.ownerUserId === params.ownerUserId) ||
        (l.accountId && acctSet.has(l.accountId));
      if (isMine || l.accountClass !== 'liability' || !l.ownerEmail) return l;
      return Object.freeze({
        ...l,
        accountName: 'Counterparty Deposit Account',
        accountCode: `2100:COUNTERPARTY_${l.currency}`,
        ownerEmail: undefined,
        ownerUserId: undefined,
        accountId: undefined,
      });
    });

    matched.push({
      ...j,
      lines: safeLines,
      reversalLink: reversalsByOriginalId.get(j.entryId) || null,
      customerDeltaMinor,
    });
  }
  return matched;
}

export function listReconciliationRuns(): ReconciliationRun[] {
  initCoreLedger();
  return [...reconciliationRuns];
}

export function listReversals(): ReversalLinkRecord[] {
  initCoreLedger();
  return [...reversalsList];
}

export function listIdempotencyRecords(limit = 60): Array<Omit<IdempotencyRecord, 'responseBody'>> {
  initCoreLedger();
  return Array.from(idempotencyMap.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, Math.min(200, Math.max(1, limit)))
    .map(({ responseBody: _drop, ...meta }) => meta);
}

export function getLedgerOverviewMetrics() {
  initCoreLedger();
  const trial = computeTrialBalance(DEFAULT_CURRENCY);
  const chain = verifyChainIntegrity();
  const latestRecon = reconciliationRuns[0] || null;
  return {
    defaultCurrency: DEFAULT_CURRENCY,
    journalCount: journals.length,
    reversalCount: reversalsList.length,
    idempotencyKeyCount: idempotencyMap.size,
    reconciliationRunCount: reconciliationRuns.length,
    chainIntegrity: chain,
    trialBalance: trial,
    latestReconciliation: latestRecon,
    chartOfAccounts: Object.values(COA),
  };
}

export function formatJournalsAsCsv(): string {
  initCoreLedger();
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [
    [
      'entryId',
      'sequenceNumber',
      'postedAt',
      'type',
      'currency',
      'lineNumber',
      'accountCode',
      'accountClass',
      'side',
      'amountMinor',
      'amountMajor',
      'referenceNumber',
      'externalTxId',
      'postedBy',
      'reversesEntryId',
      'prevHash',
      'entryHash',
      'description',
    ].join(','),
  ];
  for (const j of journals) {
    for (const l of j.lines) {
      rows.push(
        [
          j.entryId,
          j.sequenceNumber,
          j.postedAt,
          j.type,
          j.currency,
          l.lineNumber,
          l.accountCode,
          l.accountClass,
          l.side,
          l.amountMinor,
          fromMinorUnits(l.amountMinor, l.currency).toFixed(2),
          j.referenceNumber,
          j.externalTxId || '',
          j.postedBy,
          j.reversesEntryId || '',
          j.prevHash,
          j.entryHash,
          j.description,
        ]
          .map(escape)
          .join(',')
      );
    }
  }
  return rows.join('\n');
}
