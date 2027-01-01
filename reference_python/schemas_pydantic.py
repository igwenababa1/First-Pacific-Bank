"""
First Pacific Bank — Companion Pydantic v2 Financial Validation Schemas
Note: The live Express / TypeScript server enforces identical rules using Zod
(serverSecurityEngine.ts). This file provides matching Pydantic v2 contracts
for any Python / FastAPI service integrating with the core banking database.
"""

from decimal import Decimal
from typing import Dict, Literal, Optional, Union
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class TransferRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    from_account_id: str = Field(min_length=2, max_length=120)
    to_account_id: str = Field(min_length=2, max_length=120)
    amount: Decimal = Field(gt=Decimal("0"), le=Decimal("10000000"))
    currency: str = Field(default="USD", pattern=r"^[A-Z]{3}$")
    description: str = Field(default="Bank Transfer", min_length=1, max_length=240)
    idempotency_key: str = Field(min_length=8, max_length=128)

    @field_validator("amount")
    @classmethod
    def check_max_two_decimals(cls, v: Decimal) -> Decimal:
        if v.as_tuple().exponent < -2:
            raise ValueError("USD amount cannot exceed 2 decimal places.")
        return v


class DepositWithdrawRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    account_id: str = Field(min_length=2, max_length=120)
    amount: Decimal = Field(gt=Decimal("0"), le=Decimal("10000000"))
    currency: str = Field(default="USD", pattern=r"^[A-Z]{3}$")
    description: Optional[str] = Field(default=None, max_length=240)


class PaymentWebhookEvent(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_id: str = Field(min_length=4, max_length=128)
    event_type: Literal[
        "payment.succeeded",
        "payment.failed",
        "payment.refunded",
        "transfer.settled",
        "chargeback.created",
    ]
    reference_number: str = Field(min_length=2, max_length=100)
    amount_minor: int = Field(gt=0, le=1_000_000_000)
    currency: str = Field(default="USD", pattern=r"^[A-Z]{3}$")
    customer_email: Optional[EmailStr] = None
    metadata: Optional[Dict[str, Union[str, int, bool]]] = None


class DailyLimitUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    daily_limit_usd: Decimal = Field(ge=Decimal("100"), le=Decimal("500000"))
    email: Optional[EmailStr] = None
