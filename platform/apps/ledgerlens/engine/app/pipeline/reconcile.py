"""
THE QUALITY GATE.

A bank statement is one of the few documents that can prove its own extraction
correct, because it carries a redundant running balance:

    opening + SUM(signed amounts) == closing
    balance[n-1] + amount[n]      == balance[n]     for every row

If both hold, your extraction is *provably* right — no sampling, no eyeballing.
If they don't, the first row where the chain breaks tells you which page to
re-extract at a higher tier.

Build this before you build any UI. It is the difference between a demo and a
system you'd let touch someone's credit file.
"""
from __future__ import annotations

from dataclasses import dataclass

from app.config import settings


@dataclass
class Row:
    index: int
    page: int
    amount_cents: int          # signed
    balance_cents: int | None


@dataclass
class Result:
    ok: bool
    delta_cents: int
    confidence: float
    break_indices: list[int]
    suspect_pages: list[int]
    reason: str


def reconcile(rows: list[Row], opening_cents: int | None,
              closing_cents: int | None) -> Result:
    tol = settings.reconcile_tolerance_cents

    if not rows:
        return Result(False, 0, 0.0, [], [], "no rows extracted")

    # --- check 1: does the whole statement close? -------------------------
    total = sum(r.amount_cents for r in rows)
    delta = 0
    if opening_cents is not None and closing_cents is not None:
        delta = (opening_cents + total) - closing_cents
        envelope_ok = abs(delta) <= tol
    else:
        envelope_ok = False   # can't verify without both anchors

    # --- check 2: where exactly does the chain break? ---------------------
    # This is the useful one. It localises the error to a row, hence a page.
    breaks: list[int] = []
    prev = opening_cents
    for r in rows:
        if r.balance_cents is None or prev is None:
            prev = r.balance_cents if r.balance_cents is not None else prev
            continue
        if abs((prev + r.amount_cents) - r.balance_cents) > tol:
            breaks.append(r.index)
        prev = r.balance_cents

    suspect_pages = sorted({rows[i].page for i in breaks if i < len(rows)})

    with_balance = sum(1 for r in rows if r.balance_cents is not None)
    if with_balance == 0:
        # Credit card statements often omit a running balance. Fall back to the
        # envelope check alone and cap confidence accordingly.
        conf = 0.85 if envelope_ok else 0.30
        return Result(envelope_ok, delta, conf, [], [],
                      "no running balance column; envelope check only")

    chain_ok = not breaks
    conf = round(1.0 - (len(breaks) / with_balance), 3)

    if envelope_ok and chain_ok:
        return Result(True, 0, 1.0, [], [], "fully reconciled")

    reason = []
    if not envelope_ok:
        reason.append(f"envelope off by {delta} cents")
    if breaks:
        reason.append(f"{len(breaks)} chain break(s) on page(s) {suspect_pages}")

    return Result(False, delta, max(conf, 0.0), breaks, suspect_pages,
                  "; ".join(reason))


# ---------------------------------------------------------------------------
def classify_failure(res: Result, rows: list[Row]) -> str:
    """Not all failures deserve a cloud call. Triage them.

    single_row_ocr   -> one bad digit; re-OCR that page (cheap, high yield)
    missing_rows     -> a whole page or table continuation was dropped
    sign_convention  -> delta == 2 * some row; a debit was parsed as a credit
    unrecoverable    -> route to human review, don't burn API spend
    """
    if res.ok:
        return "ok"

    if len(res.break_indices) == 1:
        return "single_row_ocr"

    # A flipped sign shows up as a delta that is exactly twice a row amount.
    if res.delta_cents and res.delta_cents % 2 == 0:
        half = abs(res.delta_cents) // 2
        if any(abs(r.amount_cents) == half for r in rows):
            return "sign_convention"

    if len(res.break_indices) > 0.4 * max(len(rows), 1):
        return "unrecoverable"

    return "missing_rows"
