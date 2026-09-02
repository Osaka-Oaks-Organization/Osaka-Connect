"""Balance gate with no database dependency."""
from __future__ import annotations

from dataclasses import dataclass


class UnbalancedEntry(ValueError):
    pass


@dataclass(frozen=True)
class LineIn:
    account_code: str
    amount_cents: int
    org_id: int | None = None


def assert_balanced(lines: list[LineIn]) -> None:
    if not lines:
        raise UnbalancedEntry("journal entry has no lines")
    total = sum(ln.amount_cents for ln in lines)
    if total != 0:
        raise UnbalancedEntry(f"journal entry does not balance (sum={total})")
