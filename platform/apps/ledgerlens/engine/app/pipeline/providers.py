"""
Extraction provider registry.

Phase 1 hardcoded three tiers. That was wrong: the ladder is policy, not logic.
Which rungs exist depends on your license posture, your budget, and whether a
given document is allowed to leave the building. So the ladder is DATA, and the
orchestrator just walks it.

The important change since phase 1: PP-StructureV3 and Docling give you TABLE
STRUCTURE LOCALLY under permissive licenses. The whole reason to escalate to a
cloud OCR was that Tesseract returns words, not columns. That reason is largely
gone. The ladder now runs free-and-local for three rungs, then Adobe's free
tier, and only then reaches anything you pay for.

    rung  provider          local  tables  license/cost
    ----  ----------------  -----  ------  ------------------------------
    0     pdfplumber        yes    good    MIT              free
    1     ocrmypdf+tess     yes    none    MPL-2.0/Apache   free
    2     paddle_ppstruct   yes    strong  Apache-2.0       free
    3     docling           yes    strong  MIT              free
    4     adobe_extract     no     best    ~2500 pg/mo free
    5     textract          no     best    $ per page

LICENSE WARNING — two popular libraries are traps for a commercial product:
  PyMuPDF / fitz : AGPL-3.0. Section 13 triggers on NETWORK use, so a hosted
                   SaaS must open-source or buy Artifex's commercial license.
                   Not imported anywhere in this codebase. Keep it that way.
  Surya / Marker : GPL-3.0 code plus a model license that is free only for
                   research and companies under $2M revenue. Best accuracy in
                   the OSS field, and unusable here without a paid license.
"""
from __future__ import annotations

import enum
import logging
from dataclasses import dataclass
from typing import Callable, Protocol

log = logging.getLogger(__name__)


class Locality(str, enum.Enum):
    local = "local"     # never leaves the host
    cloud = "cloud"     # document is transmitted to a third party


@dataclass(frozen=True)
class Capability:
    name: str
    rung: int
    locality: Locality
    tables: bool              # returns real cell topology, not just words
    bboxes: bool
    confidence: bool          # per-word/cell confidence scores
    license: str
    cost_note: str
    free_page_budget: int | None   # per calendar month; None = unlimited
    install: str


REGISTRY: dict[str, Capability] = {c.name: c for c in [
    Capability("pdfplumber", 0, Locality.local, True, True, False,
               "MIT", "free", None,
               "pip install pdfplumber"),
    Capability("ocrmypdf_tesseract", 1, Locality.local, False, True, True,
               "MPL-2.0 (ocrmypdf) + Apache-2.0 (tesseract)", "free", None,
               "apt install ocrmypdf tesseract-ocr && pip install ocrmypdf"),
    Capability("paddle_ppstructure", 2, Locality.local, True, True, True,
               "Apache-2.0", "free (CPU ok, GPU ~6x faster)", None,
               "pip install paddlepaddle paddleocr"),
    Capability("docling", 3, Locality.local, True, True, False,
               "MIT", "free (TableFormer handles merged cells)", None,
               "pip install docling"),
    Capability("adobe_extract", 4, Locality.cloud, True, True, False,
               "commercial API", "500 txn/mo free; Extract = 1 txn per 5 pages", 2500,
               "pip install pdfservices-sdk"),
    Capability("textract", 5, Locality.cloud, True, True, True,
               "commercial API", "$ per page, no perpetual free tier", 0,
               "pip install boto3"),
]}


# Deliberately absent, with the reason recorded so nobody "helpfully" adds them.
EXCLUDED = {
    "pymupdf": "AGPL-3.0. Network copyleft applies to hosted SaaS. Use pdfplumber + pypdf.",
    "surya": "GPL-3.0 + Rail-M model license; commercial use above $2M revenue requires a paid licence.",
    "marker": "Built on Surya; inherits the same licence constraint.",
    "azure_f0": ("Free tier silently returns only the first 2 pages of a multi-page "
                 "document with no error. On a 6-page statement the reconciler reports "
                 "missing rows and you never trace it back. Unsafe for this workload."),
    "grafana": "AGPL-3.0. Fine as a separate internal ops tool. Do not embed in-product.",
    "metabase": "AGPL-3.0 OSS edition. Same as Grafana — ops only, never in-product.",
    "sentry": "FSL/BSL — not OSI-approved. Use OpenTelemetry (Apache-2.0) plus Postgres logs.",
    "elasticsearch": "SSPL. Same category as the Redis exclusion. OpenSearch (Apache-2.0) if needed.",
    "highcharts": "Proprietary. Free for non-commercial only. Use a hand-rolled SVG or Recharts (MIT).",
}


@dataclass
class Ladder:
    """Which rungs are enabled, in order. Config, not code."""
    rungs: list[str]
    allow_cloud: bool = True

    def enabled(self) -> list[Capability]:
        out = []
        for name in self.rungs:
            cap = REGISTRY.get(name)
            if cap is None:
                raise KeyError(f"unknown provider '{name}'"
                               + (f" — excluded: {EXCLUDED[name]}" if name in EXCLUDED else ""))
            if cap.locality is Locality.cloud and not self.allow_cloud:
                continue
            out.append(cap)
        return sorted(out, key=lambda c: c.rung)


# Three postures. Pick one in .env; they are the real deployment choices.
LADDERS = {
    # Nothing leaves the host. Costs nothing, ever. Slightly lower ceiling on
    # bad scans, and you accept a larger human-review queue.
    "airgapped": Ladder(
        ["pdfplumber", "ocrmypdf_tesseract", "paddle_ppstructure", "docling"],
        allow_cloud=False),

    # RECOMMENDED for your hybrid answer. Free and local for three rungs, then
    # Adobe's free tier, which at ~2500 pages/mo covers 300-500 statements. Most
    # months you never reach rung 5 and the bill is zero.
    "hybrid_free": Ladder(
        ["pdfplumber", "ocrmypdf_tesseract", "paddle_ppstructure",
         "docling", "adobe_extract"]),

    # Add a paid backstop once volume outgrows Adobe's monthly grant.
    "hybrid_paid": Ladder(
        ["pdfplumber", "ocrmypdf_tesseract", "paddle_ppstructure",
         "docling", "adobe_extract", "textract"]),
}


class Extractor(Protocol):
    def __call__(self, raw: bytes, pages: list[int]) -> dict: ...


@dataclass
class Budget:
    """Free-tier accounting. Track this or you WILL discover the cap by having
    a job fail at 2am on the 28th."""
    used: dict[str, int]

    def remaining(self, cap: Capability) -> int | None:
        if cap.free_page_budget is None:
            return None
        return max(0, cap.free_page_budget - self.used.get(cap.name, 0))

    def can_afford(self, cap: Capability, pages: int) -> bool:
        rem = self.remaining(cap)
        return rem is None or rem >= pages


def walk(raw: bytes, suspect_pages: list[int], ladder: Ladder, budget: Budget,
         handlers: dict[str, Extractor], reconcile_fn: Callable[[dict], bool],
         doc_allows_cloud: bool = True, db=None) -> tuple[dict, str]:
    """Climb the ladder until reconciliation passes.

    Escalation is driven by the reconciler, never by a guess about how the page
    looks — same rule as phase 1. Each rung is only tried on the pages the
    previous rung failed on, so cost scales with damage, not volume.
    Cloud rungs with a page budget use an atomic SQL reservation when `db` is
    set, so concurrent Celery workers cannot race past the Adobe free tier.
    """
    last: dict = {}
    for cap in ladder.enabled():
        if cap.locality is Locality.cloud and not doc_allows_cloud:
            log.info("skip %s: per-document consent withheld", cap.name)
            continue
        fn = handlers.get(cap.name)
        if fn is None:
            continue
        n = len(suspect_pages)
        if cap.free_page_budget is not None and db is not None:
            from app.ledger.quota import reserve_quota

            try:
                reserved = reserve_quota(db, cap.name, n)
            except Exception as exc:
                log.warning("quota reservation failed (%s); falling back to in-memory budget", exc)
                reserved = budget.can_afford(cap, n)
            if not reserved:
                log.warning("skip %s: quota reservation refused", cap.name)
                continue
        elif not budget.can_afford(cap, n):
            log.warning("skip %s: free budget exhausted (%s pages left)",
                        cap.name, budget.remaining(cap))
            continue

        log.info("rung %d: %s on pages %s", cap.rung, cap.name, suspect_pages)
        try:
            last = fn(raw, suspect_pages)
        except Exception as e:                      # a rung failing is normal
            log.warning("%s failed: %s", cap.name, e)
            continue

        budget.used[cap.name] = budget.used.get(cap.name, 0) + n
        if reconcile_fn(last):
            return last, cap.name

    return last, "unreconciled"
