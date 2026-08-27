"""
Normalization. Boring, and where most real bugs live.
"""
from __future__ import annotations

import datetime as dt
import hashlib
import re
from decimal import Decimal, InvalidOperation

# 1,234.56 | (1,234.56) | -1,234.56 | 1.234,56 | 1234.56- | $1,234.56 CR
AMOUNT_RE = re.compile(
    r"^\(?\s*[-+]?\s*[$€£]?\s*"
    r"(?P<num>\d{1,3}(?:[,.\s]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)"
    r"\s*\)?\s*(?P<trail>[-+]|CR|DR)?\s*$",
    re.IGNORECASE,
)

DATE_FORMATS = ("%m/%d/%Y", "%m/%d/%y", "%m-%d-%Y", "%d/%m/%Y",
                "%Y-%m-%d", "%b %d, %Y", "%b %d %Y", "%d %b %Y", "%m/%d")


def to_cents(raw: str | None) -> int | None:
    """Parse money into signed integer cents. Never returns a float.

    Handles the four negation conventions statements actually use:
      parentheses, leading minus, trailing minus, and DR/CR suffixes.
    """
    if raw is None:
        return None
    s = str(raw).strip()
    if not s or s in {"-", "--"}:
        return None

    negative = s.startswith("(") and s.endswith(")")
    m = AMOUNT_RE.match(s)
    if not m:
        return None

    num = m.group("num")
    trail = (m.group("trail") or "").upper()

    # European format: 1.234,56 -> comma is the decimal separator
    if "," in num and "." in num:
        num = num.replace(".", "").replace(",", ".") if num.rfind(",") > num.rfind(".") \
            else num.replace(",", "")
    elif "," in num:
        num = num.replace(",", ".") if re.search(r",\d{1,2}$", num) else num.replace(",", "")
    num = num.replace(" ", "")

    try:
        value = Decimal(num)
    except InvalidOperation:
        return None

    if negative or "-" in s.split(num)[0] or trail == "-" or trail == "DR":
        value = -value

    # Decimal -> cents with banker-safe rounding at 2dp
    return int((value * 100).quantize(Decimal("1")))


def to_date(raw: str | None, period_end: dt.date | None = None) -> dt.date | None:
    """Statements frequently print MM/DD with no year. Infer it from the
    statement period, handling the December->January rollover."""
    if not raw:
        return None
    s = re.sub(r"\s+", " ", str(raw).strip())

    for fmt in DATE_FORMATS:
        try:
            d = dt.datetime.strptime(s, fmt).date()
        except ValueError:
            continue
        if fmt == "%m/%d":
            if not period_end:
                return None
            year = period_end.year
            if d.month == 12 and period_end.month == 1:
                year -= 1          # Dec txn on a Jan statement
            d = d.replace(year=year)
        return d
    return None


NOISE = [
    (re.compile(r"\b\d{6,}\b"), " "),                        # long ref numbers
    (re.compile(r"\bX{2,}\d{2,4}\b", re.I), " "),            # masked card nums
    (re.compile(r"\b\d{2}/\d{2}(/\d{2,4})?\b"), " "),        # embedded dates
    (re.compile(r"\b(POS|ACH|DEBIT|CREDIT|PURCHASE|PMT|TRANSACTION)\b", re.I), " "),
    (re.compile(r"[#*]+"), " "),
    (re.compile(r"\s{2,}"), " "),
]


def normalize_description(raw: str) -> str:
    """Collapse 'SQ *BLUE BOTTLE 8829 OAKLAND CA 04/12' -> 'SQ BLUE BOTTLE OAKLAND CA'.
    Merchant grouping and recurrence detection both key off this."""
    s = (raw or "").upper()
    for pattern, repl in NOISE:
        s = pattern.sub(repl, s)
    return s.strip()


def dedupe_key(account_last4: str | None, post_date: dt.date,
               amount_cents: int, description_norm: str) -> str:
    """Stable across re-uploads and across overlapping statement periods.
    Deliberately excludes statement_id and page."""
    blob = f"{account_last4 or ''}|{post_date.isoformat()}|{amount_cents}|{description_norm}"
    return hashlib.sha256(blob.encode()).hexdigest()[:32]
