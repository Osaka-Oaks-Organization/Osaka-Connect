"""Stripe webhook: insert first, process later. No card data on this host."""
from __future__ import annotations

import datetime as dt
from typing import Any

from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.ledger.models import Entitlement, WebhookEvent
from app.ledger.stripe_sig import WebhookSignatureError, verify_stripe_signature

__all__ = [
    "WebhookSignatureError",
    "verify_stripe_signature",
    "ingest_webhook",
    "apply_entitlement_from_payload",
    "process_webhook",
]


def ingest_webhook(db: Session, provider: str, event_id: str, payload: dict[str, Any]) -> bool:
    """Write the row. Returns False if this event id was already stored."""
    stmt = (
        insert(WebhookEvent)
        .values(provider_event_id=event_id, provider=provider, payload=payload)
        .on_conflict_do_nothing(index_elements=["provider_event_id"])
    )
    result = db.execute(stmt)
    return result.rowcount > 0


def apply_entitlement_from_payload(db: Session, event: WebhookEvent, org_id: int) -> None:
    """Never apply deltas. Use the object snapshot in the stored payload."""
    obj = (event.payload.get("data") or {}).get("object") or {}
    status = str(obj.get("status") or "active")
    if status not in {"trialing", "active", "past_due", "canceled"}:
        status = "active"
    plan = obj.get("plan") or obj.get("items", {}).get("data", [{}])[0].get("price") or {}
    plan_code = str(plan.get("id") or obj.get("id") or "unknown")
    current_period_end = obj.get("current_period_end")
    if current_period_end:
        valid_until = dt.datetime.fromtimestamp(int(current_period_end), tz=dt.timezone.utc)
    else:
        valid_until = dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=30)
    row = db.get(Entitlement, org_id)
    if row is None:
        db.add(
            Entitlement(
                org_id=org_id,
                plan_code=plan_code,
                pages_quota=int(obj.get("pages_quota") or 0),
                seats=int(obj.get("quantity") or 1),
                status=status,
                valid_until=valid_until,
                updated_from=event.provider_event_id,
            )
        )
    else:
        row.plan_code = plan_code
        row.status = status
        row.valid_until = valid_until
        row.updated_from = event.provider_event_id
        row.seats = int(obj.get("quantity") or row.seats)


def process_webhook(db: Session, event_id: str, org_id: int | None = None) -> None:
    event = db.get(WebhookEvent, event_id)
    if event is None or event.processed_at is not None:
        return
    try:
        if event.provider == "stripe" and org_id is not None:
            etype = str(event.payload.get("type") or "")
            if etype.startswith("customer.subscription") or etype in {
                "invoice.paid",
                "invoice.payment_failed",
            }:
                apply_entitlement_from_payload(db, event, org_id)
        event.processed_at = dt.datetime.now(dt.timezone.utc)
        event.error = None
    except Exception as exc:
        event.error = str(exc)
        raise
