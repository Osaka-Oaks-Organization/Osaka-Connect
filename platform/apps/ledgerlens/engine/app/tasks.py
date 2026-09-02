"""Celery worker. Pipeline modules are complete; this wires the chain."""
from __future__ import annotations

from celery import Celery, chain

from app.config import settings

celery = Celery("statement-engine", broker=settings.redis_url, backend=settings.redis_url)
celery.conf.task_default_queue = "pipeline"


@celery.task(name="pipeline.extract")
def extract_task(payload: dict) -> dict:
    from pathlib import Path

    from app.pipeline.extract import extract

    raw = Path(payload["path"]).read_bytes()
    pages = extract(raw, payload.get("password"))
    payload["pageCount"] = len(pages)
    payload["tiers"] = [p.tier.value for p in pages]
    return payload


@celery.task(name="pipeline.ingest")
def ingest_task(payload: dict) -> dict:
    from pathlib import Path

    from app.pipeline.run import ingest

    raw = Path(payload["path"]).read_bytes()
    result = ingest(
        raw,
        password=payload.get("password"),
        cloud_ocr_allowed=payload.get("cloud_ocr_allowed", True),
        opening_cents=payload.get("opening_cents"),
        closing_cents=payload.get("closing_cents"),
        account_last4=payload.get("account_last4"),
    )
    payload["ingest"] = {
        "ok": result["ok"],
        "winner": result["winner"],
        "txnCount": len(result["transactions"]),
        "reconcile": result["reconcile"],
    }
    return payload


@celery.task(name="pipeline.evaluate_insights")
def evaluate_insights_task(payload: dict) -> dict:
    """Stage 10. Fires after ingest; skips when reconciliation failed."""
    ingest = payload.get("ingest") or {}
    if not ingest.get("ok"):
        payload["insights"] = {"skipped": "reconcile_failed"}
        return payload
    profile_id = payload.get("profile_id")
    if not profile_id:
        payload["insights"] = {"skipped": "no_profile_id"}
        return payload
    from app.db import SessionLocal
    from app.insights.persist import evaluate_and_persist

    db = SessionLocal()
    try:
        payload["insights"] = evaluate_and_persist(db, int(profile_id))
        db.commit()
    except Exception as exc:
        db.rollback()
        payload["insights"] = {"skipped": "evaluate_failed", "error": str(exc)}
    finally:
        db.close()
    return payload


def ingest_chain(path: str, **kwargs):
    return chain(
        extract_task.s({"path": path, **kwargs}),
        ingest_task.s(),
        evaluate_insights_task.s(),
    )
