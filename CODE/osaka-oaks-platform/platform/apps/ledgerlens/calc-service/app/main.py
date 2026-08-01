from __future__ import annotations

from typing import Any, Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .calculations import (
    build_amortization,
    forecast_net,
    summary,
)
from .statements import classify_page, triage_text
from .pdf_triage import triage_pdf

app = FastAPI(title="LedgerLens Calc Service", version="1.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class LineIn(BaseModel):
    id: str | None = None
    flow: Literal["income", "expense", "debt"]
    label: str | None = None
    amount: float | str
    frequency: Literal["weekly", "biweekly", "monthly", "quarterly", "yearly"] | None = (
        "monthly"
    )
    category: str | None = None
    date: str | None = None
    source: str | None = None


class SummaryRequest(BaseModel):
    lines: list[LineIn] = Field(default_factory=list)
    horizonDays: int = 90


class AmortizeRequest(BaseModel):
    balance: float | str
    aprAnnual: float | str
    payment: float | str
    maxPeriods: int = 600


@app.get("/health")
def health() -> dict[str, str]:
    return {"ok": "true", "engine": "python-decimal"}


@app.post("/v1/summary")
def post_summary(body: SummaryRequest) -> dict[str, Any]:
    lines = [line.model_dump() for line in body.lines]
    return summary(lines, body.horizonDays)


@app.post("/v1/forecast")
def post_forecast(body: SummaryRequest) -> dict[str, Any]:
    lines = [line.model_dump() for line in body.lines]
    return forecast_net(lines, body.horizonDays)


@app.post("/v1/amortize")
def post_amortize(body: AmortizeRequest) -> dict[str, Any]:
    return build_amortization(
        body.balance,
        body.aprAnnual,
        body.payment,
        body.maxPeriods,
    )


class ClassifyRequest(BaseModel):
    text: str = ""
    pages: list[str] = Field(default_factory=list)


@app.post("/v1/statements/classify")
def post_classify(body: ClassifyRequest) -> dict[str, Any]:
    """Stage-1 fingerprint classify for statement pages (no PDF bytes yet)."""
    pages = body.pages or ([body.text] if body.text else [])
    results = []
    for i, page_text in enumerate(pages):
        info = triage_text(page_text)
        results.append({"page": i, **info})
    kinds = [r["kind"] for r in results if r.get("kind")]
    return {
        "pages": results,
        "primaryKind": kinds[0] if kinds else None,
        "tags": list({f"#{k}" for k in kinds if isinstance(k, str)}),
    }


class PdfTriageRequest(BaseModel):
    path: str


@app.post("/v1/statements/triage-pdf")
def post_triage_pdf(body: PdfTriageRequest) -> dict[str, Any]:
    """pdfplumber digital-vs-scanned triage. Path must be local to the calc-service container."""
    pages = triage_pdf(body.path)
    return {
        "pages": pages,
        "allDigital": all(p.get("mode") == "digital" for p in pages),
        "engine": "pdfplumber",
        "license": "MIT",
    }
