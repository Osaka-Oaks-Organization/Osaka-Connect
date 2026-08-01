#!/usr/bin/env python3
"""
LedgerLens PDF Parser - MIT-licensed stack
Extracts financial data from credit union and bank statements using pdfplumber column bands.
"""

import re
from decimal import Decimal, InvalidOperation
from typing import Literal
import pdfplumber

# Statement fingerprints for classification
FINGERPRINTS = {
    "share_statement": {
        "all": ["ACCOUNT TYPE", "Previous"],
        "any": ["YTD Dividends", "Deposits/", "Withdrawals/"],
    },
    "credit_card": {
        "all": ["Trans Date", "Post Date"],
        "any": ["Reference No", "NEW BALANCE", "AMOUNT ENCLOSED", "Submitted By"],
    },
    "loan_statement": {
        "all": ["Loan Number"],
        "any": ["Total Due", "Amount Enclosed"],
    },
}

MONEY_PATTERN = re.compile(r"^\(?-?\$?\s*([\d,]+\.\d{2})\)?-?$")


def classify_page(page_text: str) -> str | None:
    """Fingerprint-based page classification"""
    norm = " ".join(page_text.split())
    for kind, fp in FINGERPRINTS.items():
        if all(t in norm for t in fp["all"]) and any(t in norm for t in fp["any"]):
            return kind
    return None


def parse_money(raw: str) -> Decimal | None:
    """Parse money handling $1,234.56 / (1,234.56) / 1,234.56- with correct sign"""
    s = raw.strip()
    if not s:
        return None
    negative = s.startswith("(") or s.endswith("-")
    m = MONEY_PATTERN.match(s)
    if not m:
        return None
    val = Decimal(m.group(1).replace(",", ""))
    return -val if negative else val


def triage(path: str) -> list[dict]:
    """Decide digital vs scanned per page"""
    out = []
    with pdfplumber.open(path) as pdf:
        for i, page in enumerate(pdf.pages):
            text = page.extract_text() or ""
            out.append({
                "page": i,
                "chars": len(text.strip()),
                "words": len(page.extract_words()),
                "mode": "digital" if len(text.strip()) > 200 else "scanned",
            })
    return out


def column_bands(page, header_tokens: list[str], tol: int = 3) -> list[dict]:
    """Locate header words and derive x-boundaries from their positions"""
    words = page.extract_words(use_text_flow=False, keep_blank_chars=False)
    anchors = []
    
    for token in header_tokens:
        parts = token.split()
        for w in words:
            if w["text"].strip() == parts[0]:
                anchors.append({
                    "name": token,
                    "x0": w["x0"],
                    "x1": w["x1"],
                    "top": w["top"]
                })
                break
    
    anchors.sort(key=lambda a: a["x0"])
    bands = []
    
    for i, a in enumerate(anchors):
        left = a["x0"] - tol
        right = anchors[i + 1]["x0"] - tol if i + 1 < len(anchors) else page.width
        bands.append({
            "name": a["name"],
            "left": left,
            "right": right,
            "header_top": a["top"]
        })
    
    return bands


def rows_below_header(page, bands: list[dict], row_tol: float = 2.5) -> list[dict]:
    """Extract table rows using column bands"""
    header_bottom = max(b["header_top"] for b in bands) + 10
    words = [w for w in page.extract_words() if w["top"] > header_bottom]
    
    # Cluster words into visual rows by y-position
    rows, current, last_top = [], [], None
    for w in sorted(words, key=lambda w: (round(w["top"], 1), w["x0"])):
        if last_top is None or abs(w["top"] - last_top) <= row_tol:
            current.append(w)
        else:
            if current:
                rows.append(current)
            current = [w]
        last_top = w["top"]
    
    if current:
        rows.append(current)
    
    out = []
    for row in rows:
        cells = {b["name"]: [] for b in bands}
        for w in row:
            mid = (w["x0"] + w["x1"]) / 2
            for b in bands:
                if b["left"] <= mid < b["right"]:
                    cells[b["name"]].append(w["text"])
                    break
        out.append({k: " ".join(v).strip() for k, v in cells.items()})
    
    return out


def extract_amounts_simple(path: str) -> list[dict]:
    """Simple amount extraction for digital PDFs"""
    amounts = []
    
    with pdfplumber.open(path) as pdf:
        for page_no, page in enumerate(pdf.pages):
            text = page.extract_text() or ""
            
            # Find all money patterns
            for match in re.finditer(r'\$?[\d,]+\.\d{2}', text):
                amount_str = match.group()
                amount = parse_money(amount_str)
                
                if amount and abs(amount) > 0.01:
                    # Get context (50 chars before and after)
                    start = max(0, match.start() - 50)
                    end = min(len(text), match.end() + 50)
                    context = text[start:end].replace('\n', ' ').strip()
                    
                    amounts.append({
                        "amount": float(amount),
                        "context": context,
                        "page": page_no,
                        "confidence": 0.9,
                    })
    
    return amounts


def reconcile_statement(summary: dict, transactions: list[dict]) -> dict:
    """Verify statement arithmetic - the critical check"""
    computed = (
        summary["previous_balance"]
        + summary["credits"]
        - summary["debits"]
    )
    delta = computed - summary["ending_balance"]
    
    txn_credits = sum(t["amount"] for t in transactions if t["amount"] > 0)
    txn_debits = -sum(t["amount"] for t in transactions if t["amount"] < 0)
    
    return {
        "summary_ties": abs(delta) < 0.01,
        "summary_delta": float(delta),
        "detail_ties": (
            abs(txn_credits - summary["credits"]) < 0.01
            and abs(txn_debits - summary["debits"]) < 0.01
        ),
        "confidence": "high" if abs(delta) < 0.01 else "review",
    }
