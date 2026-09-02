"""Insight rules as data — same move as the OCR provider registry."""
from __future__ import annotations

from typing import Any

EMERGENCY_FUND_THIN: dict[str, Any] = {
    "rule_key": "emergency_fund_thin",
    "severity": 2,
    "requires": ["liquid_balance_cents", "median_monthly_outflow_cents"],
    "min_periods": 3,
    "predicate": {
        "and": [
            {">": [{"var": "median_monthly_outflow_cents"}, 0]},
            {
                "<": [
                    {"*": [{"var": "liquid_balance_cents"}, 100]},
                    {"*": [{"var": "median_monthly_outflow_cents"}, 300]},
                ]
            },
        ]
    },
    "template": (
        "At {runway_months} months of coverage, your emergency fund is below "
        "the 3-month benchmark."
    ),
    "evidence": ["statement_ids"],
}

SUBSCRIPTION_PRICE_INCREASE: dict[str, Any] = {
    "rule_key": "subscription_price_increase",
    "severity": 2,
    "requires": ["typical_cents", "last_cents", "merchant_norm"],
    "min_periods": 3,
    "predicate": {
        "and": [
            {">": [{"var": "last_cents"}, {"var": "typical_cents"}]},
            {">": [{"var": "typical_cents"}, 0]},
        ]
    },
    "template": "{merchant_norm} went from {typical_display} to {last_display}.",
    "evidence": ["transaction_ids"],
}

SEED_RULES: list[dict[str, Any]] = [EMERGENCY_FUND_THIN]
RULES_BY_KEY: dict[str, dict[str, Any]] = {r["rule_key"]: r for r in SEED_RULES}

# Product-level licence traps for this stage (not OCR rungs).
EXCLUDED = {
    "grafana": "AGPL-3.0. Fine as a separate internal ops tool. Do not embed in-product.",
    "metabase": "AGPL-3.0 OSS edition. Same as Grafana — ops only, never in-product.",
    "sentry": "FSL/BSL — not OSI-approved. Use OpenTelemetry (Apache-2.0) plus Postgres logs.",
    "elasticsearch": "SSPL. Same category as the Redis exclusion. OpenSearch (Apache-2.0) if needed.",
    "highcharts": "Proprietary. Free for non-commercial only. Use a hand-rolled SVG or Recharts (MIT).",
}
