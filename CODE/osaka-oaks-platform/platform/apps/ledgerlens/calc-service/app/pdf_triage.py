"""Permissive PDF triage — MIT/Apache/BSD only.

Explicitly excluded (do not add):
  - PyMuPDF / fitz (AGPL-3.0) — network-use clause hits hosted SaaS
  - Marker / Surya (GPL / OpenRAIL) — commercial restrictions
  - MinerU (AGPL-3.0)
  - Ghostscript linked into process (AGPL) — OCRmyPDF may shell out to GS
    as a separate process; that is intentional and not a Python import.

Stack: pdfplumber (MIT) + pypdfium2 (Apache/BSD) + optional ocrmypdf (MPL-2.0).
"""

from __future__ import annotations

from typing import Any


def triage_pdf(path: str) -> list[dict[str, Any]]:
    """Decide digital vs scanned per page. OCR is expensive — skip when possible."""
    import pdfplumber  # MIT

    out: list[dict[str, Any]] = []
    with pdfplumber.open(path) as pdf:
        for i, page in enumerate(pdf.pages):
            text = page.extract_text() or ""
            words = page.extract_words() or []
            out.append(
                {
                    "page": i,
                    "chars": len(text.strip()),
                    "words": len(words),
                    "mode": "digital" if len(text.strip()) > 200 else "scanned",
                }
            )
    return out


def render_page_png(path: str, page_no: int = 0, scale: float = 2.0) -> bytes:
    """Rasterize one page for the review UI (pypdfium2, not PyMuPDF)."""
    import io

    import pypdfium2 as pdfium  # Apache-2.0 / BSD-3

    pdf = pdfium.PdfDocument(path)
    try:
        bitmap = pdf[page_no].render(scale=scale)
        img = bitmap.to_pil()
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return buf.getvalue()
    finally:
        pdf.close()
