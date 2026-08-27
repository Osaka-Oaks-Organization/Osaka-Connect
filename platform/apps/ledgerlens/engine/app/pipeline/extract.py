"""
THE CASCADE — the core of a hybrid deployment.

    Tier 1  pdfplumber text layer   local, free, exact       <- default
    Tier 2  tesseract OCR           local, free, lossy       <- per-page, when no text layer
    Tier 3  cloud OCR (Textract)    paid, off-box, best      <- ESCALATION ONLY

The important design decision: tier 3 is NOT triggered by "this page looks
scanned". It is triggered by *reconciliation failure* (see reconcile.py).
Local OCR handles most scans fine; you only pay for the cloud on the pages
where the arithmetic provably didn't close. In practice this sends 5-15% of
scanned pages to the cloud instead of 100%.
"""
from __future__ import annotations

import io
import logging
from dataclasses import dataclass, field

import pdfplumber

from app.config import settings
from app.models import Tier

log = logging.getLogger(__name__)


@dataclass
class Word:
    text: str
    x0: float
    top: float
    x1: float
    bottom: float

    @property
    def bbox(self) -> dict:
        return {"x0": self.x0, "top": self.top, "x1": self.x1, "bottom": self.bottom}


@dataclass
class Page:
    number: int
    text: str
    words: list[Word] = field(default_factory=list)
    tables: list[list[list[str | None]]] = field(default_factory=list)
    tier: Tier = Tier.native
    width: float = 0
    height: float = 0


# pdfplumber defaults are tuned for bordered tables. Bank statements are almost
# always *ruled-less* — columns held together by whitespace alignment only.
# These settings are the difference between 12 clean columns and one mush column.
TABLE_SETTINGS = {
    "vertical_strategy": "text",
    "horizontal_strategy": "text",
    "text_x_tolerance": 2,
    "text_y_tolerance": 3,
    "intersection_tolerance": 5,
    "min_words_vertical": 2,
    "min_words_horizontal": 1,
}


def unlock_pdf(raw: bytes, password: str | None = None) -> bytes:
    """Banks commonly ship password-protected PDFs (often DOB+last4)."""
    from pypdf import PdfReader, PdfWriter

    reader = PdfReader(io.BytesIO(raw))
    if not reader.is_encrypted:
        return raw
    if reader.decrypt(password or "") == 0:
        raise ValueError("PDF is encrypted and the supplied password failed")
    writer = PdfWriter()
    for p in reader.pages:
        writer.add_page(p)
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


# ---------------------------------------------------------------- tier 1
def extract_native(raw: bytes) -> list[Page]:
    pages: list[Page] = []
    with pdfplumber.open(io.BytesIO(raw)) as pdf:
        for i, p in enumerate(pdf.pages, start=1):
            text = p.extract_text() or ""
            words = [
                Word(w["text"], w["x0"], w["top"], w["x1"], w["bottom"])
                for w in p.extract_words(use_text_flow=False, keep_blank_chars=False)
            ]
            tables = p.extract_tables(TABLE_SETTINGS) or []
            pages.append(
                Page(number=i, text=text, words=words, tables=tables,
                     tier=Tier.native, width=p.width, height=p.height)
            )
    return pages


def needs_ocr(page: Page) -> bool:
    return len(page.text.strip()) < settings.native_text_min_chars


# ---------------------------------------------------------------- tier 2
def extract_local_ocr(raw: bytes, page_numbers: list[int]) -> dict[int, Page]:
    """Tesseract at 300 DPI. image_to_data gives per-word boxes + confidence,
    which we need for provenance; image_to_string would throw that away."""
    import pytesseract
    from pdf2image import convert_from_bytes

    out: dict[int, Page] = {}
    for n in page_numbers:
        images = convert_from_bytes(raw, dpi=300, first_page=n, last_page=n)
        if not images:
            continue
        img = images[0]
        # PSM 6 = "assume a single uniform block of text" — preserves the row
        # structure of a statement far better than the default PSM 3.
        data = pytesseract.image_to_data(
            img, config="--psm 6 -c preserve_interword_spaces=1",
            output_type=pytesseract.Output.DICT,
        )
        words: list[Word] = []
        for j, txt in enumerate(data["text"]):
            if not txt.strip() or int(data["conf"][j]) < 0:
                continue
            # convert 300dpi px -> 72dpi pdf points
            s = 72 / 300
            words.append(Word(
                txt, data["left"][j] * s, data["top"][j] * s,
                (data["left"][j] + data["width"][j]) * s,
                (data["top"][j] + data["height"][j]) * s,
            ))
        out[n] = Page(
            number=n, text=" ".join(w.text for w in words), words=words,
            tables=_words_to_rows(words), tier=Tier.local_ocr,
            width=img.width * 72 / 300, height=img.height * 72 / 300,
        )
    return out


def _words_to_rows(words: list[Word], y_tol: float = 3.0) -> list[list[list[str]]]:
    """OCR returns loose words. Cluster into rows by vertical position, then
    order by x. Crude but sufficient — the reconciler is what catches errors."""
    rows: list[list[Word]] = []
    for w in sorted(words, key=lambda w: (w.top, w.x0)):
        if rows and abs(rows[-1][0].top - w.top) <= y_tol:
            rows[-1].append(w)
        else:
            rows.append([w])
    return [[[w.text for w in sorted(r, key=lambda w: w.x0)] for r in rows]]


# ---------------------------------------------------------------- tier 3
def extract_cloud_ocr(raw: bytes, page_numbers: list[int]) -> dict[int, Page]:
    """AWS Textract AnalyzeDocument with TABLES. Unlike tesseract this returns
    real cell topology, which is why it rescues pages local OCR mangles."""
    import boto3
    from pypdf import PdfReader, PdfWriter

    client = boto3.client("textract", region_name=settings.aws_region)
    reader = PdfReader(io.BytesIO(raw))
    out: dict[int, Page] = {}

    for n in page_numbers:
        writer = PdfWriter()
        writer.add_page(reader.pages[n - 1])
        buf = io.BytesIO()
        writer.write(buf)

        resp = client.analyze_document(
            Document={"Bytes": buf.getvalue()}, FeatureTypes=["TABLES"]
        )
        blocks = {b["Id"]: b for b in resp["Blocks"]}
        words, tables = [], []

        for b in resp["Blocks"]:
            if b["BlockType"] == "WORD":
                g = b["Geometry"]["BoundingBox"]
                words.append(Word(b["Text"], g["Left"], g["Top"],
                                  g["Left"] + g["Width"], g["Top"] + g["Height"]))
            elif b["BlockType"] == "TABLE":
                tables.append(_textract_table(b, blocks))

        out[n] = Page(number=n, text=" ".join(w.text for w in words),
                      words=words, tables=tables, tier=Tier.cloud_ocr)
    return out


def _textract_table(table_block: dict, blocks: dict) -> list[list[str]]:
    grid: dict[tuple[int, int], str] = {}
    for rel in table_block.get("Relationships", []):
        if rel["Type"] != "CHILD":
            continue
        for cid in rel["Ids"]:
            cell = blocks[cid]
            if cell["BlockType"] != "CELL":
                continue
            txt = []
            for r2 in cell.get("Relationships", []):
                if r2["Type"] == "CHILD":
                    txt += [blocks[i]["Text"] for i in r2["Ids"]
                            if blocks[i]["BlockType"] == "WORD"]
            grid[(cell["RowIndex"], cell["ColumnIndex"])] = " ".join(txt)
    if not grid:
        return []
    rows = max(r for r, _ in grid)
    cols = max(c for _, c in grid)
    return [[grid.get((r, c), "") for c in range(1, cols + 1)]
            for r in range(1, rows + 1)]


# ---------------------------------------------------------------- orchestration
def extract(raw: bytes, password: str | None = None) -> list[Page]:
    """Tiers 1 + 2. Tier 3 is invoked separately by the reconciler."""
    raw = unlock_pdf(raw, password)
    pages = extract_native(raw)

    scanned = [p.number for p in pages if needs_ocr(p)]
    if scanned:
        log.info("local OCR on pages %s", scanned)
        for n, page in extract_local_ocr(raw, scanned).items():
            pages[n - 1] = page
    return pages


def escalate(raw: bytes, page_numbers: list[int], allowed: bool) -> dict[int, Page]:
    """Called ONLY after reconciliation fails. Two gates must both be open:
    the global policy flag and the per-document consent flag."""
    if not (settings.allow_cloud_ocr and allowed):
        log.info("cloud escalation blocked by policy; routing to human review")
        return {}
    log.info("escalating pages %s to cloud OCR", page_numbers)
    return extract_cloud_ocr(raw, page_numbers)
