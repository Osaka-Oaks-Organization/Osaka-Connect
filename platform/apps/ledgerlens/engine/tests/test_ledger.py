"""Layer 0: balanced journal posting + subscription detection."""
from __future__ import annotations

import datetime as dt
import hashlib
import hmac
import time
import unittest

from app.insights.jsonlogic import apply
from app.ledger.close_math import diff_refs
from app.ledger.posting import LineIn, UnbalancedEntry, assert_balanced
from app.ledger.stripe_sig import WebhookSignatureError, verify_stripe_signature
from app.ledger.subscriptions import Outflow, detect_subscriptions, merchant_norm


class TestMerchantNorm(unittest.TestCase):
    def test_strips_phone_store_and_state(self):
        self.assertEqual(
            merchant_norm("NETFLIX.COM 866-579-7172 CA"),
            "NETFLIX.COM",
        )
        self.assertEqual(merchant_norm("SQ *COFFEE 4471"), "SQ COFFEE")


class TestDetectSubscriptions(unittest.TestCase):
    def test_needs_three_charges(self):
        rows = [
            Outflow(1, dt.date(2026, 1, 4), -1599, "NETFLIX"),
            Outflow(2, dt.date(2026, 2, 4), -1599, "NETFLIX"),
        ]
        self.assertEqual(detect_subscriptions(rows, today=dt.date(2026, 3, 1)), [])

    def test_monthly_price_increase_is_a_fact(self):
        rows = [
            Outflow(1, dt.date(2026, 1, 4), -1549, "NETFLIX.COM 866-579-7172 CA"),
            Outflow(2, dt.date(2026, 2, 4), -1549, "NETFLIX.COM 866-579-7172 CA"),
            Outflow(3, dt.date(2026, 3, 4), -1799, "NETFLIX.COM 866-579-7172 CA"),
        ]
        found = detect_subscriptions(rows, today=dt.date(2026, 3, 10))
        self.assertEqual(len(found), 1)
        sub = found[0]
        self.assertEqual(sub.merchant_norm, "NETFLIX.COM")
        self.assertEqual(sub.cadence, "monthly")
        self.assertEqual(sub.typical_cents, 1549)
        self.assertEqual(sub.last_cents, 1799)
        self.assertTrue(sub.price_increased)
        pred = {
            "and": [
                {">": [{"var": "last_cents"}, {"var": "typical_cents"}]},
                {">": [{"var": "typical_cents"}, 0]},
            ]
        }
        self.assertTrue(apply(pred, {"last_cents": sub.last_cents, "typical_cents": sub.typical_cents}))

    def test_two_inflows_are_ignored(self):
        rows = [
            Outflow(1, dt.date(2026, 1, 1), 50000, "PAYROLL"),
            Outflow(2, dt.date(2026, 2, 1), 50000, "PAYROLL"),
            Outflow(3, dt.date(2026, 3, 1), 50000, "PAYROLL"),
        ]
        self.assertEqual(detect_subscriptions(rows), [])


class TestJournalBalance(unittest.TestCase):
    def test_refuses_unbalanced_entry_in_python(self):
        with self.assertRaises(UnbalancedEntry):
            assert_balanced([LineIn("cash", 100)])
        assert_balanced([LineIn("cash", 1000), LineIn("revenue:subscription", -1000)])


class TestCloseGate(unittest.TestCase):
    def test_halts_when_provider_has_an_unposted_payout(self):
        result = diff_refs({"po_1"}, {"po_1", "po_2"})
        self.assertFalse(result.ok)
        self.assertEqual(result.missing_in_ledger, ["po_2"])
        self.assertEqual(result.missing_in_provider, [])

    def test_clean_match_closes(self):
        self.assertTrue(diff_refs({"po_1", "po_2"}, {"po_1", "po_2"}).ok)


class TestStripeSignature(unittest.TestCase):
    def test_rejects_tampered_payload(self):
        secret = "whsec_test"
        payload = b'{"id":"evt_1"}'
        ts = str(int(time.time()))
        sig = hmac.new(secret.encode(), f"{ts}.".encode() + payload, hashlib.sha256).hexdigest()
        header = f"t={ts},v1={sig}"
        verify_stripe_signature(payload, header, secret)
        with self.assertRaises(WebhookSignatureError):
            verify_stripe_signature(b'{"id":"evt_forged"}', header, secret)


if __name__ == "__main__":
    unittest.main()
