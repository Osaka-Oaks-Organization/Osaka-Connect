"""Statement page classification fingerprints (pdfplumber pipeline Stage 1).

MIT-licensed stack only — no PyMuPDF / AGPL.
"""

from __future__ import annotations

FINGERPRINTS: dict[str, dict[str, list[str]]] = {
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


def classify_page(page_text: str) -> str | None:
    """Return document kind or None. Collapse broken whitespace first."""
    norm = " ".join(page_text.split())
    for kind, fp in FINGERPRINTS.items():
        if all(t in norm for t in fp["all"]) and any(t in norm for t in fp["any"]):
            return kind
    return None


def triage_text(page_text: str) -> dict[str, object]:
    text = page_text or ""
    stripped = text.strip()
    return {
        "chars": len(stripped),
        "mode": "digital" if len(stripped) > 200 else "scanned",
        "kind": classify_page(text),
    }
