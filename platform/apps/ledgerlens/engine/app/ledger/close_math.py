"""Monthly close gate. No database — a mismatch is a refusal, not a correction."""
from __future__ import annotations

from dataclasses import dataclass


@dataclass
class CloseResult:
    ok: bool
    missing_in_ledger: list[str]
    missing_in_provider: list[str]


def diff_refs(ledger_refs: set[str], provider_refs: set[str]) -> CloseResult:
    missing_in_ledger = sorted(provider_refs - ledger_refs)
    missing_in_provider = sorted(ledger_refs - provider_refs)
    return CloseResult(
        ok=not missing_in_ledger and not missing_in_provider,
        missing_in_ledger=missing_in_ledger,
        missing_in_provider=missing_in_provider,
    )
