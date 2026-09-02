"""SQLAlchemy models for stage 10. Triggers / RLS live in the Alembic SQL."""
from __future__ import annotations

import datetime as dt

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models import Base


class MatrixPeriodTotal(Base):
    __tablename__ = "matrix_period_totals"
    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    period_start: Mapped[dt.date] = mapped_column(Date)
    period_end: Mapped[dt.date] = mapped_column(Date)
    inflow_cents: Mapped[int] = mapped_column(BigInteger, default=0)
    outflow_cents: Mapped[int] = mapped_column(BigInteger, default=0)
    liquid_balance_cents: Mapped[int] = mapped_column(BigInteger, default=0)
    reconciled: Mapped[bool] = mapped_column(Boolean, default=False)
    statement_ids: Mapped[list[int]] = mapped_column(ARRAY(BigInteger), default=list)

    __table_args__ = (
        UniqueConstraint("profile_id", "period_end", name="uq_matrix_period"),
        Index("ix_matrix_period_profile", "profile_id", "period_end"),
    )


class InsightRule(Base):
    __tablename__ = "insight_rule"
    rule_key: Mapped[str] = mapped_column(Text, primary_key=True)
    severity: Mapped[int] = mapped_column(SmallInteger)
    requires: Mapped[list[str]] = mapped_column(ARRAY(Text))
    min_periods: Mapped[int] = mapped_column(SmallInteger, default=3)
    predicate: Mapped[dict] = mapped_column(JSONB)
    template: Mapped[str] = mapped_column(Text)
    evidence: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)


class SavingsGoal(Base):
    __tablename__ = "savings_goal"
    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(Text)
    target_cents: Mapped[int] = mapped_column(BigInteger)
    target_date: Mapped[dt.date] = mapped_column(Date)
    funding_entity_id: Mapped[int | None] = mapped_column(ForeignKey("entities.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="active")
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    contributions: Mapped[list["GoalContribution"]] = relationship(
        back_populates="goal", cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("profile_id", "name", name="goal_name_unique"),
        CheckConstraint("target_cents > 0", name="ck_goal_target_positive"),
        CheckConstraint("status IN ('active','met','abandoned')", name="ck_goal_status"),
        Index("ix_goal_active", "profile_id", "status"),
    )


class GoalContribution(Base):
    __tablename__ = "goal_contribution"
    id: Mapped[int] = mapped_column(primary_key=True)
    goal_id: Mapped[int] = mapped_column(ForeignKey("savings_goal.id", ondelete="CASCADE"), index=True)
    transaction_id: Mapped[int] = mapped_column(ForeignKey("transactions.id"))
    amount_cents: Mapped[int] = mapped_column(BigInteger)
    match_rule: Mapped[str] = mapped_column(Text)
    confidence: Mapped[int] = mapped_column(SmallInteger)

    goal: Mapped["SavingsGoal"] = relationship(back_populates="contributions")

    __table_args__ = (
        UniqueConstraint("goal_id", "transaction_id", name="uq_goal_txn"),
        CheckConstraint("amount_cents <> 0", name="ck_contrib_nonzero"),
        CheckConstraint("confidence BETWEEN 0 AND 100", name="ck_contrib_conf"),
    )


class InsightInstance(Base):
    __tablename__ = "insight_instance"
    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    rule_key: Mapped[str] = mapped_column(Text)
    period_start: Mapped[dt.date] = mapped_column(Date)
    period_end: Mapped[dt.date] = mapped_column(Date)
    severity: Mapped[int] = mapped_column(SmallInteger)
    facts: Mapped[dict] = mapped_column(JSONB)
    generated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    dismissed_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    evidence: Mapped[list["InsightEvidence"]] = relationship(
        back_populates="insight", cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("profile_id", "rule_key", "period_end", name="uq_insight_period"),
        Index("ix_insight_active", "profile_id", "dismissed_at", "period_end"),
    )


class InsightEvidence(Base):
    __tablename__ = "insight_evidence"
    insight_id: Mapped[int] = mapped_column(
        ForeignKey("insight_instance.id", ondelete="CASCADE"), primary_key=True
    )
    source_table: Mapped[str] = mapped_column(Text, primary_key=True)
    source_id: Mapped[int] = mapped_column(BigInteger, primary_key=True)

    insight: Mapped["InsightInstance"] = relationship(back_populates="evidence")

    __table_args__ = (
        CheckConstraint(
            "source_table IN ('statement','transaction','matrix_cell')",
            name="ck_evidence_source",
        ),
    )


class InsightSuppression(Base):
    __tablename__ = "insight_suppression"
    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), index=True)
    rule_key: Mapped[str] = mapped_column(Text)
    period_end: Mapped[dt.date] = mapped_column(Date)
    reason: Mapped[str] = mapped_column(Text)
    generated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint("profile_id", "rule_key", "period_end", name="uq_insight_suppression"),
    )
