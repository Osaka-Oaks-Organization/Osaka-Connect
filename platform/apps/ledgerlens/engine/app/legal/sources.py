"""
Primary-source legal ingestion.

DESIGN DECISION: "live" is the wrong default for legal text.

A dispute letter must cite the law *as it stood on the date it was sent* — that
is what makes it defensible if the matter is ever reviewed. A letter generator
that fetches statute at render time has three problems: it can fail mid-render,
it silently changes the meaning of previously-sent letters, and it leaves you
unable to reconstruct what you told a consumer six months ago.

So: SYNC AND PIN, with a change watcher.

    nightly  ->  fetch  ->  store as an immutable, dated corpus version
    render   ->  read ONLY from the pinned version, record which version
    watcher  ->  Federal Register poll tells you when to re-pin

Three sources, all public domain (17 U.S.C. 105), all verified live Aug 2026:

  eCFR             regulations, true point-in-time      no key
  govinfo          US Code (statute)                    free api.data.gov key
  Federal Register change watcher                       no key

Note: there is no official endpoint that returns a U.S. Code section by
citation as JSON. OLRC publishes bulk USLM XML; govinfo mirrors it in a
package/granule structure. You list granules once and index them yourself.
"""
from __future__ import annotations

import datetime as dt
import hashlib
import logging
import os
import re
import time
from dataclasses import dataclass
from xml.etree import ElementTree as ET

import requests

log = logging.getLogger(__name__)

ECFR = "https://www.ecfr.gov"
GOVINFO = "https://api.govinfo.gov"
FEDREG = "https://www.federalregister.gov/api/v1"

UA = {"User-Agent": "statement-engine/1.0 (compliance corpus sync)"}
GOVINFO_KEY = os.getenv("GOVINFO_API_KEY", "DEMO_KEY")  # DEMO_KEY is heavily rate limited


@dataclass(frozen=True)
class Provision:
    """One citable unit of law, pinned to a date."""
    authority: str          # "15 USC" | "12 CFR" | "16 CFR"
    citation: str           # "1681i" | "1022.43"
    heading: str
    text: str
    effective_date: dt.date
    retrieved_at: dt.datetime
    source_url: str

    @property
    def sha256(self) -> str:
        return hashlib.sha256(self.text.encode()).hexdigest()

    @property
    def label(self) -> str:
        return f"{self.authority} § {self.citation}"


# ============================================================== eCFR
def ecfr_title_status(title: int) -> dict:
    """up_to_date_as_of / latest_amended_on for a CFR title.
    Poll this before syncing — if latest_amended_on hasn't moved, skip the fetch.

        curl -s https://www.ecfr.gov/api/versioner/v1/titles.json | jq '.titles[] | select(.number==12)'
    """
    r = requests.get(f"{ECFR}/api/versioner/v1/titles.json", headers=UA, timeout=30)
    r.raise_for_status()
    for t in r.json()["titles"]:
        if t["number"] == title:
            return t
    raise KeyError(f"CFR title {title} not found")


def fetch_ecfr_part(title: int, part: str, on_date: dt.date | None = None) -> list[Provision]:
    """Point-in-time fetch of a whole CFR part, split into sections.

        GET /api/versioner/v1/full/{YYYY-MM-DD}/title-{title}.xml?part={part}

    Request at PART level, never title level: a title-level request returns the
    entire title's XML regardless of the params you pass, and large titles time
    out. Reg V is 12 CFR 1022 — one part, a few hundred KB. Fine.
    """
    on_date = on_date or dt.date.today()
    url = f"{ECFR}/api/versioner/v1/full/{on_date:%Y-%m-%d}/title-{title}.xml"
    r = requests.get(url, params={"part": part}, headers=UA, timeout=120)
    r.raise_for_status()

    root = ET.fromstring(r.content)
    out: list[Provision] = []
    now = dt.datetime.now(dt.timezone.utc)

    # eCFR XML: <DIV8 TYPE="SECTION" N="1022.43"><HEAD>...</HEAD><P>...</P></DIV8>
    for div in root.iter("DIV8"):
        if div.get("TYPE") != "SECTION":
            continue
        num = (div.get("N") or "").strip()
        head = "".join((div.find("HEAD").itertext() if div.find("HEAD") is not None else []))
        body = "\n".join(
            " ".join(p.itertext()).strip() for p in div.iter("P")
        ).strip()
        if not num or not body:
            continue
        out.append(Provision(
            authority=f"{title} CFR", citation=num,
            heading=_clean(head), text=_clean_block(body),
            effective_date=on_date, retrieved_at=now,
            source_url=f"https://www.ecfr.gov/current/title-{title}/part-{part}/section-{num}",
        ))
    log.info("eCFR %s CFR %s -> %d sections", title, part, len(out))
    return out


# ============================================================== govinfo (US Code)
def govinfo_usc_granules(title: int, year: int) -> dict[str, str]:
    """Build a {section_number: granuleId} index for one USC title.

    Paginates the granules endpoint. Run this ONCE per annual release, cache the
    index — it's thousands of granules per title and you only need a few dozen.

        GET /packages/USCODE-{year}-title{title}/granules?pageSize=1000&offsetMark=*
    """
    pkg = f"USCODE-{year}-title{title}"
    index: dict[str, str] = {}
    offset = "*"

    while True:
        r = requests.get(
            f"{GOVINFO}/packages/{pkg}/granules",
            params={"pageSize": 1000, "offsetMark": offset, "api_key": GOVINFO_KEY},
            headers=UA, timeout=60,
        )
        r.raise_for_status()
        data = r.json()
        for g in data.get("granules", []):
            # granuleId e.g. USCODE-2024-title15-chap41-subchapIII-sec1681i
            m = re.search(r"-sec([0-9a-zA-Z\-]+)$", g["granuleId"])
            if m:
                index[m.group(1)] = g["granuleId"]
        offset = data.get("nextOffsetMark")
        if not offset or not data.get("granules"):
            break
        time.sleep(0.2)  # api.data.gov: 1000 req/hr on a real key

    log.info("govinfo %s -> %d sections indexed", pkg, len(index))
    return index


def fetch_usc_section(title: int, section: str, year: int,
                      index: dict[str, str]) -> Provision:
    """Pull one statute section as HTML and strip to text.

        GET /packages/{pkg}/granules/{granuleId}/htm?api_key=...
    """
    gid = index.get(section)
    if not gid:
        raise KeyError(f"{title} USC {section} not in the {year} release point")

    r = requests.get(
        f"{GOVINFO}/packages/USCODE-{year}-title{title}/granules/{gid}/htm",
        params={"api_key": GOVINFO_KEY}, headers=UA, timeout=60,
    )
    r.raise_for_status()
    raw = re.sub(r"<[^>]+>", " ", r.text)
    text = _clean_block(raw)
    heading = text.split("\n")[0][:300]

    return Provision(
        authority=f"{title} USC", citation=section, heading=heading, text=text,
        effective_date=dt.date(year, 1, 1), retrieved_at=dt.datetime.now(dt.timezone.utc),
        source_url=f"https://www.govinfo.gov/app/details/USCODE-{year}-title{title}/{gid}",
    )


# ============================================================== change watcher
def watch_rulemaking(cfr_title: int, cfr_part: str, since: dt.date) -> list[dict]:
    """Poll the Federal Register for final rules touching a CFR part.

    This is what tells you a pinned corpus has gone stale. Run it daily; when it
    returns anything, re-sync that part and bump the corpus version. Keyless.

        curl "https://www.federalregister.gov/api/v1/documents.json\\
          ?conditions[cfr][title]=12&conditions[cfr][part]=1022\\
          &conditions[type][]=RULE&order=newest&per_page=20"
    """
    r = requests.get(
        f"{FEDREG}/documents.json",
        params={
            "conditions[cfr][title]": cfr_title,
            "conditions[cfr][part]": cfr_part,
            "conditions[type][]": "RULE",
            "conditions[publication_date][gte]": since.isoformat(),
            "fields[]": ["document_number", "title", "publication_date",
                         "effective_on", "html_url", "abstract"],
            "order": "newest", "per_page": 50,
        },
        headers=UA, timeout=30,
    )
    r.raise_for_status()
    results = r.json().get("results", [])
    if results:
        log.warning("%d new rule(s) affecting %d CFR %s — corpus needs re-pin",
                    len(results), cfr_title, cfr_part)
    return results


# ============================================================== helpers
def _clean(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "")).strip()


def _clean_block(s: str) -> str:
    s = re.sub(r"[ \t]+", " ", s or "")
    s = re.sub(r"\n{3,}", "\n\n", s)
    return "\n".join(line.strip() for line in s.splitlines() if line.strip())
