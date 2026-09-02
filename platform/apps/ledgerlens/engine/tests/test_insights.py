"""Stage-10 integer math + JSONLogic gating. No database required."""
from __future__ import annotations

import datetime as dt
import unittest

from app.insights.evaluate import MatrixPeriod, evaluate_insights
from app.insights.goals import LedgerTxn, detect_contributions, project_goal
from app.insights.jsonlogic import apply
from app.insights.math import (
    TemplateFactsError,
    percentile_disc_50,
    render_template,
    required_monthly_cents,
    runway_months_label,
)
from app.insights.rules import EMERGENCY_FUND_THIN


def _month(n: int, outflow: int, liquid: int, reconciled: bool = True) -> MatrixPeriod:
    start = dt.date(2026, n, 1)
    end = dt.date(2026, n, 28)
    return MatrixPeriod(
        period_start=start,
        period_end=end,
        inflow_cents=400000,
        outflow_cents=outflow,
        liquid_balance_cents=liquid,
        reconciled=reconciled,
        statement_ids=[n],
    )


class TestIntegerMath(unittest.TestCase):
    def test_percentile_disc_picks_middle_without_averaging(self):
        self.assertEqual(percentile_disc_50([10, 100, 20]), 20)
        self.assertEqual(percentile_disc_50([317666, 317666, 800000]), 317666)

    def test_required_contribution_is_ceiling_division(self):
        # $5,000 target, $1,200 saved, 8 months → $475/mo not $474.99
        self.assertEqual(required_monthly_cents(500_000, 120_000, 8), 47_500)
        self.assertIsNone(required_monthly_cents(500_000, 120_000, 0))
        self.assertEqual(required_monthly_cents(100, 200, 3), 0)

    def test_runway_label_is_integer_division(self):
        self.assertEqual(runway_months_label(169_472, 317_666), "0.53")

    def test_template_refuses_missing_placeholders(self):
        with self.assertRaises(TemplateFactsError):
            render_template("Based on your {label} and {amount}", {"amount": "1"})


class TestJsonLogic(unittest.TestCase):
    def test_emergency_fund_predicate_stays_in_integers(self):
        pred = EMERGENCY_FUND_THIN["predicate"]
        thin = {
            "liquid_balance_cents": 169_472,
            "median_monthly_outflow_cents": 317_666,
        }
        fat = {
            "liquid_balance_cents": 1_000_000,
            "median_monthly_outflow_cents": 317_666,
        }
        self.assertTrue(apply(pred, thin))
        self.assertFalse(apply(pred, fat))
        self.assertFalse(apply(pred, {"liquid_balance_cents": 1, "median_monthly_outflow_cents": 0}))


class TestEvaluate(unittest.TestCase):
    def test_suppresses_short_history(self):
        out = evaluate_insights([_month(1, 1000, 100), _month(2, 1000, 100)])
        self.assertEqual(out[0].suppressed, "insufficient_history")
        self.assertFalse(out[0].emitted)

    def test_excludes_unreconciled_periods(self):
        periods = [
            _month(1, 300_000, 50_000),
            _month(2, 300_000, 50_000),
            _month(3, 300_000, 50_000, reconciled=False),
        ]
        out = evaluate_insights(periods)
        self.assertEqual(out[0].suppressed, "insufficient_history")

    def test_emits_thin_runway_with_evidence(self):
        periods = [
            _month(1, 317_666, 169_472),
            _month(2, 317_666, 169_472),
            _month(3, 317_666, 169_472),
        ]
        out = evaluate_insights(periods)[0]
        self.assertTrue(out.emitted)
        self.assertEqual(out.facts["runway_months"], "0.53")
        self.assertIn("0.53 months", out.message)
        self.assertEqual(out.evidence, [("statement", 3)])

    def test_zero_outflow_suppresses(self):
        periods = [_month(1, 0, 100), _month(2, 0, 100), _month(3, 0, 100)]
        self.assertEqual(evaluate_insights(periods)[0].suppressed, "zero_median_outflow")


class TestGoals(unittest.TestCase):
    def test_past_target_abandons_instead_of_negative_contribution(self):
        proj = project_goal(
            target_cents=500_000,
            saved_cents=10_000,
            target_date=dt.date(2020, 1, 1),
            today=dt.date(2026, 9, 2),
        )
        self.assertEqual(proj.status, "abandoned")
        self.assertIsNone(proj.required_cents)

    def test_detects_contribution_from_ledger_not_self_report(self):
        hits = detect_contributions(
            goal_name="Emergency fund",
            funding_entity_id=9,
            transactions=[
                LedgerTxn(1, 9, "TRANSFER TO EMERGENCY FUND", 25_000, "transfer"),
                LedgerTxn(2, 9, "STARBUCKS", -650, "expense"),
            ],
        )
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0].transaction_id, 1)
        self.assertEqual(hits[0].match_rule, "goal_name_in_description")


if __name__ == "__main__":
    unittest.main()
