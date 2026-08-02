"""Route statement text by country → US / JP parsers."""
from __future__ import annotations

import re

from descriptor_jp import parse_statement as parse_jp
from descriptor_us import parse_statement as parse_us


def detect_country(text: str) -> str:
    if re.search(r"[\u3040-\u30ff\u4e00-\u9faf]|令和|平成|円|振込|ｶ\)", text):
        return "JP"
    if re.search(r"\b(POS Debit|ACH|Zelle|Debit Card)\b", text, re.I):
        return "US"
    return "UNKNOWN"


def parse_by_country(text: str, stmt_year: int = 2026) -> dict:
    country = detect_country(text)
    if country == "JP":
        txns = parse_jp(text)
        currency = "JPY"
    elif country == "US":
        txns = parse_us(text, stmt_year)
        currency = "USD"
    else:
        us = parse_us(text, stmt_year)
        jp = parse_jp(text)
        if len(us) >= len(jp):
            txns, currency, country = us, "USD", "US"
        else:
            txns, currency, country = jp, "JPY", "JP"
    ok = sum(1 for t in txns if not t.get("needs_llm") and not t.get("needsLlm"))
    return {
        "country": country,
        "currency": currency,
        "transactions": txns,
        "deterministicCount": ok,
        "needsLlmCount": len(txns) - ok,
    }
