"""Stage-10 insight evaluator.

Orchestration in Python, arithmetic in integer cents. The DB function
evaluate_runway_facts() is the production source of facts; this module is the
same logic over a list of period totals so tests (and the TS port) stay honest.
"""
from __future__ import annotations

import datetime as dt
from dataclasses import dataclass, field
from typing import Any, Literal

from app.insights.jsonlogic import JsonLogicError, apply
from app.insights.math import (
    TemplateFactsError,
    percentile_disc_50,
    render_template,
    runway_months_label,
)
from app.insights.rules import RULES_BY_KEY, SEED_RULES

Suppressed = Literal[
    "insufficient_history",
    "zero_median_outflow",
    "predicate_false",
    "missing_required_fact",
    "invalid_predicate",
]


@dataclass(frozen=True)
class MatrixPeriod:
    """One reconciled (or not) month from matrix_period_totals — never raw txns."""

    period_start: dt.date
    period_end: dt.date
    inflow_cents: int
    outflow_cents: int
    liquid_balance_cents: int
    reconciled: bool
    statement_ids: list[int] = field(default_factory=list)
    matrix_cell_ids: list[int] = field(default_factory=list)


def _validate_runway_facts(facts: dict[str, Any]) -> dict[str, Any]:
    required: dict[str, type] = {
        "liquid_balance_cents": int,
        "median_monthly_outflow_cents": int,
        "runway_months": str,
        "period_start": str,
        "period_end": str,
    }
    missing = [k for k in required if k not in facts]
    if missing:
        raise TemplateFactsError(f"facts missing keys: {missing}")
    for key, typ in required.items():
        if not isinstance(facts[key], typ) or isinstance(facts[key], bool):
            raise TemplateFactsError(f"fact {key} must be {typ.__name__}")
    return facts


@dataclass
class InsightResult:
    rule_key: str
    emitted: bool
    suppressed: str | None = None
    severity: int | None = None
    facts: dict[str, Any] | None = None
    message: str | None = None
    evidence: list[tuple[str, int]] = field(default_factory=list)
    period_count: int = 0


def evaluate_insights(
    periods: list[MatrixPeriod],
    rules: list[dict[str, Any]] | None = None,
) -> list[InsightResult]:
    rules = rules if rules is not None else SEED_RULES
    return [evaluate_rule(rule, periods) for rule in rules if rule.get("enabled", True)]


def evaluate_rule(rule: dict[str, Any], periods: list[MatrixPeriod]) -> InsightResult:
    key = str(rule["rule_key"])
    min_periods = int(rule.get("min_periods", 3))
    usable = [p for p in periods if p.reconciled]
    if len(usable) < min_periods:
        return InsightResult(
            rule_key=key,
            emitted=False,
            suppressed="insufficient_history",
            period_count=len(usable),
        )

    latest = max(usable, key=lambda p: p.period_end)
    median = percentile_disc_50([p.outflow_cents for p in usable])
    if median is None or median == 0:
        return InsightResult(
            rule_key=key,
            emitted=False,
            suppressed="zero_median_outflow",
            period_count=len(usable),
        )

    facts_in = {
        "liquid_balance_cents": latest.liquid_balance_cents,
        "median_monthly_outflow_cents": median,
        "runway_months": runway_months_label(latest.liquid_balance_cents, median),
        "period_start": latest.period_start.isoformat(),
        "period_end": latest.period_end.isoformat(),
        "statement_ids": list(latest.statement_ids),
    }
    required = list(rule.get("requires") or [])
    missing = [name for name in required if name not in facts_in]
    if missing:
        return InsightResult(
            rule_key=key,
            emitted=False,
            suppressed="missing_required_fact",
            period_count=len(usable),
        )

    try:
        fired = bool(apply(rule["predicate"], facts_in))
    except (JsonLogicError, TypeError):
        return InsightResult(
            rule_key=key,
            emitted=False,
            suppressed="invalid_predicate",
            period_count=len(usable),
        )
    if not fired:
        return InsightResult(
            rule_key=key,
            emitted=False,
            suppressed="predicate_false",
            period_count=len(usable),
            facts=facts_in,
        )

    facts = _validate_runway_facts(facts_in)
    message = render_template(str(rule["template"]), facts)

    evidence: list[tuple[str, int]] = [
        ("statement", sid) for sid in latest.statement_ids
    ]
    evidence.extend(("matrix_cell", cid) for cid in latest.matrix_cell_ids)

    return InsightResult(
        rule_key=key,
        emitted=True,
        severity=int(rule.get("severity", 1)),
        facts=facts,
        message=message,
        evidence=evidence,
        period_count=len(usable),
    )


def rule_for(key: str) -> dict[str, Any]:
    return RULES_BY_KEY[key]
