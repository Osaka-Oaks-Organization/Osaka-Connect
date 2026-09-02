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

    from app.db import SessionLocal
    from app.pipeline.run import ingest

    raw = Path(payload["path"]).read_bytes()
    db = SessionLocal()
    try:
        result = ingest(
            raw,
            password=payload.get("password"),
            cloud_ocr_allowed=payload.get("cloud_ocr_allowed", True),
            opening_cents=payload.get("opening_cents"),
            closing_cents=payload.get("closing_cents"),
            account_last4=payload.get("account_last4"),
            db=db,
        )
        org_id = payload.get("org_id")
        if org_id:
            from app.ledger.economics import record_extraction

            try:
                record_extraction(
                    db,
                    org_id=int(org_id),
                    page_count=int(result.get("pageCount") or 0),
                    winner=str(result.get("winner") or ""),
                    statement_id=payload.get("statement_id"),
                )
                db.commit()
            except Exception:
                db.rollback()
        else:
            db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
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


@celery.task(name="pipeline.detect_subscriptions")
def detect_subscriptions_task(payload: dict) -> dict:
    profile_id = payload.get("profile_id")
    if not profile_id:
        payload["subscriptions"] = {"skipped": "no_profile_id"}
        return payload
    from app.db import SessionLocal
    from app.insights.persist import refresh_subscriptions

    db = SessionLocal()
    try:
        payload["subscriptions"] = refresh_subscriptions(db, int(profile_id))
        db.commit()
    except Exception as exc:
        db.rollback()
        payload["subscriptions"] = {"skipped": "detect_failed", "error": str(exc)}
    finally:
        db.close()
    return payload


@celery.task(name="ledger.close_period")
def close_period_task(payload: dict) -> dict:
    """Match provider payouts to journal_entry.source_ref. Halt on mismatch."""
    from app.db import SessionLocal
    from app.ledger.close import ProviderTxn, close_period

    db = SessionLocal()
    try:
        source = str(payload.get("source") or "stripe")
        refs = payload.get("source_refs") or []
        result = close_period(
            db,
            source=source,
            provider_txns=[ProviderTxn(source_ref=str(r), source=source) for r in refs],
        )
        if not result.ok:
            return {
                "ok": False,
                "halted": True,
                "missing_in_ledger": result.missing_in_ledger,
                "missing_in_provider": result.missing_in_provider,
            }
        return {"ok": True, "closed": True}
    finally:
        db.close()


@celery.task(name="billing.process_webhook")
def process_webhook_task(event_id: str, org_id: int | None = None) -> dict:
    from app.db import SessionLocal
    from app.ledger.webhooks import process_webhook

    db = SessionLocal()
    try:
        process_webhook(db, event_id, org_id)
        db.commit()
        return {"ok": True, "event_id": event_id}
    except Exception as exc:
        db.rollback()
        return {"ok": False, "error": str(exc)}
    finally:
        db.close()


def ingest_chain(path: str, **kwargs):
    return chain(
        extract_task.s({"path": path, **kwargs}),
        ingest_task.s(),
        evaluate_insights_task.s(),
        detect_subscriptions_task.s(),
    )
