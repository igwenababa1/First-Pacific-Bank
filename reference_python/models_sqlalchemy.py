"""
First Pacific Bank — Companion SQLAlchemy 2.0 ORM Models
Note: The live web application server runs Node.js / Express / TypeScript (using pg + Zod).
This reference module mirrors the exact PostgreSQL schema in sql/001_banking_core_rls.sql
for Python / FastAPI microservices sharing the same database.
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    func,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String, nullable=False)  # Argon2id
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="client")
    mfa_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    totp_secret_enc: Mapped[Optional[str]] = mapped_column(String, nullable=True)  # AES-256-GCM
    daily_limit_minor: Mapped[int] = mapped_column(BigInteger, nullable=False, default=1_000_000)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        CheckConstraint("role IN ('client', 'admin', 'super_admin')", name="chk_user_role"),
        CheckConstraint("daily_limit_minor > 0", name="chk_daily_limit_positive"),
    )


class BankAccount(Base):
    __tablename__ = "bank_accounts"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    owner_user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    account_num: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="USD")
    balance_minor: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="Active")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        CheckConstraint("balance_minor >= 0", name="chk_non_negative_balance"),
    )


class LedgerJournal(Base):
    __tablename__ = "ledger_journals"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    reference_number: Mapped[str] = mapped_column(String, nullable=False)
    idempotency_key: Mapped[Optional[str]] = mapped_column(String, unique=True, nullable=True)
    entry_type: Mapped[str] = mapped_column(String, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="USD")
    total_debit_minor: Mapped[int] = mapped_column(BigInteger, nullable=False)
    total_credit_minor: Mapped[int] = mapped_column(BigInteger, nullable=False)
    description: Mapped[str] = mapped_column(String, nullable=False)
    reverses_id: Mapped[Optional[str]] = mapped_column(ForeignKey("ledger_journals.id"), nullable=True)
    posted_by: Mapped[str] = mapped_column(String, nullable=False)
    prev_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    entry_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    posted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        CheckConstraint("total_debit_minor = total_credit_minor", name="chk_balanced_journal"),
        CheckConstraint("total_debit_minor > 0", name="chk_positive_journal_total"),
    )


class LedgerLine(Base):
    __tablename__ = "ledger_lines"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    journal_id: Mapped[str] = mapped_column(ForeignKey("ledger_journals.id"), nullable=False, index=True)
    account_id: Mapped[str] = mapped_column(ForeignKey("bank_accounts.id"), nullable=False, index=True)
    side: Mapped[str] = mapped_column(String(6), nullable=False)
    amount_minor: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="USD")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        CheckConstraint("side IN ('debit', 'credit')", name="chk_line_side"),
        CheckConstraint("amount_minor > 0", name="chk_line_amount_positive"),
    )
