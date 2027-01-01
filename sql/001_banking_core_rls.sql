-- First Pacific Bank — Core Banking PostgreSQL Schema
-- Includes: Row-Level Security (RLS), Double-Entry Ledger, Immutable Audit Triggers,
-- Integer Minor Units (USD Default), Idempotency Keys, and Row-Level Locking Constraints.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Customers
CREATE TABLE IF NOT EXISTS users (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email             TEXT NOT NULL UNIQUE,
  password_hash     TEXT NOT NULL, -- Argon2id ($argon2id$...)
  role              TEXT NOT NULL CHECK (role IN ('client', 'admin', 'super_admin')) DEFAULT 'client',
  mfa_enabled       BOOLEAN NOT NULL DEFAULT FALSE,
  totp_secret_enc   TEXT, -- AES-256-GCM ciphertext
  daily_limit_minor BIGINT NOT NULL DEFAULT 1000000 CHECK (daily_limit_minor > 0), -- $10,000.00 default
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Bank Accounts (Integer Minor Units, Overdraft Guard)
CREATE TABLE IF NOT EXISTS bank_accounts (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  owner_user_id TEXT NOT NULL REFERENCES users(id),
  account_num   TEXT NOT NULL UNIQUE,
  currency      CHAR(3) NOT NULL DEFAULT 'USD',
  balance_minor BIGINT NOT NULL DEFAULT 0 CHECK (balance_minor >= 0),
  status        TEXT NOT NULL CHECK (status IN ('Active', 'Frozen', 'Suspended', 'Closed')) DEFAULT 'Active',
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Immutable Double-Entry Journal Headers (DR === CR)
CREATE TABLE IF NOT EXISTS ledger_journals (
  id                 TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  reference_number   TEXT NOT NULL,
  idempotency_key    TEXT UNIQUE,
  entry_type         TEXT NOT NULL,
  currency           CHAR(3) NOT NULL DEFAULT 'USD',
  total_debit_minor  BIGINT NOT NULL CHECK (total_debit_minor > 0),
  total_credit_minor BIGINT NOT NULL CHECK (total_credit_minor > 0),
  description        TEXT NOT NULL,
  reverses_id        TEXT REFERENCES ledger_journals(id),
  posted_by          TEXT NOT NULL,
  prev_hash          CHAR(64) NOT NULL DEFAULT repeat('0', 64),
  entry_hash         CHAR(64) NOT NULL DEFAULT repeat('0', 64),
  posted_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_balanced_journal CHECK (total_debit_minor = total_credit_minor)
);

-- 4. Immutable Double-Entry Journal Lines
CREATE TABLE IF NOT EXISTS ledger_lines (
  id           BIGSERIAL PRIMARY KEY,
  journal_id   TEXT NOT NULL REFERENCES ledger_journals(id),
  account_id   TEXT NOT NULL REFERENCES bank_accounts(id),
  side         TEXT NOT NULL CHECK (side IN ('debit', 'credit')),
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  currency     CHAR(3) NOT NULL DEFAULT 'USD',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Idempotency Keys
CREATE TABLE IF NOT EXISTS idempotency_keys (
  idempotency_key    TEXT PRIMARY KEY,
  journal_id         TEXT NOT NULL REFERENCES ledger_journals(id),
  from_balance_minor BIGINT NOT NULL,
  to_balance_minor   BIGINT NOT NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Immutable Security Audit Logs
CREATE TABLE IF NOT EXISTS security_audit_logs (
  id         BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor_id   TEXT NOT NULL,
  detail     TEXT NOT NULL,
  prev_hash  CHAR(64) NOT NULL,
  entry_hash CHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Enforce Append-Only Immutability Triggers ───────────────────────────────
CREATE OR REPLACE FUNCTION reject_ledger_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Immutable banking ledger/audit table (%) forbids UPDATE and DELETE', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_immutable_journals ON ledger_journals;
CREATE TRIGGER trg_immutable_journals
  BEFORE UPDATE OR DELETE ON ledger_journals
  FOR EACH ROW EXECUTE FUNCTION reject_ledger_mutation();

DROP TRIGGER IF EXISTS trg_immutable_lines ON ledger_lines;
CREATE TRIGGER trg_immutable_lines
  BEFORE UPDATE OR DELETE ON ledger_lines
  FOR EACH ROW EXECUTE FUNCTION reject_ledger_mutation();

DROP TRIGGER IF EXISTS trg_immutable_audit ON security_audit_logs;
CREATE TRIGGER trg_immutable_audit
  BEFORE UPDATE OR DELETE ON security_audit_logs
  FOR EACH ROW EXECUTE FUNCTION reject_ledger_mutation();

-- ─── Row-Level Security (Strict Customer Data Isolation) ─────────────────────
ALTER TABLE bank_accounts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_accounts   FORCE ROW LEVEL SECURITY;
ALTER TABLE ledger_journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_journals FORCE ROW LEVEL SECURITY;
ALTER TABLE ledger_lines    ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_lines    FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS bank_accounts_isolation ON bank_accounts;
CREATE POLICY bank_accounts_isolation ON bank_accounts
  USING (
    owner_user_id = current_setting('app.current_user_id', true)
    OR current_setting('app.current_user_role', true) IN ('admin', 'super_admin')
  );

DROP POLICY IF EXISTS ledger_lines_isolation ON ledger_lines;
CREATE POLICY ledger_lines_isolation ON ledger_lines
  USING (
    EXISTS (
      SELECT 1 FROM bank_accounts ba
      WHERE ba.id = ledger_lines.account_id
        AND (
          ba.owner_user_id = current_setting('app.current_user_id', true)
          OR current_setting('app.current_user_role', true) IN ('admin', 'super_admin')
        )
    )
  );

DROP POLICY IF EXISTS ledger_journals_isolation ON ledger_journals;
CREATE POLICY ledger_journals_isolation ON ledger_journals
  USING (
    current_setting('app.current_user_role', true) IN ('admin', 'super_admin')
    OR EXISTS (
      SELECT 1 FROM ledger_lines ll
      JOIN bank_accounts ba ON ba.id = ll.account_id
      WHERE ll.journal_id = ledger_journals.id
        AND ba.owner_user_id = current_setting('app.current_user_id', true)
    )
  );

-- ─── Atomic Transfer Example with Deadlock-Free Row-Level Locking ────────────
-- BEGIN;
-- SELECT set_config('app.current_user_id', $1, true);
-- SELECT id, balance_minor FROM bank_accounts WHERE id = ANY($2::text[]) ORDER BY id ASC FOR UPDATE;
-- UPDATE bank_accounts SET balance_minor = balance_minor - $3 WHERE id = $4 AND balance_minor >= $3;
-- UPDATE bank_accounts SET balance_minor = balance_minor + $3 WHERE id = $5;
-- INSERT INTO ledger_journals (...) VALUES (...);
-- INSERT INTO ledger_lines (...) VALUES (...), (...);
-- COMMIT;
