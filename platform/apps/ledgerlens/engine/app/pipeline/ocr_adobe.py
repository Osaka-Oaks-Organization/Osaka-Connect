"""
Adobe PDF Extract adapter — rung 4.

Why Adobe sits above the local rungs: Extract returns a structural PATH for
every element, e.g.

    //Document/Table[1]/TR[7]/TD[3]/P

That is a real row/column address, not a guess reconstructed from pixel
coordinates. For a bank statement — ruleless columns, wrapped descriptions,
continuation across pages — that address is exactly the thing every other
engine has to infer.

FREE TIER (verified Aug 2026): 500 Document Transactions/month. Extract bills
at 1 transaction per 5 pages, so the practical grant is ~2,500 pages/month —
roughly 300-500 statements. Transactions reset 00:00 UTC on the 1st.

Cost control: send ONLY the pages that failed reconciliation, as a fresh
single-page PDF. A 1-page request still costs 1 transaction, so batch suspect
pages from the same document into one 5-page chunk where you can — that's the
difference between 1 transaction and 5.

Credentials: free at https://developer.adobe.com/console (no card).
    ADOBE_CLIENT_ID=...
    ADOBE_CLIENT_SECRET=...
"""
from __future__ import annotations

import io
import logging
import os
import re
import zipfile
from collections import defaultdict

from pypdf import PdfReader, PdfWriter

log = logging.getLogger(__name__)

PAGES_PER_TRANSACTION = 5


def transactions_for(page_count: int) -> int:
    """Adobe's billing unit for Extract. Compute before you call, not after."""
    return max(1, -(-page_count // PAGES_PER_TRANSACTION))  # ceil div


def _subset(raw: bytes, pages: list[int]) -> bytes:
    """Build a small PDF of just the suspect pages. Uses pypdf (BSD) — never
    PyMuPDF, which is AGPL and would infect a hosted service."""
    reader = PdfReader(io.BytesIO(raw))
    writer = PdfWriter()
    for n in pages:
        writer.add_page(reader.pages[n - 1])
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def extract_adobe(raw: bytes, pages: list[int],
                  ocr_locale: str = "en-US") -> dict:
    """Run Extract over the given pages. Returns {page_number: [rows]}.

    Uses the official SDK. The underlying REST flow, if you'd rather not take
    the dependency, is: POST /token -> POST /assets (presigned PUT) -> upload
    -> POST /operation/extractpdf -> poll Location -> GET the result ZIP.
    """
    from adobe.pdfservices.operation.auth.service_principal_credentials import (
        ServicePrincipalCredentials)
    from adobe.pdfservices.operation.pdf_services import PDFServices
    from adobe.pdfservices.operation.pdf_services_media_type import PDFServicesMediaType
    from adobe.pdfservices.operation.pdfjobs.jobs.extract_pdf_job import ExtractPDFJob
    from adobe.pdfservices.operation.pdfjobs.params.extract_pdf.extract_element_type import (
        ExtractElementType)
    from adobe.pdfservices.operation.pdfjobs.params.extract_pdf.extract_pdf_params import (
        ExtractPDFParams)
    from adobe.pdfservices.operation.pdfjobs.result.extract_pdf_result import ExtractPDFResult

    subset = _subset(raw, pages)
    cost = transactions_for(len(pages))
    log.info("adobe extract: %d page(s) = %d transaction(s)", len(pages), cost)

    services = PDFServices(credentials=ServicePrincipalCredentials(
        client_id=os.environ["ADOBE_CLIENT_ID"],
        client_secret=os.environ["ADOBE_CLIENT_SECRET"],
    ))
    asset = services.upload(input_stream=subset,
                            mime_type=PDFServicesMediaType.PDF)

    job = ExtractPDFJob(input_asset=asset, extract_pdf_params=ExtractPDFParams(
        elements_to_extract=[ExtractElementType.TEXT, ExtractElementType.TABLES],
    ))
    location = services.submit(job)
    result = services.get_job_result(location, ExtractPDFResult)
    stream = services.get_content(result.get_result().get_resource())

    with zipfile.ZipFile(io.BytesIO(stream.get_input_stream())) as z:
        import json
        data = json.loads(z.read("structuredData.json"))

    return parse_structured(data, pages)


# ---------------------------------------------------------------------------
PATH_RE = re.compile(r"/Table(?:\[(\d+)\])?/TR(?:\[(\d+)\])?/TD(?:\[(\d+)\])?")


def parse_structured(data: dict, original_pages: list[int]) -> dict:
    """Turn structuredData.json into {original_page: [[cell, ...], ...]}.

    The Path attribute carries the table address. Missing [n] means index 1 —
    Adobe omits the bracket for the first sibling, which is the single easiest
    thing to get wrong here and produces a silently misaligned table.
    """
    # cells[(page, table)][(row, col)] = text
    cells: dict[tuple[int, int], dict[tuple[int, int], str]] = defaultdict(dict)
    bounds: dict[tuple[int, int, int], list[float]] = {}

    for el in data.get("elements", []):
        path = el.get("Path", "")
        m = PATH_RE.search(path)
        if not m:
            continue
        page = el.get("Page", 0)
        t, r, c = (int(g) if g else 1 for g in m.groups())
        text = (el.get("Text") or "").strip()
        if not text:
            continue
        key = (page, t)
        prev = cells[key].get((r, c), "")
        cells[key][(r, c)] = f"{prev} {text}".strip() if prev else text
        if el.get("Bounds"):
            bounds[(page, r, c)] = el["Bounds"]

    out: dict[int, list[list[str]]] = defaultdict(list)
    for (page, _t), grid in sorted(cells.items()):
        if not grid:
            continue
        rows = max(r for r, _ in grid)
        cols = max(c for _, c in grid)
        table = [[grid.get((r, c), "") for c in range(1, cols + 1)]
                 for r in range(1, rows + 1)]
        # Adobe pages are 0-indexed within the subset we uploaded; map back to
        # the page numbers in the original document.
        original = original_pages[page] if page < len(original_pages) else page + 1
        out[original].extend(table)

    log.info("adobe extract -> %d page(s), %d row(s)",
             len(out), sum(len(v) for v in out.values()))
    return dict(out)


def statement_header_fields(data: dict) -> dict:
    """Pull the credit-card header values utilization depends on.

    Extract preserves reading order, so these usually appear as label/value
    pairs in adjacent elements — far more reliable than regexing a flattened
    text dump where the label and its number end up 400 characters apart.
    """
    wanted = {
        "credit_limit": re.compile(r"credit\s*(line|limit)", re.I),
        "min_payment": re.compile(r"minimum\s*payment", re.I),
        "past_due": re.compile(r"past\s*due", re.I),
        "apr": re.compile(r"\bAPR\b|annual\s*percentage", re.I),
        "closing_balance": re.compile(r"new\s*balance|statement\s*balance", re.I),
        "due_date": re.compile(r"payment\s*due\s*date", re.I),
    }
    els = [e for e in data.get("elements", []) if (e.get("Text") or "").strip()]
    found: dict[str, str] = {}

    for i, el in enumerate(els):
        text = el["Text"].strip()
        for field, pattern in wanted.items():
            if field in found or not pattern.search(text):
                continue
            # value may be in the same element after the label, or the next one
            tail = pattern.split(text)[-1].strip(" :$")
            found[field] = tail if any(ch.isdigit() for ch in tail) else (
                els[i + 1]["Text"].strip() if i + 1 < len(els) else "")
    return found
