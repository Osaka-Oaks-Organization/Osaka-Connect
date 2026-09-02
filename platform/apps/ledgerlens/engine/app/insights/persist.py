"""Persist evaluate_insights() results. Called from Celery on reconcile.success."""
from __future__ import annotations

import datetime as dt
from typing import Any

from sqlalchemy import delete, select, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.insights.evaluate import InsightResult, MatrixPeriod, evaluate_insights
from app.insights.goals import LedgerTxn, detect_contributions, project_goal
from app.insights.models import (
    GoalContribution,
    InsightEvidence,
    InsightInstance,
    InsightRule,
    InsightSuppression,
    MatrixPeriodTotal,
    SavingsGoal,
)
from app.insights.rules import SEED_RULES


def seed_rules(db: Session) -> None:
    for rule in SEED_RULES:
        db.merge(
            InsightRule(
                rule_key=rule["rule_key"],
                severity=rule["severity"],
                requires=rule["requires"],
                min_periods=rule["min_periods"],
                predicate=rule["predicate"],
                template=rule["template"],
                evidence=rule["evidence"],
                enabled=True,
            )
        )
    db.flush()


def load_rules(db: Session) -> list[dict[str, Any]]:
    rows = db.scalars(select(InsightRule).where(InsightRule.enabled.is_(True))).all()
    if not rows:
        return list(SEED_RULES)
    return [
        {
            "rule_key": r.rule_key,
            "severity": r.severity,
            "requires": list(r.requires or []),
            "min_periods": r.min_periods,
            "predicate": r.predicate,
            "template": r.template,
            "evidence": list(r.evidence or []),
            "enabled": r.enabled,
        }
        for r in rows
    ]


def periods_for_profile(db: Session, profile_id: int) -> list[MatrixPeriod]:
    rows = db.scalars(
        select(MatrixPeriodTotal)
        .where(MatrixPeriodTotal.profile_id == profile_id)
        .order_by(MatrixPeriodTotal.period_end.asc())
    ).all()
    return [
        MatrixPeriod(
            period_start=r.period_start,
            period_end=r.period_end,
            inflow_cents=r.inflow_cents,
            outflow_cents=r.outflow_cents,
            liquid_balance_cents=r.liquid_balance_cents,
            reconciled=r.reconciled,
            statement_ids=list(r.statement_ids or []),
            matrix_cell_ids=[r.id],
        )
        for r in rows
    ]


def persist_results(db: Session, profile_id: int, results: list[InsightResult]) -> dict[str, Any]:
    emitted: list[dict[str, Any]] = []
    suppressed: list[dict[str, Any]] = []
    today_end = dt.date.today()
    for result in results:
        period_end = today_end
        period_start = today_end
        if result.facts:
            period_end = dt.date.fromisoformat(str(result.facts["period_end"]))
            period_start = dt.date.fromisoformat(str(result.facts["period_start"]))
        if not result.emitted:
            stmt = (
                insert(InsightSuppression)
                .values(
                    profile_id=profile_id,
                    rule_key=result.rule_key,
                    period_end=period_end,
                    reason=result.suppressed or "unknown",
                )
                .on_conflict_do_update(
                    constraint="uq_insight_suppression",
                    set_={"reason": result.suppressed or "unknown", "generated_at": dt.datetime.now(dt.timezone.utc)},
                )
            )
            db.execute(stmt)
            suppressed.append({"rule_key": result.rule_key, "reason": result.suppressed})
            continue

        inst = db.scalars(
            select(InsightInstance).where(
                InsightInstance.profile_id == profile_id,
                InsightInstance.rule_key == result.rule_key,
                InsightInstance.period_end == period_end,
            )
        ).first()
        if inst is None:
            inst = InsightInstance(
                profile_id=profile_id,
                rule_key=result.rule_key,
                period_start=period_start,
                period_end=period_end,
                severity=result.severity or 1,
                facts=result.facts or {},
            )
            db.add(inst)
            db.flush()
        else:
            inst.severity = result.severity or inst.severity
            inst.facts = result.facts or inst.facts
            inst.period_start = period_start
            inst.generated_at = dt.datetime.now(dt.timezone.utc)
            db.flush()

        db.execute(delete(InsightEvidence).where(InsightEvidence.insight_id == inst.id))
        for source_table, source_id in result.evidence:
            db.add(
                InsightEvidence(
                    insight_id=inst.id,
                    source_table=source_table,
                    source_id=source_id,
                )
            )
        emitted.append(
            {
                "id": inst.id,
                "rule_key": result.rule_key,
                "message": result.message,
                "facts": result.facts,
                "severity": result.severity,
            }
        )
    return {"emitted": emitted, "suppressed": suppressed}


def evaluate_and_persist(db: Session, profile_id: int) -> dict[str, Any]:
    seed_rules(db)
    db.execute(text("SELECT refresh_matrix_period_totals(:pid)"), {"pid": profile_id})
    db.flush()
    results = evaluate_insights(periods_for_profile(db, profile_id), load_rules(db))
    out = persist_results(db, profile_id, results)
    out["goals"] = refresh_goals(db, profile_id)
    out["subscriptions"] = refresh_subscriptions(db, profile_id)
    return out


def refresh_subscriptions(db: Session, profile_id: int) -> list[dict[str, Any]]:
    from app.ledger.subscriptions import Outflow, detect_subscriptions, persist_detected
    from app.models import Transaction
    from app.profile.models import Profile

    profile = db.get(Profile, profile_id)
    if profile is None:
        return []
    txns = db.scalars(select(Transaction).where(Transaction.entity_id == profile.entity_id)).all()
    found = detect_subscriptions(
        [
            Outflow(
                id=t.id,
                posted_date=t.post_date,
                amount_cents=t.amount_cents,
                description=t.description_norm,
            )
            for t in txns
        ]
    )
    try:
        return persist_detected(db, profile_id, found)
    except Exception:
        return [
            {
                "merchant_norm": s.merchant_norm,
                "cadence": s.cadence,
                "typical_cents": s.typical_cents,
                "last_cents": s.last_cents,
                "status": s.status,
                "price_increased": s.price_increased,
            }
            for s in found
        ]


def refresh_goals(db: Session, profile_id: int) -> list[dict[str, Any]]:
    from app.models import Transaction

    goals = db.scalars(
        select(SavingsGoal).where(SavingsGoal.profile_id == profile_id)
    ).all()
    payload: list[dict[str, Any]] = []
    for goal in goals:
        txns = db.scalars(
            select(Transaction).where(
                Transaction.entity_id == goal.funding_entity_id
            ) if goal.funding_entity_id else select(Transaction).limit(0)
        ).all()
        ledger = [
            LedgerTxn(
                id=t.id,
                entity_id=t.entity_id,
                description_norm=t.description_norm,
                amount_cents=t.amount_cents,
                category_kind=t.category_kind.value if hasattr(t.category_kind, "value") else str(t.category_kind),
            )
            for t in txns
        ]
        if not goal.funding_entity_id:
            # Still scan by goal name across the profile's entity.
            from app.profile.models import Profile

            profile = db.get(Profile, profile_id)
            if profile:
                named = db.scalars(
                    select(Transaction).where(Transaction.entity_id == profile.entity_id)
                ).all()
                ledger = [
                    LedgerTxn(
                        id=t.id,
                        entity_id=t.entity_id,
                        description_norm=t.description_norm,
                        amount_cents=t.amount_cents,
                        category_kind=t.category_kind.value if hasattr(t.category_kind, "value") else str(t.category_kind),
                    )
                    for t in named
                ]
        detected = detect_contributions(
            goal_name=goal.name,
            funding_entity_id=goal.funding_entity_id,
            transactions=ledger,
        )
        for hit in detected:
            stmt = (
                insert(GoalContribution)
                .values(
                    goal_id=goal.id,
                    transaction_id=hit.transaction_id,
                    amount_cents=hit.amount_cents,
                    match_rule=hit.match_rule,
                    confidence=hit.confidence,
                )
                .on_conflict_do_nothing(constraint="uq_goal_txn")
            )
            db.execute(stmt)
        existing = db.scalars(
            select(GoalContribution).where(GoalContribution.goal_id == goal.id)
        ).all()
        saved = sum(abs(c.amount_cents) for c in existing)
        proj = project_goal(
            target_cents=goal.target_cents,
            saved_cents=saved,
            target_date=goal.target_date,
        )
        if proj.status != goal.status:
            goal.status = proj.status
        payload.append(
            {
                "id": goal.id,
                "name": goal.name,
                "status": goal.status,
                "target_cents": goal.target_cents,
                "saved_cents": saved,
                "target_date": goal.target_date.isoformat(),
                "required_cents": proj.required_cents,
                "months_remaining": proj.months_remaining,
                "contributions": len(existing),
            }
        )
    return payload
