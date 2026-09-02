"""
Data model. Two rules that are never bent:
  1. Money is ALWAYS BigInteger cents. No floats, anywhere.
  2. Every transaction carries page + bbox + extraction tier, so any number in
     the final matrix can be traced to a rectangle on the original PDF.
     (This is what makes a dispute packet defensible.)
"""
from __future__ import annotations

import datetime as dt
import enum

from sqlalchemy import (
    JSON, BigInteger, Boolean, Date, DateTime, Enum, ForeignKey, Integer,
    Numeric, String, Text, UniqueConstraint, func,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class DocStatus(str, enum.Enum):
    uploaded = "uploaded"
    extracting = "extracting"
    parsed = "parsed"
    needs_review = "needs_review"   # reconciliation failed after full cascade
    complete = "complete"
    failed = "failed"


class Tier(str, enum.Enum):
    """Which rung of the hybrid cascade produced this text."""
    native = "native"          # pdfplumber text layer  (free, exact, local)
    local_ocr = "local_ocr"    # tesseract              (free, local)
    cloud_ocr = "cloud_ocr"    # Textract/DocAI         (paid, escalation only)
    manual = "manual"          # human correction       (always wins)


class AccountType(str, enum.Enum):
    checking = "checking"
    savings = "savings"
    credit_card = "credit_card"
    loan = "loan"
    unknown = "unknown"


class Direction(str, enum.Enum):
    credit = "credit"   # money in
    debit = "debit"     # money out


class CategoryKind(str, enum.Enum):
    income = "income"
    debt_payment = "debt_payment"
    expense = "expense"
    transfer = "transfer"       # excluded from all totals
    fee = "fee"
    unknown = "unknown"


class Entity(Base):
    """The person/household the matrix is built for."""
    __tablename__ = "entities"
    id: Mapped[int] = mapped_column(primary_key=True)
    display_name: Mapped[str] = mapped_column(String(200))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Document(Base):
    __tablename__ = "documents"
    id: Mapped[int] = mapped_column(primary_key=True)
    entity_id: Mapped[int] = mapped_column(ForeignKey("entities.id"), index=True)
    sha256: Mapped[str] = mapped_column(String(64), unique=True, index=True)  # dedupe at the file level
    filename: Mapped[str] = mapped_column(String(500))
    storage_uri: Mapped[str] = mapped_column(String(1000))
    page_count: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[DocStatus] = mapped_column(Enum(DocStatus), default=DocStatus.uploaded, index=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Per-document consent gate. If false, cloud escalation is skipped even when
    # ALLOW_CLOUD_OCR=true globally. Never send a user's statement off-box silently.
    cloud_ocr_allowed: Mapped[bool] = mapped_column(Boolean, default=True)
    uploaded_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    statements: Mapped[list["Statement"]] = relationship(back_populates="document")


class Statement(Base):
    """One account for one period. A single PDF can contain several."""
    __tablename__ = "statements"
    id: Mapped[int] = mapped_column(primary_key=True)
    document_id: Mapped[int] = mapped_column(ForeignKey("documents.id"), index=True)
    entity_id: Mapped[int] = mapped_column(ForeignKey("entities.id"), index=True)

    issuer: Mapped[str | None] = mapped_column(String(120))
    account_type: Mapped[AccountType] = mapped_column(Enum(AccountType), default=AccountType.unknown)
    account_last4: Mapped[str | None] = mapped_column(String(4), index=True)

    period_start: Mapped[dt.date | None] = mapped_column(Date)
    period_end: Mapped[dt.date | None] = mapped_column(Date)

    opening_cents: Mapped[int | None] = mapped_column(BigInteger)
    closing_cents: Mapped[int | None] = mapped_column(BigInteger)

    # --- credit-card fields: these drive utilization, ~30% of a FICO score ---
    credit_limit_cents: Mapped[int | None] = mapped_column(BigInteger)
    min_payment_cents: Mapped[int | None] = mapped_column(BigInteger)
    past_due_cents: Mapped[int | None] = mapped_column(BigInteger)
    apr_bps: Mapped[int | None] = mapped_column(Integer)  # basis points, 2499 = 24.99%
    payment_due_date: Mapped[dt.date | None] = mapped_column(Date)

    reconciled: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    reconcile_delta_cents: Mapped[int | None] = mapped_column(BigInteger)
    confidence: Mapped[float] = mapped_column(Numeric(4, 3), default=0)
    tier: Mapped[Tier] = mapped_column(Enum(Tier), default=Tier.native)

    document: Mapped["Document"] = relationship(back_populates="statements")
    transactions: Mapped[list["Transaction"]] = relationship(back_populates="statement")

    __table_args__ = (
        UniqueConstraint("entity_id", "issuer", "account_last4", "period_start",
                         name="uq_statement_period"),
    )

    @property
    def utilization(self) -> float | None:
        if not self.credit_limit_cents or self.closing_cents is None:
            return None
        return abs(self.closing_cents) / self.credit_limit_cents


class Transaction(Base):
    __tablename__ = "transactions"
    id: Mapped[int] = mapped_column(primary_key=True)
    statement_id: Mapped[int] = mapped_column(ForeignKey("statements.id"), index=True)
    entity_id: Mapped[int] = mapped_column(ForeignKey("entities.id"), index=True)

    post_date: Mapped[dt.date] = mapped_column(Date, index=True)
    description_raw: Mapped[str] = mapped_column(Text)
    description_norm: Mapped[str] = mapped_column(Text, index=True)
    merchant_norm: Mapped[str | None] = mapped_column(Text, nullable=True, index=True)

    amount_cents: Mapped[int] = mapped_column(BigInteger)   # signed: + inflow, - outflow
    direction: Mapped[Direction] = mapped_column(Enum(Direction))
    balance_cents: Mapped[int | None] = mapped_column(BigInteger)

    category_code: Mapped[str | None] = mapped_column(String(64), index=True)
    category_kind: Mapped[CategoryKind] = mapped_column(Enum(CategoryKind), default=CategoryKind.unknown)
    rule_version: Mapped[str | None] = mapped_column(String(32))

    # provenance
    page: Mapped[int | None] = mapped_column(Integer)
    bbox: Mapped[dict | None] = mapped_column(JSON)   # {x0,top,x1,bottom}
    tier: Mapped[Tier] = mapped_column(Enum(Tier), default=Tier.native)
    confidence: Mapped[float] = mapped_column(Numeric(4, 3), default=1)

    # Transaction-level dedupe: users WILL upload overlapping statement periods.
    # Without this you silently double-count their income.
    dedupe_key: Mapped[str] = mapped_column(String(64), index=True)

    statement: Mapped["Statement"] = relationship(back_populates="transactions")

    __table_args__ = (UniqueConstraint("entity_id", "dedupe_key", name="uq_txn_dedupe"),)


class IncomeStream(Base):
    __tablename__ = "income_streams"
    id: Mapped[int] = mapped_column(primary_key=True)
    entity_id: Mapped[int] = mapped_column(ForeignKey("entities.id"), index=True)
    source_name: Mapped[str] = mapped_column(String(300))
    cadence: Mapped[str] = mapped_column(String(24))          # monthly|biweekly|semimonthly|weekly|irregular
    median_cents: Mapped[int] = mapped_column(BigInteger)
    monthly_equiv_cents: Mapped[int] = mapped_column(BigInteger)
    observations: Mapped[int] = mapped_column(Integer)
    stability: Mapped[float] = mapped_column(Numeric(4, 3))    # 1 - coefficient of variation
    first_seen: Mapped[dt.date] = mapped_column(Date)
    last_seen: Mapped[dt.date] = mapped_column(Date)


class DebtObligation(Base):
    __tablename__ = "debt_obligations"
    id: Mapped[int] = mapped_column(primary_key=True)
    entity_id: Mapped[int] = mapped_column(ForeignKey("entities.id"), index=True)
    creditor: Mapped[str] = mapped_column(String(300))
    account_last4: Mapped[str | None] = mapped_column(String(4))
    cadence: Mapped[str] = mapped_column(String(24))
    monthly_payment_cents: Mapped[int] = mapped_column(BigInteger)
    balance_cents: Mapped[int | None] = mapped_column(BigInteger)
    credit_limit_cents: Mapped[int | None] = mapped_column(BigInteger)
    apr_bps: Mapped[int | None] = mapped_column(Integer)
    observations: Mapped[int] = mapped_column(Integer)
