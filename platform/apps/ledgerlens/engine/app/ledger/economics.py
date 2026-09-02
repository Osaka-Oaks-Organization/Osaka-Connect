"""Gross-margin helpers: usage + COGS in integer micro-dollars."""
from __future__ import annotations

import datetime as dt

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.ledger.journal import record_cost, record_usage

# Local rungs cost compute only. Cloud OCR is real money past the free tier.
# Rates live in ocr_provider.cost_per_page_micros (ops-updated; never a float).
CATEGORY_FOR = {
    "pdfplumber": "compute",
    "ocrmypdf_tesseract": "compute",
    "paddle_ppstructure": "compute",
    "docling": "compute",
    "adobe_extract": "ocr",
    "textract": "ocr",
}


def record_extraction(
    db: Session,
    *,
    org_id: int,
    page_count: int,
    winner: str,
    statement_id: int | None = None,
    occurred_at: dt.datetime | None = None,
) -> None:
    if page_count <= 0 or not winner or winner.startswith("ladder_error"):
        return
    when = occurred_at or dt.datetime.now(dt.timezone.utc)
    record_usage(
        db,
        org_id=org_id,
        metric="pages_extracted",
        quantity=page_count,
        occurred_at=when,
        statement_id=statement_id,
    )
    micros = db.execute(
        text("SELECT cost_per_page_micros FROM ocr_provider WHERE name = :name"),
        {"name": winner},
    ).scalar()
    if micros is None:
        micros = 0
    record_cost(
        db,
        org_id=org_id,
        statement_id=statement_id,
        category=CATEGORY_FOR.get(winner, "compute"),
        provider=winner,
        units=page_count,
        cost_micros=int(micros) * page_count,
    )
