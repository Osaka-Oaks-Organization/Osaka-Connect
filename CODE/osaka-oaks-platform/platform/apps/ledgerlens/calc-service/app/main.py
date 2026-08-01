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

app = FastAPI(title="LedgerLens Calc Service", version="1.0.0")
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
