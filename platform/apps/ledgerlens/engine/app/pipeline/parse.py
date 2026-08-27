"""Generic statement-table parser.

Issuer-specific templates still belong in a registry; this is the fallback that
gets a mixed corpus into reconcile.py so the quality gate can run.
"""
from __future__ import annotations

import datetime as dt
from dataclasses import dataclass

from app.models import CategoryKind, Direction
from app.pipeline.categorize import Categorizer, Verdict
from app.pipeline.extract import Page
from app.pipeline.normalize import (
    dedupe_key,
    normalize_description,
    to_cents,
    to_date,
)

HEADER_HINTS = ("date", "description", "amount", "balance", "debit", "credit", "withdrawal")


@dataclass
class ParsedTxn:
    post_date: dt.date
    description_raw: str
    description_norm: str
    amount_cents: int
    direction: Direction
    balance_cents: int | None
    page: int
    verdict: Verdict | None = None
    dedupe: str = ""


def _is_header(cells: list[str]) -> bool:
    blob = " ".join(cells).lower()
    return sum(1 for h in HEADER_HINTS if h in blob) >= 2


def _row_cells(row: list) -> list[str]:
    out: list[str] = []
    for cell in row:
        if isinstance(cell, list):
            out.append(" ".join(str(x) for x in cell if x))
        elif cell is None:
            out.append("")
        else:
            out.append(str(cell).strip())
    return out


def parse_pages(
    pages: list[Page],
    *,
    period_end: dt.date | None = None,
    account_last4: str | None = None,
    categorizer: Categorizer | None = None,
) -> list[ParsedTxn]:
    txns: list[ParsedTxn] = []
    for page in pages:
        for table in page.tables:
            for raw_row in table:
                cells = _row_cells(raw_row if isinstance(raw_row, list) else [raw_row])
                if not any(cells) or _is_header(cells):
                    continue

                dates = [to_date(c, period_end) for c in cells]
                amounts = [to_cents(c) for c in cells]
                date = next((d for d in dates if d is not None), None)
                money = [a for a in amounts if a is not None]
                if date is None or not money:
                    continue

                amount = money[0]
                balance = money[1] if len(money) > 1 else None
                desc_parts = [
                    c
                    for c, d, a in zip(cells, dates, amounts)
                    if d is None and a is None and c
                ]
                raw_desc = " ".join(desc_parts) or cells[0]
                norm = normalize_description(raw_desc)
                direction = Direction.credit if amount >= 0 else Direction.debit
                verdict = (
                    categorizer.classify(norm, amount) if categorizer else None
                )
                txns.append(
                    ParsedTxn(
                        post_date=date,
                        description_raw=raw_desc,
                        description_norm=norm,
                        amount_cents=amount,
                        direction=direction,
                        balance_cents=balance,
                        page=page.number,
                        verdict=verdict,
                        dedupe=dedupe_key(account_last4, date, amount, norm),
                    )
                )
    return txns


def txns_as_dicts(txns: list[ParsedTxn]) -> list[dict]:
    out = []
    for t in txns:
        kind = t.verdict.kind if t.verdict else CategoryKind.unknown
        out.append(
            {
                "post_date": t.post_date.isoformat(),
                "description_raw": t.description_raw,
                "description_norm": t.description_norm,
                "amount_cents": t.amount_cents,
                "direction": t.direction.value,
                "balance_cents": t.balance_cents,
                "page": t.page,
                "category_code": t.verdict.code if t.verdict else None,
                "category_kind": kind.value,
                "rule_layer": t.verdict.layer if t.verdict else None,
                "dedupe_key": t.dedupe,
            }
        )
    return out
