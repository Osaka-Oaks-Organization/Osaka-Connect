"""Monthly close: match provider payouts to journal_entry.source_ref. Refuse on mismatch."""
from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ledger.close_math import CloseResult, diff_refs
from app.ledger.models import JournalEntry

__all__ = ["ProviderTxn", "CloseResult", "diff_refs", "close_period"]


@dataclass(frozen=True)
class ProviderTxn:
    source_ref: str
    source: str = "stripe"


def close_period(
    db: Session,
    *,
    source: str,
    provider_txns: list[ProviderTxn],
) -> CloseResult:
    refs = {p.source_ref for p in provider_txns if p.source == source}
    rows = db.scalars(select(JournalEntry).where(JournalEntry.source == source)).all()
    ledger_refs = {r.source_ref for r in rows if r.source_ref}
    return diff_refs(ledger_refs, refs)
