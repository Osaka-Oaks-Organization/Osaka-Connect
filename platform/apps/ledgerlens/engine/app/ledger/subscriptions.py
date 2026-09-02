"""Detect user subscriptions from ledger outflows. No cancel advice — facts only."""
from __future__ import annotations

import datetime as dt
import re
from dataclasses import dataclass, field
from typing import Any

PHONE = re.compile(r"\b\d{3}[-.]?\d{3}[-.]?\d{4}\b")
DATE_FRAG = re.compile(r"\b\d{1,2}/\d{1,2}(?:/\d{2,4})?\b")
STORE = re.compile(r"\b\d{3,}\b")
LONG_DIGITS = re.compile(r"\b\d{6,}\b")
TRAIL_STATE = re.compile(r"\s+[A-Z]{2}$")

CADENCE_BANDS: dict[str, tuple[int, int, int]] = {
    # (lo, hi, typical_days) — median_gap window, then days to project next
    "weekly": (5, 9, 7),
    "biweekly": (11, 17, 14),
    "monthly": (24, 35, 30),
    "quarterly": (81, 99, 91),
    "annual": (345, 385, 365),
}

TOLERANCE_DAYS = {
    "weekly": 2,
    "biweekly": 3,
    "monthly": 4,
    "quarterly": 7,
    "annual": 15,
}


def merchant_norm(raw: str) -> str:
    """Strip phones, store numbers, city/state, dates. Store this; don't recompute in SQL."""
    s = (raw or "").upper()
    s = PHONE.sub(" ", s)
    s = DATE_FRAG.sub(" ", s)
    s = LONG_DIGITS.sub(" ", s)
    s = TRAIL_STATE.sub(" ", s)
    s = re.sub(r"[#*]+", " ", s)
    s = STORE.sub(" ", s)
    return re.sub(r"\s+", " ", s).strip()


def _median_int(values: list[int]) -> int:
    ordered = sorted(values)
    return ordered[len(ordered) // 2]


def classify_cadence(median_gap: int) -> str | None:
    for name, (lo, hi, _) in CADENCE_BANDS.items():
        if lo <= median_gap <= hi:
            return name
    return None


def _confidence(
    observations: int,
    worst_drift: int,
    cadence: str,
    distinct_amounts: int,
) -> int:
    tol = TOLERANCE_DAYS[cadence]
    score = 0
    if observations >= 6:
        score += 40
    elif observations >= 3:
        score += 20
    if worst_drift <= tol:
        score += 30
    if distinct_amounts == 1:
        score += 30
    elif distinct_amounts <= 3:
        score += 10
    return min(100, score)


@dataclass(frozen=True)
class Outflow:
    id: int | str
    posted_date: dt.date
    amount_cents: int
    description: str


@dataclass
class DetectedSub:
    merchant_norm: str
    cadence: str
    amount_type: str
    typical_cents: int
    last_cents: int
    confidence: int
    status: str
    first_seen: dt.date
    last_seen: dt.date
    next_expected: dt.date
    txn_ids: list[int | str] = field(default_factory=list)
    price_increased: bool = False


def detect_subscriptions(
    txns: list[Outflow],
    today: dt.date | None = None,
    min_charges: int = 3,
) -> list[DetectedSub]:
    """Assert nothing until three occurrences. Outflows only."""
    today = today or dt.date.today()
    groups: dict[str, list[Outflow]] = {}
    for t in txns:
        if t.amount_cents >= 0:
            continue
        key = merchant_norm(t.description)
        if not key:
            continue
        groups.setdefault(key, []).append(t)

    found: list[DetectedSub] = []
    for key, rows in groups.items():
        rows = sorted(rows, key=lambda r: r.posted_date)
        if len(rows) < min_charges:
            continue
        gaps = [
            (b.posted_date - a.posted_date).days
            for a, b in zip(rows, rows[1:])
        ]
        if len(gaps) < min_charges - 1:
            continue
        median_gap = _median_int(gaps)
        cadence = classify_cadence(median_gap)
        if cadence is None:
            continue
        typical_days = CADENCE_BANDS[cadence][2]
        worst_drift = max(abs(g - typical_days) for g in gaps)
        amounts = [abs(r.amount_cents) for r in rows]
        prior = amounts[:-1]
        last = amounts[-1]
        typical = _median_int(prior) if prior else last
        distinct_prior = len(set(prior)) if prior else 1
        amount_type = "fixed" if distinct_prior == 1 else "variable"
        last_seen = rows[-1].posted_date
        next_expected = last_seen + dt.timedelta(days=typical_days)
        tol = TOLERANCE_DAYS[cadence]
        status = "lapsed" if today > next_expected + dt.timedelta(days=tol) else "active"
        found.append(
            DetectedSub(
                merchant_norm=key,
                cadence=cadence,
                amount_type=amount_type,
                typical_cents=typical,
                last_cents=last,
                confidence=_confidence(len(rows), worst_drift, cadence, len(set(amounts))),
                status=status,
                first_seen=rows[0].posted_date,
                last_seen=last_seen,
                next_expected=next_expected,
                txn_ids=[r.id for r in rows],
                price_increased=last > typical,
            )
        )
    return sorted(found, key=lambda s: s.last_cents, reverse=True)


def persist_detected(db: Any, profile_id: int, found: list[DetectedSub]) -> list[dict[str, Any]]:
    from sqlalchemy.dialects.postgresql import insert

    from app.ledger.models import DetectedSubscription, SubscriptionOccurrence

    payload: list[dict[str, Any]] = []
    for sub in found:
        stmt = (
            insert(DetectedSubscription)
            .values(
                profile_id=profile_id,
                merchant_norm=sub.merchant_norm,
                cadence=sub.cadence,
                amount_type=sub.amount_type,
                typical_cents=sub.typical_cents,
                last_cents=sub.last_cents,
                confidence=sub.confidence,
                status=sub.status,
                first_seen=sub.first_seen,
                last_seen=sub.last_seen,
                next_expected=sub.next_expected,
            )
            .on_conflict_do_update(
                index_elements=["profile_id", "merchant_norm"],
                set_={
                    "cadence": sub.cadence,
                    "amount_type": sub.amount_type,
                    "typical_cents": sub.typical_cents,
                    "last_cents": sub.last_cents,
                    "confidence": sub.confidence,
                    "status": sub.status,
                    "last_seen": sub.last_seen,
                    "next_expected": sub.next_expected,
                },
            )
            .returning(DetectedSubscription.id)
        )
        sub_id = db.execute(stmt).scalar_one()
        for txn_id in sub.txn_ids:
            if not isinstance(txn_id, int):
                continue
            db.execute(
                insert(SubscriptionOccurrence)
                .values(subscription_id=sub_id, transaction_id=txn_id)
                .on_conflict_do_nothing()
            )
        payload.append(
            {
                "id": sub_id,
                "merchant_norm": sub.merchant_norm,
                "cadence": sub.cadence,
                "amount_type": sub.amount_type,
                "typical_cents": sub.typical_cents,
                "last_cents": sub.last_cents,
                "confidence": sub.confidence,
                "status": sub.status,
                "price_increased": sub.price_increased,
                "first_seen": sub.first_seen.isoformat(),
                "last_seen": sub.last_seen.isoformat(),
                "next_expected": sub.next_expected.isoformat(),
            }
        )
    return payload
