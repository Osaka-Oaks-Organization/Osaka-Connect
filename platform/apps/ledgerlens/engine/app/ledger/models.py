"""SQLAlchemy maps for Layer 0. Triggers live in the SQL migration."""
from __future__ import annotations

import datetime as dt

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base


class Account(Base):
    __tablename__ = "account"
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(Text, unique=True)
    kind: Mapped[str] = mapped_column(String(16))
    name: Mapped[str] = mapped_column(Text)

    __table_args__ = (
        CheckConstraint(
            "kind IN ('asset','liability','equity','revenue','expense')",
            name="ck_account_kind",
        ),
    )


class JournalEntry(Base):
    __tablename__ = "journal_entry"
    id: Mapped[int] = mapped_column(primary_key=True)
    occurred_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    source: Mapped[str] = mapped_column(Text)
    source_ref: Mapped[str | None] = mapped_column(Text, nullable=True)
    memo: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    __table_args__ = (UniqueConstraint("source", "source_ref", name="uq_journal_source_ref"),)


class JournalLine(Base):
    __tablename__ = "journal_line"
    id: Mapped[int] = mapped_column(primary_key=True)
    entry_id: Mapped[int] = mapped_column(ForeignKey("journal_entry.id"), index=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("account.id"))
    amount_cents: Mapped[int] = mapped_column(BigInteger)
    org_id: Mapped[int | None] = mapped_column(ForeignKey("organizations.id"), nullable=True)


class UsageEvent(Base):
    __tablename__ = "usage_event"
    id: Mapped[int] = mapped_column(primary_key=True)
    org_id: Mapped[int] = mapped_column(ForeignKey("organizations.id"), index=True)
    metric: Mapped[str] = mapped_column(Text)
    quantity: Mapped[int] = mapped_column(BigInteger)
    occurred_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    statement_id: Mapped[int | None] = mapped_column(ForeignKey("statements.id"), nullable=True)

    __table_args__ = (UniqueConstraint("statement_id", "metric", name="uq_usage_statement_metric"),)


class CostEvent(Base):
    __tablename__ = "cost_event"
    id: Mapped[int] = mapped_column(primary_key=True)
    org_id: Mapped[int | None] = mapped_column(ForeignKey("organizations.id"), nullable=True)
    statement_id: Mapped[int | None] = mapped_column(ForeignKey("statements.id"), nullable=True)
    category: Mapped[str] = mapped_column(Text)
    provider: Mapped[str] = mapped_column(Text)
    units: Mapped[int] = mapped_column(BigInteger)
    cost_micros: Mapped[int] = mapped_column(BigInteger)
    occurred_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class ProviderQuota(Base):
    __tablename__ = "provider_quota"
    provider: Mapped[str] = mapped_column(Text, primary_key=True)
    period_month: Mapped[dt.date] = mapped_column(Date, primary_key=True)
    limit_units: Mapped[int] = mapped_column(BigInteger)
    used_units: Mapped[int] = mapped_column(BigInteger, default=0)


class Entitlement(Base):
    __tablename__ = "entitlement"
    org_id: Mapped[int] = mapped_column(ForeignKey("organizations.id"), primary_key=True)
    plan_code: Mapped[str] = mapped_column(Text)
    pages_quota: Mapped[int] = mapped_column(Integer)
    seats: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(16))
    valid_until: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    updated_from: Mapped[str | None] = mapped_column(Text, nullable=True)


class WebhookEvent(Base):
    __tablename__ = "webhook_event"
    provider_event_id: Mapped[str] = mapped_column(Text, primary_key=True)
    provider: Mapped[str] = mapped_column(Text)
    payload: Mapped[dict] = mapped_column(JSONB)
    received_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    processed_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)


class OcrProvider(Base):
    __tablename__ = "ocr_provider"
    name: Mapped[str] = mapped_column(Text, primary_key=True)
    cost_per_page_micros: Mapped[int] = mapped_column(BigInteger, default=0)


class DetectedSubscription(Base):
    __tablename__ = "detected_subscription"
    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    merchant_norm: Mapped[str] = mapped_column(Text)
    cadence: Mapped[str] = mapped_column(Text)
    amount_type: Mapped[str] = mapped_column(String(16))
    typical_cents: Mapped[int] = mapped_column(BigInteger)
    last_cents: Mapped[int] = mapped_column(BigInteger)
    confidence: Mapped[int] = mapped_column(SmallInteger)
    status: Mapped[str] = mapped_column(String(16))
    first_seen: Mapped[dt.date] = mapped_column(Date)
    last_seen: Mapped[dt.date] = mapped_column(Date)
    next_expected: Mapped[dt.date | None] = mapped_column(Date, nullable=True)

    __table_args__ = (
        UniqueConstraint("profile_id", "merchant_norm", name="uq_detected_sub"),
        CheckConstraint("amount_type IN ('fixed','variable')", name="ck_sub_amount_type"),
        CheckConstraint("status IN ('active','lapsed','dismissed')", name="ck_sub_status"),
        CheckConstraint("confidence BETWEEN 0 AND 100", name="ck_sub_conf"),
    )


class SubscriptionOccurrence(Base):
    __tablename__ = "subscription_occurrence"
    subscription_id: Mapped[int] = mapped_column(
        ForeignKey("detected_subscription.id", ondelete="CASCADE"), primary_key=True
    )
    transaction_id: Mapped[int] = mapped_column(ForeignKey("transactions.id"), primary_key=True)
