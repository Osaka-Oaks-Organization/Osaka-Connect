"""Stripe webhook HMAC. No SDK — card data never touches this host."""
from __future__ import annotations

import datetime as dt
import hashlib
import hmac


class WebhookSignatureError(ValueError):
    pass


def verify_stripe_signature(payload: bytes, header: str, secret: str, tolerance_s: int = 300) -> None:
    """HMAC-SHA256 of `{t}.{payload}` as Stripe documents. Verify before JSON parse."""
    parts = dict(p.split("=", 1) for p in header.split(",") if "=" in p)
    timestamp = parts.get("t")
    sig = parts.get("v1")
    if not timestamp or not sig:
        raise WebhookSignatureError("missing Stripe-Signature fields")
    try:
        ts = int(timestamp)
    except ValueError as exc:
        raise WebhookSignatureError("invalid timestamp") from exc
    now = int(dt.datetime.now(dt.timezone.utc).timestamp())
    if abs(now - ts) > tolerance_s:
        raise WebhookSignatureError("timestamp out of tolerance")
    expected = hmac.new(secret.encode(), f"{timestamp}.".encode() + payload, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig):
        raise WebhookSignatureError("bad signature")
