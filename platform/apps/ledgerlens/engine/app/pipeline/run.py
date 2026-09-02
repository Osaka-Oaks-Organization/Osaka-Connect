"""Orchestrate extract → parse → categorize → reconcile → ladder escalate.

Existing extract() (tiers 1–2) stays the default path. The provider ladder is
an additive rescue for pages that fail the quality gate.
"""
from __future__ import annotations

import logging
from pathlib import Path

from app.config import settings
from app.models import Tier
from app.pipeline.categorize import Categorizer
from app.pipeline.extract import Page, escalate, extract
from app.pipeline.parse import ParsedTxn, parse_pages, txns_as_dicts
from app.pipeline.providers import Budget, LADDERS, walk
from app.pipeline.reconcile import Row, classify_failure, reconcile

log = logging.getLogger(__name__)

RULES = Path(__file__).with_name("seed_rules.yaml")
_categorizer: Categorizer | None = None


def categorizer() -> Categorizer:
    global _categorizer
    if _categorizer is None:
        _categorizer = Categorizer(RULES)
    return _categorizer


def _to_rows(txns: list[ParsedTxn]) -> list[Row]:
    return [
        Row(
            index=i,
            page=t.page,
            amount_cents=t.amount_cents,
            balance_cents=t.balance_cents,
        )
        for i, t in enumerate(txns)
    ]


def _handlers():
    """Lazy so optional rungs (paddle, docling, adobe) don't import at boot."""
    from app.pipeline.extract import extract_cloud_ocr, extract_local_ocr, extract_native
    from app.pipeline.ocr_adobe import extract_adobe
    from app.pipeline.ocr_local import docling_tables, ocrmypdf_layer, paddle_tables

    def pdfplumber(raw: bytes, pages: list[int]):
        all_pages = extract_native(raw)
        return {n: all_pages[n - 1] for n in pages if 0 < n <= len(all_pages)}

    def ocrmypdf_tesseract(raw: bytes, pages: list[int]):
        layered = ocrmypdf_layer(raw)
        return extract_local_ocr(layered, pages)

    return {
        "pdfplumber": pdfplumber,
        "ocrmypdf_tesseract": ocrmypdf_tesseract,
        "paddle_ppstructure": paddle_tables,
        "docling": docling_tables,
        "adobe_extract": extract_adobe,
        "textract": extract_cloud_ocr,
    }


def _coerce_page(n: int, payload: object) -> Page | None:
    if isinstance(payload, Page):
        return payload
    if isinstance(payload, list):
        return Page(number=n, text="", tables=payload, tier=Tier.local_ocr)
    return None


def ingest(
    raw: bytes,
    *,
    password: str | None = None,
    cloud_ocr_allowed: bool = True,
    opening_cents: int | None = None,
    closing_cents: int | None = None,
    account_last4: str | None = None,
    db=None,
) -> dict:
    pages = extract(raw, password)
    cat = categorizer()
    txns = parse_pages(pages, account_last4=account_last4, categorizer=cat)
    rec = reconcile(_to_rows(txns), opening_cents, closing_cents)

    winner = "extract_native+local_ocr"
    if not rec.ok and rec.suspect_pages:
        ladder = LADDERS.get(settings.extraction_ladder, LADDERS["hybrid_free"])
        budget = Budget(used={})

        def ok(payload: dict) -> bool:
            recovered: list[Page] = []
            if isinstance(payload, dict):
                for n, v in payload.items():
                    page = _coerce_page(int(n), v)
                    if page:
                        recovered.append(page)
            if not recovered:
                return False
            by_num = {p.number: p for p in pages}
            for p in recovered:
                by_num[p.number] = p
            merged = [by_num[n] for n in sorted(by_num)]
            retry = parse_pages(merged, account_last4=account_last4, categorizer=cat)
            return reconcile(_to_rows(retry), opening_cents, closing_cents).ok

        try:
            last, winner = walk(
                raw,
                rec.suspect_pages,
                ladder,
                budget,
                _handlers(),
                ok,
                doc_allows_cloud=cloud_ocr_allowed and settings.allow_cloud_ocr,
                db=db,
            )
            if isinstance(last, dict):
                by_num = {p.number: p for p in pages}
                for n, v in last.items():
                    page = _coerce_page(int(n), v)
                    if page:
                        by_num[page.number] = page
                pages = [by_num[n] for n in sorted(by_num)]
                txns = parse_pages(pages, account_last4=account_last4, categorizer=cat)
                rec = reconcile(_to_rows(txns), opening_cents, closing_cents)
        except Exception as e:
            log.warning("ladder walk failed, keeping tier-1/2 result: %s", e)
            winner = f"ladder_error:{e}"

        if not rec.ok:
            cloud = escalate(raw, rec.suspect_pages, cloud_ocr_allowed)
            if cloud:
                by_num = {p.number: p for p in pages}
                by_num.update(cloud)
                pages = [by_num[n] for n in sorted(by_num)]
                txns = parse_pages(pages, account_last4=account_last4, categorizer=cat)
                rec = reconcile(_to_rows(txns), opening_cents, closing_cents)
                winner = "textract_escalate"

    return {
        "ok": rec.ok,
        "winner": winner,
        "pageCount": len(pages),
        "pages": [
            {
                "number": p.number,
                "tier": p.tier.value,
                "text": p.text,
                "tableCount": len(p.tables),
            }
            for p in pages
        ],
        "transactions": txns_as_dicts(txns),
        "reconcile": {
            "ok": rec.ok,
            "delta_cents": rec.delta_cents,
            "confidence": rec.confidence,
            "break_indices": rec.break_indices,
            "suspect_pages": rec.suspect_pages,
            "reason": rec.reason,
            "failure_class": None if rec.ok else classify_failure(rec, _to_rows(txns)),
        },
    }
