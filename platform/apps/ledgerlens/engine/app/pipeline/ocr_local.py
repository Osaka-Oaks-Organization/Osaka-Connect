"""
The free, local rungs. All Apache-2.0 / MIT / MPL — safe for a commercial
hosted product with no licence purchase and no copyleft exposure.

Rung 1  ocrmypdf + tesseract   MPL-2.0 + Apache-2.0
Rung 2  PaddleOCR PP-StructureV3   Apache-2.0   <- local TABLE STRUCTURE
Rung 3  Docling (TableFormer)      MIT          <- best on merged cells

Rung 1 deserves a note. OCRmyPDF doesn't just OCR — it deskews, removes
speckle, fixes rotation, and writes a real text layer back into the PDF. That
means after rung 1, RUNG 0 CAN RUN AGAIN. A phone photo of a statement becomes
a native-text PDF that pdfplumber reads properly. Running ocrmypdf first and
retrying pdfplumber resolves a surprising share of scans before you touch a
table model at all.
"""
from __future__ import annotations

import io
import logging
import subprocess
import tempfile
from pathlib import Path

log = logging.getLogger(__name__)


# ------------------------------------------------------------------ rung 1
def ocrmypdf_layer(raw: bytes, force: bool = False,
                   language: str = "eng") -> bytes:
    """Add a searchable text layer, deskew and clean. Returns a new PDF.

    --redo-ocr re-OCRs pages that already have a bad text layer while leaving
    good pages alone, which is what you want on a mixed corpus. It is mutually
    exclusive with --force-ocr; --force-ocr rasterizes everything and destroys
    any good text layer, so use it only when you know the page is an image.

        ocrmypdf --redo-ocr --deskew --clean-final --optimize 1 in.pdf out.pdf
    """
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = Path(tmp) / "in.pdf", Path(tmp) / "out.pdf"
        src.write_bytes(raw)
        cmd = [
            "ocrmypdf",
            "--force-ocr" if force else "--redo-ocr",
            "--deskew", "--clean-final", "--optimize", "1",
            "--language", language, "--output-type", "pdf",
            "--jobs", "2", "--quiet", str(src), str(dst),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
        if proc.returncode not in (0, 6):   # 6 = already has text, nothing done
            raise RuntimeError(f"ocrmypdf exit {proc.returncode}: {proc.stderr[:400]}")
        return dst.read_bytes() if dst.exists() else raw


# ------------------------------------------------------------------ rung 2
_pp = None


def _paddle():
    """Lazy singleton. Model load is ~4s and ~200MB resident; do not do it per
    request. In the Celery worker this warms once per process."""
    global _pp
    if _pp is None:
        from paddleocr import PPStructureV3
        _pp = PPStructureV3(
            use_doc_orientation_classify=True,   # statements get scanned sideways
            use_doc_unwarping=False,             # photos of flat paper; skip the cost
            device="cpu",                        # set "gpu" if you have one
        )
        log.info("PP-StructureV3 loaded")
    return _pp


def paddle_tables(raw: bytes, pages: list[int], dpi: int = 300) -> dict:
    """Layout analysis + table recognition, entirely local.

    PP-Structure classifies regions (text/title/table/figure) then runs a
    table-specific model that emits HTML with row/col structure intact. That is
    the capability Tesseract lacks and the reason this rung exists — it is the
    free replacement for a cloud table API, not just another OCR.

    300 DPI is not arbitrary: a 3mm character is ~35px at 300 DPI vs ~24px at
    200. Below 300 the recognizer starts losing digits, and in this domain a
    lost digit is a wrong balance.
    """
    import pandas as pd
    from pdf2image import convert_from_bytes

    pipeline, out = _paddle(), {}
    for n in pages:
        imgs = convert_from_bytes(raw, dpi=dpi, first_page=n, last_page=n)
        if not imgs:
            continue
        import numpy as np
        result = pipeline.predict(np.array(imgs[0]))

        rows: list[list[str]] = []
        for res in result:
            data = res.get("table_res_list") or res.get("tables") or []
            for tbl in data:
                html = tbl.get("pred_html") or tbl.get("html") or ""
                if not html:
                    continue
                try:
                    for df in pd.read_html(io.StringIO(html)):
                        rows += df.fillna("").astype(str).values.tolist()
                except ValueError:
                    continue
        if rows:
            out[n] = rows
    log.info("paddle: %d page(s), %d row(s)", len(out), sum(len(v) for v in out.values()))
    return out


# ------------------------------------------------------------------ rung 3
def docling_tables(raw: bytes, pages: list[int]) -> dict:
    """Docling's TableFormer. Slower than Paddle but noticeably better on
    merged cells and multi-line headers — which is precisely what a statement's
    'Date | Description | Withdrawals | Deposits | Balance' header block is.

    Keep both rungs: they fail on different documents, and the reconciler will
    tell you which one won without you having to guess.
    """
    from docling.datamodel.base_models import InputFormat
    from docling.datamodel.pipeline_options import PdfPipelineOptions
    from docling.document_converter import DocumentConverter, PdfFormatOption

    opts = PdfPipelineOptions()
    opts.do_ocr = True
    opts.do_table_structure = True
    opts.table_structure_options.do_cell_matching = True   # align cells to PDF text

    converter = DocumentConverter(format_options={
        InputFormat.PDF: PdfFormatOption(pipeline_options=opts)
    })

    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as f:
        f.write(raw)
        path = f.name

    doc = converter.convert(path).document
    out: dict[int, list[list[str]]] = {}
    for table in doc.tables:
        page = getattr(getattr(table, "prov", [None])[0], "page_no", None)
        if pages and page not in pages:
            continue
        df = table.export_to_dataframe()
        out.setdefault(page or 0, []).extend(df.fillna("").astype(str).values.tolist())

    log.info("docling: %d page(s), %d row(s)", len(out), sum(len(v) for v in out.values()))
    return out


# ------------------------------------------------------------------ helper
def rung0_retry(raw: bytes) -> bytes | None:
    """Try rung 1 purely as a preprocessor, then hand back to pdfplumber.
    Cheapest possible rescue for a scanned page. Call this before rung 2."""
    try:
        layered = ocrmypdf_layer(raw)
        return layered if layered != raw else None
    except Exception as e:
        log.warning("ocrmypdf preprocessing failed: %s", e)
        return None
