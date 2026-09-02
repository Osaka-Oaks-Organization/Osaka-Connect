"""Savings-goal projection and ledger-detected contributions."""
from __future__ import annotations

import datetime as dt
from dataclasses import dataclass

from app.insights.math import months_remaining, required_monthly_cents, transition_goal_status


@dataclass(frozen=True)
class GoalProjection:
    status: str
    saved_cents: int
    remaining_cents: int
    months_remaining: int
    required_cents: int | None


def project_goal(
    *,
    target_cents: int,
    saved_cents: int,
    target_date: dt.date,
    today: dt.date | None = None,
) -> GoalProjection:
    today = today or dt.date.today()
    status = transition_goal_status(
        saved_cents=saved_cents,
        target_cents=target_cents,
        target_date=target_date,
        today=today,
    )
    remaining = max(target_cents - saved_cents, 0)
    months = months_remaining(today, target_date)
    required = None if status != "active" else required_monthly_cents(
        target_cents, saved_cents, months
    )
    return GoalProjection(
        status=status,
        saved_cents=saved_cents,
        remaining_cents=remaining,
        months_remaining=months,
        required_cents=required,
    )


@dataclass(frozen=True)
class DetectedContribution:
    transaction_id: int
    amount_cents: int
    match_rule: str
    confidence: int


@dataclass(frozen=True)
class LedgerTxn:
    id: int
    entity_id: int | None
    description_norm: str
    amount_cents: int
    category_kind: str = "unknown"


_TRANSFER_HINTS = ("transfer", "savings", "to goal", "deposit")


def detect_contributions(
    *,
    goal_name: str,
    funding_entity_id: int | None,
    transactions: list[LedgerTxn],
) -> list[DetectedContribution]:
    """Contributions are DETECTED from ledger rows, never typed in."""
    needle = " ".join(goal_name.lower().split())
    hits: list[DetectedContribution] = []
    seen: set[int] = set()
    for txn in transactions:
        if txn.id in seen or txn.amount_cents == 0:
            continue
        desc = txn.description_norm.lower()
        rule: str | None = None
        confidence = 0
        if needle and needle in desc:
            rule = "goal_name_in_description"
            confidence = 90
        elif funding_entity_id is not None and txn.entity_id == funding_entity_id:
            if any(hint in desc for hint in _TRANSFER_HINTS) or txn.category_kind == "transfer":
                rule = "funding_entity_transfer"
                confidence = 60
        if rule is None:
            continue
        seen.add(txn.id)
        hits.append(
            DetectedContribution(
                transaction_id=txn.id,
                amount_cents=txn.amount_cents,
                match_rule=rule,
                confidence=confidence,
            )
        )
    return hits
