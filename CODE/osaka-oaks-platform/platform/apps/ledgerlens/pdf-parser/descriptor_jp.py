"""Japan bank-statement Stage-2: NFKC, era dates, JPY whole yen, 前株/後株."""
from __future__ import annotations

import re
import unicodedata
from dataclasses import asdict, dataclass, field
from typing import Optional


@dataclass
class JpTxn:
    posted: Optional[str] = None
    kind: str = "unknown"
    descriptor_raw: str = ""
    merchant_raw: Optional[str] = None
    merchant_clean: Optional[str] = None
    amount: Optional[int] = None
    currency: str = "JPY"
    country: str = "JP"
    confidence: float = 0.0
    needs_llm: bool = False
    notes: list = field(default_factory=list)


def normalize_jp(s: str) -> str:
    return unicodedata.normalize("NFKC", s).replace("\u3000", " ").strip()


def parse_jp_date(raw: str) -> Optional[str]:
    s = normalize_jp(raw)
    m = re.match(r"令和\s*(\d{1,2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日", s)
    if m:
        y = 2018 + int(m.group(1))
        return f"{y}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
    m = re.match(r"R\s*(\d{1,2})[./](\d{1,2})[./](\d{1,2})", s, re.I)
    if m:
        y = 2018 + int(m.group(1))
        return f"{y}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
    m = re.match(r"(\d{4})[./-](\d{1,2})[./-](\d{1,2})", s)
    if m:
        return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
    return None


def expand_kabushiki(name: str) -> tuple[str, Optional[str]]:
    s = normalize_jp(name)
    if s.startswith("カ)") or s.startswith("㈱") or s.startswith("株式会社"):
        rest = re.sub(r"^(?:カ\)|㈱|株式会社)\s*", "", s)
        return f"株式会社{rest}", "mae"
    if s.endswith("(カ") or s.endswith("㈱") or s.endswith("株式会社"):
        rest = re.sub(r"\s*(?:\(カ|㈱|株式会社)$", "", s)
        return f"{rest}株式会社", "ato"
    return s, None


LINE_RE = re.compile(
    r"^(?P<date>\S+)\s+(?P<desc>.+?)\s+(?P<amount>[\d,]+)\s*(?:円)?$"
)


def parse_statement(text: str) -> list[dict]:
    out: list[JpTxn] = []
    for raw in normalize_jp(text).splitlines():
        if not raw.strip() or (len(raw) < 40 and re.search(r"口座|明細|残高|摘要", raw)):
            continue
        m = LINE_RE.match(raw)
        if not m:
            continue
        posted = parse_jp_date(m.group("date"))
        desc = m.group("desc").strip()
        amount = int(m.group("amount").replace(",", ""))  # whole yen — never /100
        merchant = re.sub(
            r"^(?:振込|振替入金|入金|給与|引出|出金|支払|カード|デビット|手数料|利息|金利)\s+",
            "",
            desc,
        )
        clean, pos = expand_kabushiki(merchant)
        notes = []
        if pos == "mae":
            notes.append("kabushiki prefix (前株)")
        if pos == "ato":
            notes.append("kabushiki suffix (後株)")
        kind = "unknown"
        if re.search(r"振込|入金|給与", desc):
            kind = "transfer_in"
        elif re.search(r"引出|出金|支払", desc):
            kind = "transfer_out"
        elif "手数料" in desc:
            kind = "fee"
        out.append(
            JpTxn(
                posted=posted,
                kind=kind,
                descriptor_raw=raw,
                merchant_raw=desc,
                merchant_clean=clean,
                amount=amount,
                confidence=0.88 if posted else 0.45,
                needs_llm=posted is None,
                notes=notes,
            )
        )
    return [asdict(t) for t in out]
