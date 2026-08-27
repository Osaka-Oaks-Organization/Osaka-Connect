"""
Layered categorization, cheapest layer first.

    L0  manual override      free    always wins, never overwritten
    L1  merchant cache       free    ~60% hit rate after a few hundred statements
    L2  regex rule table     free    ~30%
    L3  LLM classifier       paid    the remainder — result WRITTEN BACK to L1

The write-back is what keeps cost flat: you pay once per distinct merchant,
not once per transaction. A year of statements for one household is thousands
of transactions but only a few hundred distinct merchants.

The LLM never sees or produces a number. It maps a description string to a
category code. All arithmetic happens in SQL/pandas.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

import yaml

from app.models import CategoryKind

RULES_VERSION = "2026.08.1"


@dataclass
class Verdict:
    code: str
    kind: CategoryKind
    layer: str
    confidence: float


class Categorizer:
    def __init__(self, rules_path: Path, merchant_cache: dict[str, tuple[str, str]] | None = None):
        raw = yaml.safe_load(rules_path.read_text())
        self.rules = sorted(raw["rules"], key=lambda r: -r.get("priority", 0))
        for r in self.rules:
            r["_re"] = re.compile(r["pattern"], re.IGNORECASE)
        self.cache = merchant_cache or {}

    def classify(self, description_norm: str, amount_cents: int,
                 account_type: str = "unknown") -> Verdict:
        # L1 -----------------------------------------------------------
        if description_norm in self.cache:
            code, kind = self.cache[description_norm]
            return Verdict(code, CategoryKind(kind), "cache", 0.97)

        # L2 -----------------------------------------------------------
        for r in self.rules:
            if not r["_re"].search(description_norm):
                continue
            # Direction guard stops "PAYROLL REVERSAL" landing in income.
            sign = r.get("sign")
            if sign == "credit" and amount_cents <= 0:
                continue
            if sign == "debit" and amount_cents >= 0:
                continue
            if r.get("account_type") and r["account_type"] != account_type:
                continue
            return Verdict(r["code"], CategoryKind(r["kind"]), "rule", r.get("confidence", 0.9))

        # L3 -----------------------------------------------------------
        return Verdict("uncategorized", CategoryKind.unknown, "none", 0.0)

    def learn(self, description_norm: str, code: str, kind: CategoryKind) -> None:
        """Called after an LLM verdict or a human correction."""
        self.cache[description_norm] = (code, kind.value)


LLM_SYSTEM = """You classify bank transaction descriptions. Return ONLY a JSON \
array, no prose, no markdown fences. One object per input, same order:
{"i": <index>, "code": "<category_code>", "kind": "income|debt_payment|expense|transfer|fee|unknown"}

Valid codes: payroll, self_employment, benefits, rental_income, investment_income,
transfer_in, mortgage_payment, auto_loan, student_loan, credit_card_payment,
personal_loan, collections, housing, utilities, groceries, transport, insurance,
medical, discretionary, internal_transfer, bank_fee, interest_charge, uncategorized

Rules:
- A payment from a checking account TO a credit card is credit_card_payment (debt_payment).
- Movement between two accounts owned by the same person is internal_transfer (transfer).
- Never invent a code outside the list. Use uncategorized when unsure."""


def build_llm_batch(descriptions: list[str]) -> list[dict]:
    """Batch 50-100 distinct descriptions per call. Because of write-back this
    runs against unique merchants, not raw transaction volume."""
    return [{"role": "user", "content": "\n".join(
        f"{i}: {d}" for i, d in enumerate(descriptions))}]
