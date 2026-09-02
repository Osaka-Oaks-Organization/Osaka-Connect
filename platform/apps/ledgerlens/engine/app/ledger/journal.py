"""Layer 0: append-only double-entry posting. Integer cents. Entries must sum to 0."""
from __future__ import annotations

import datetime as dt

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.ledger.models import Account, JournalEntry, JournalLine
from app.ledger.posting import LineIn, UnbalancedEntry, assert_balanced

__all__ = ["LineIn", "UnbalancedEntry", "assert_balanced", "post_entry", "record_cost", "record_usage"]


def post_entry(
    db: Session,
    *,
    occurred_at: dt.datetime,
    source: str,
    lines: list[LineIn],
    source_ref: str | None = None,
    memo: str | None = None,
) -> int:
    """Insert a journal entry and its lines in one transaction.

    The deferred balance trigger fires at COMMIT. We also refuse in Python so
    tests without the trigger still cannot hide an imbalance.
    """
    assert_balanced(lines)

    codes = {ln.account_code for ln in lines}
    accounts = {
        a.code: a
        for a in db.scalars(select(Account).where(Account.code.in_(codes))).all()
    }
    missing = codes - set(accounts)
    if missing:
        raise UnbalancedEntry(f"unknown account codes: {sorted(missing)}")

    entry = JournalEntry(
        occurred_at=occurred_at,
        source=source,
        source_ref=source_ref,
        memo=memo,
    )
    db.add(entry)
    db.flush()
    for ln in lines:
        db.add(
            JournalLine(
                entry_id=entry.id,
                account_id=accounts[ln.account_code].id,
                amount_cents=ln.amount_cents,
                org_id=ln.org_id,
            )
        )
    db.flush()
    return entry.id


def record_usage(
    db: Session,
    *,
    org_id: int,
    metric: str,
    quantity: int,
    occurred_at: dt.datetime,
    statement_id: int | None,
) -> None:
    db.execute(
        text(
            """
            INSERT INTO usage_event (org_id, metric, quantity, occurred_at, statement_id)
            VALUES (:org_id, :metric, :quantity, :occurred_at, :statement_id)
            ON CONFLICT (statement_id, metric) DO NOTHING
            """
        ),
        {
            "org_id": org_id,
            "metric": metric,
            "quantity": quantity,
            "occurred_at": occurred_at,
            "statement_id": statement_id,
        },
    )


def record_cost(
    db: Session,
    *,
    org_id: int | None,
    statement_id: int | None,
    category: str,
    provider: str,
    units: int,
    cost_micros: int,
) -> None:
    db.execute(
        text(
            """
            INSERT INTO cost_event
              (org_id, statement_id, category, provider, units, cost_micros)
            VALUES
              (:org_id, :statement_id, :category, :provider, :units, :cost_micros)
            """
        ),
        {
            "org_id": org_id,
            "statement_id": statement_id,
            "category": category,
            "provider": provider,
            "units": units,
            "cost_micros": cost_micros,
        },
    )
