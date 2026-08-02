"""US credit-union descriptor Stage-2 grammar (deterministic)."""
from __future__ import annotations

import re
from dataclasses import asdict, dataclass, field
from datetime import date
from typing import Optional

US_STATES = {
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL",
    "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT",
    "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI",
    "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY", "DC", "PR",
}

AGGREGATORS = {
    "SQ": "Square", "TST": "Toast", "PP": "PayPal", "PAYPAL": "PayPal",
    "LTF": "Life Time", "KLARNA": "Klarna", "SP": "Shopify", "WPY": "WePay",
    "IC": "Instacart",
}

GAZETTEER = {
    "TX": {"austin", "georgetown", "jarrell", "round rock", "dallas",
           "houston", "san antonio", "cedar park", "pflugerville"},
    "CA": {"los angeles", "san francisco", "cupertino", "san jose"},
}


@dataclass
class Txn:
    posted: Optional[date] = None
    transacted: Optional[date] = None
    kind: str = "unknown"
    card_last4: Optional[str] = None
    descriptor_raw: str = ""
    merchant_raw: Optional[str] = None
    merchant_clean: Optional[str] = None
    aggregator: Optional[str] = None
    store_number: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    website: Optional[str] = None
    phone: Optional[str] = None
    counterparty: Optional[str] = None
    reference: Optional[str] = None
    confidence: float = 0.0
    needs_llm: bool = False
    notes: list = field(default_factory=list)
    country: str = "US"
    currency: str = "USD"


MD = r"(?P<posted>\d{2}-\d{2})"
MDY = r"(?P<txn>\d{2}-\d{2}-\d{2})"
CARD = r"Debit Card (?P<card>\d{4})"

PATTERNS = [
    ("pos", re.compile(
        rf"^{MD}\s+POS Debit\s*-\s*{CARD}(?:\s+Transaction)?\s+{MDY}\s+(?P<desc>.+)$",
        re.I)),
    ("atm", re.compile(rf"^{MD}\s+ATM Withdrawal\s+{MDY}\s+(?P<desc>.+)$", re.I)),
    ("ach_credit", re.compile(
        rf"^{MD}\s+Deposit\s*-\s*ACH\s+Paid From\s+(?P<company>.+?)\s+(?P<ref>[0-9A-Za-z]{{6}})$",
        re.I)),
]

PHONE = re.compile(r"^\d{3}-\d{3}-\d{4}$")
WEBSITE = re.compile(
    r"^(?:Www\.[A-Za-z0-9-]+|[A-Za-z0-9-]+\.(?:Com|Net|Org|Io|Co|Life))$", re.I
)
STORE_NUM = re.compile(r"\s+(#\d+|[A-Z]-?\d{3,}|\d{4})(?=\s|$)")
AGG_SPLIT = re.compile(r"^([A-Za-z][A-Za-z0-9.-]*)\s*\*\s*(.*)$")


def split_city(tokens, state=None):
    pool = GAZETTEER.get(state) if state else {c for cs in GAZETTEER.values() for c in cs}
    if not pool:
        return tokens, None
    for n in (3, 2, 1):
        if len(tokens) < n:
            continue
        cand = " ".join(tokens[-n:]).lower()
        if cand in pool:
            return tokens[:-n], " ".join(tokens[-n:])
    return tokens, None


def parse_descriptor(desc: str, t: Txn) -> Txn:
    t.descriptor_raw = desc
    tokens = desc.split()
    if tokens and tokens[-1] in US_STATES:
        t.state = tokens.pop()
    if tokens and PHONE.match(tokens[-1]):
        t.phone = tokens.pop()
        t.notes.append("phone in city slot: card-not-present")
    elif tokens and WEBSITE.match(tokens[-1]):
        t.website = tokens.pop()
        t.notes.append("domain in city slot: card-not-present")
    else:
        tokens, city = split_city(tokens, t.state)
        if city:
            t.city = city
        elif t.state:
            t.needs_llm = True
            t.confidence = 0.55
    body = " ".join(tokens).strip()
    t.merchant_raw = body
    a = AGG_SPLIT.match(body)
    if a:
        key = a.group(1).upper().rstrip(".")
        if key in AGGREGATORS:
            t.aggregator = AGGREGATORS[key]
            body = a.group(2).strip() or a.group(1)
    s = STORE_NUM.search(" " + body)
    if s:
        t.store_number = s.group(1).strip()
        body = (" " + body).replace(s.group(0), " ").strip()
    t.merchant_clean = re.sub(r"\s{2,}", " ", body).strip(" -")
    if not t.needs_llm:
        t.confidence = max(t.confidence, 0.9)
    return t


def parse_statement(text: str, stmt_year: int = 2026) -> list[dict]:
    out = []
    for raw in text.splitlines():
        line = raw.rstrip()
        if not line.strip():
            continue
        for kind, pat in PATTERNS:
            m = pat.match(line)
            if not m:
                continue
            t = Txn(kind=kind, confidence=0.95)
            g = m.groupdict()
            if g.get("posted"):
                mm, dd = g["posted"].split("-")
                t.posted = date(stmt_year, int(mm), int(dd))
            if g.get("txn"):
                mm, dd, yy = g["txn"].split("-")
                t.transacted = date(2000 + int(yy), int(mm), int(dd))
            if g.get("card"):
                t.card_last4 = g["card"]
            if kind in ("pos", "atm"):
                parse_descriptor(g["desc"], t)
            elif kind == "ach_credit":
                t.merchant_clean = g["company"].split()[0]
                t.reference = g["ref"]
            out.append(t)
            break
    return [
        {
            k: (v.isoformat() if isinstance(v, date) else v)
            for k, v in asdict(t).items()
            if v not in (None, "", [], 0.0)
        }
        for t in out
    ]
