import { Pool, PoolClient } from 'pg';
import { addMinor, assertSafeMinorInt, subtractMinor } from './utils/money';

let pgPool: Pool | null = null;

function resolvePgConfig() {
  const host = (process.env.SQL_HOST || '').trim();
  const user = (process.env.SQL_USER || '').trim();
  const password = (process.env.SQL_PASSWORD || '').trim();
  const database = (process.env.SQL_DB_NAME || '').trim();
  const databaseUrl = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();

  if (host && user && database) {
    return {
      host,
      port: Number(process.env.SQL_PORT || 5432),
      user,
      password,
      database,
      ssl: process.env.SQL_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30_000,
    };
  }
  if (databaseUrl) {
    return {
      connectionString: databaseUrl,
      ssl: process.env.SQL_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30_000,
    };
  }
  return null;
}

export function isPostgresConfigured(): boolean {
  return resolvePgConfig() !== null;
}

export function getPostgresPool(): Pool | null {
  if (pgPool) return pgPool;
  const cfg = resolvePgConfig();
  if (!cfg) return null;
  pgPool = new Pool(cfg);
  return pgPool;
}

export function getPostgresRlsStatus() {
  const cfg = resolvePgConfig();
  return {
    configured: cfg !== null,
    mode: cfg ? 'live_postgresql_rls_and_for_update' : 'awaiting_postgres_env_vars_using_in_process_locks',
    features: [
      'PostgreSQL Row-Level Security (SET LOCAL app.current_user_id)',
      'ACID BEGIN/COMMIT/ROLLBACK transactions',
      'Deterministic SELECT ... FOR UPDATE row-level locking',
      'CHECK (balance_minor >= 0) overdraft protection',
    ],
  };
}

/**
 * Runs a callback inside a PostgreSQL transaction scoped to a single customer via RLS
 * (`SET LOCAL app.current_user_id` + `app.current_user_role`).
 */
export async function withPostgresRlsTransaction<T>(
  userId: string,
  role: string,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getPostgresPool();
  if (!pool) {
    throw new Error('PostgreSQL is not configured (set SQL_HOST/SQL_USER/SQL_PASSWORD/SQL_DB_NAME).');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userId]);
    await client.query(`SELECT set_config('app.current_user_role', $1, true)`, [role]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Atomic double-entry account transfer with deadlock-free sorted `SELECT ... FOR UPDATE`
 * row-level locking inside a single PostgreSQL ACID transaction.
 */
export async function executePostgresAtomicTransfer(params: {
  actorUserId: string;
  actorRole: string;
  fromAccountId: string;
  toAccountId: string;
  amountMinor: number;
  currency: string;
  idempotencyKey: string;
  referenceNumber: string;
  description: string;
}): Promise<{
  journalId: string;
  fromBalanceMinor: number;
  toBalanceMinor: number;
}> {
  assertSafeMinorInt(params.amountMinor, 'transfer amount');
  if (params.amountMinor <= 0) throw new Error('Transfer amount must be positive.');
  if (params.fromAccountId === params.toAccountId) {
    throw new Error('Source and destination accounts must be different.');
  }

  return withPostgresRlsTransaction(params.actorUserId, params.actorRole, async (client) => {
    // 1. Check idempotency key inside the transaction
    const existing = await client.query(
      `SELECT journal_id, from_balance_minor, to_balance_minor FROM idempotency_keys WHERE idempotency_key = $1`,
      [params.idempotencyKey]
    );
    if (existing.rows.length > 0) {
      const r = existing.rows[0];
      return {
        journalId: String(r.journal_id),
        fromBalanceMinor: Number(r.from_balance_minor),
        toBalanceMinor: Number(r.to_balance_minor),
      };
    }

    // 2. Lock BOTH account rows in canonical sorted order to prevent deadlocks
    const orderedIds = [params.fromAccountId, params.toAccountId].sort();
    const locked = await client.query(
      `SELECT id, owner_user_id, currency, balance_minor
         FROM bank_accounts
        WHERE id = ANY($1::text[])
        ORDER BY id ASC
          FOR UPDATE`,
      [orderedIds]
    );
    if (locked.rows.length !== 2) {
      throw new Error('One or both accounts could not be found.');
    }

    const fromRow = locked.rows.find((r) => r.id === params.fromAccountId)!;
    const toRow = locked.rows.find((r) => r.id === params.toAccountId)!;

    if (fromRow.currency !== params.currency || toRow.currency !== params.currency) {
      throw new Error('Currency mismatch between transfer accounts.');
    }
    const fromBefore = Number(fromRow.balance_minor);
    const toBefore = Number(toRow.balance_minor);
    const fromAfter = subtractMinor(fromBefore, params.amountMinor);
    if (fromAfter < 0) {
      throw new Error('Insufficient funds.');
    }
    const toAfter = addMinor(toBefore, params.amountMinor);

    // 3. Update balances & insert balanced double-entry journal inside same ACID tx
    await client.query(`UPDATE bank_accounts SET balance_minor = $1, updated_at = NOW() WHERE id = $2`, [
      fromAfter,
      params.fromAccountId,
    ]);
    await client.query(`UPDATE bank_accounts SET balance_minor = $1, updated_at = NOW() WHERE id = $2`, [
      toAfter,
      params.toAccountId,
    ]);

    const journalRes = await client.query(
      `INSERT INTO ledger_journals (reference_number, idempotency_key, entry_type, currency, total_debit_minor, total_credit_minor, description, posted_by)
       VALUES ($1, $2, 'p2p_transfer', $3, $4, $4, $5, $6)
       RETURNING id`,
      [params.referenceNumber, params.idempotencyKey, params.currency, params.amountMinor, params.description, params.actorUserId]
    );
    const journalId = String(journalRes.rows[0].id);

    await client.query(
      `INSERT INTO ledger_lines (journal_id, account_id, side, amount_minor, currency)
       VALUES ($1, $2, 'debit', $4, $5), ($1, $3, 'credit', $4, $5)`,
      [journalId, params.fromAccountId, params.toAccountId, params.amountMinor, params.currency]
    );

    await client.query(
      `INSERT INTO idempotency_keys (idempotency_key, journal_id, from_balance_minor, to_balance_minor)
       VALUES ($1, $2, $3, $4)`,
      [params.idempotencyKey, journalId, fromAfter, toAfter]
    );

    return { journalId, fromBalanceMinor: fromAfter, toBalanceMinor: toAfter };
  });
}
