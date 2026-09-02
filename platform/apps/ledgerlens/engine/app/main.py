"""FastAPI sidecar. LedgerLens Next.js stays the UI; this service owns OCR + letters."""
from __future__ import annotations

import datetime as dt
import json

import pandas as pd
from fastapi import FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pypdf.errors import PdfReadError, PdfStreamError

from app.letters.basis import BASES, Claim, EvidenceError, EvidenceKind, validate
from app.legal.sources import ecfr_title_status, watch_rulemaking
from app.pipeline.extract import extract
from app.pipeline.forecast import months_to_threshold, project_cashflow, project_utilization, runway
from app.pipeline.matrix import (
    build_streams,
    coverage_matrix,
    payoff_plan,
    scorecard,
)
from app.pipeline.providers import LADDERS
from app.insights.evaluate import MatrixPeriod, evaluate_insights
from app.insights.goals import project_goal
from app.ledger.subscriptions import Outflow, detect_subscriptions
from app.pipeline.run import ingest

app = FastAPI(title="LedgerLens statement engine", version="2026.08.1")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"ok": True, "service": "statement-engine"}


@app.get("/ladder")
def ladder(name: str = "hybrid_free"):
    chosen = LADDERS.get(name)
    if chosen is None:
        return {"ok": False, "error": f"unknown ladder {name}"}
    return {
        "ok": True,
        "ladder": name,
        "rungs": [
            {
                "name": c.name,
                "rung": c.rung,
                "locality": c.locality.value,
                "tables": c.tables,
                "license": c.license,
            }
            for c in chosen.enabled()
        ],
    }


@app.post("/extract")
async def extract_pdf(
    file: UploadFile = File(...),
    password: str | None = Form(None),
):
    """Tier 1+2 extract only — used by the existing Next.js PDF route as a sidecar."""
    raw = await file.read()
    try:
        pages = extract(raw, password)
    except (ValueError, PdfReadError, PdfStreamError) as exc:
        raise HTTPException(status_code=400, detail=f"could not read PDF: {exc}") from exc
    return {
        "ok": True,
        "filename": file.filename,
        "pageCount": len(pages),
        "pages": [
            {
                "number": p.number,
                "tier": p.tier.value,
                "text": p.text,
                "tableCount": len(p.tables),
            }
            for p in pages
        ],
        "text": "\n\n".join(p.text for p in pages if p.text),
    }


@app.post("/ingest")
async def ingest_pdf(
    file: UploadFile = File(...),
    password: str | None = Form(None),
    cloud_ocr_allowed: bool = Form(True),
    opening_cents: int | None = Form(None),
    closing_cents: int | None = Form(None),
    account_last4: str | None = Form(None),
):
    raw = await file.read()
    result = ingest(
        raw,
        password=password,
        cloud_ocr_allowed=cloud_ocr_allowed,
        opening_cents=opening_cents,
        closing_cents=closing_cents,
        account_last4=account_last4,
    )
    result["filename"] = file.filename
    return result


class TxnIn(BaseModel):
    post_date: dt.date
    description_norm: str = ""
    amount_cents: int
    category_code: str | None = None
    category_kind: str = "unknown"


class CardIn(BaseModel):
    name: str
    last4: str | None = None
    balance_cents: int
    credit_limit_cents: int | None = None
    apr_bps: int | None = None
    monthly_payment_cents: int = 0


class MatrixIn(BaseModel):
    transactions: list[TxnIn]
    cards: list[CardIn] = Field(default_factory=list)
    extra_monthly_cents: int = 0
    payoff_method: str = "utilization"


def _txn_frame(txns: list[TxnIn]) -> pd.DataFrame:
    if not txns:
        return pd.DataFrame(
            columns=[
                "post_date",
                "description_norm",
                "amount_cents",
                "category_code",
                "category_kind",
            ]
        )
    return pd.DataFrame([t.model_dump() for t in txns])


def _records(df: pd.DataFrame) -> list[dict]:
    if df.empty:
        return []
    return json.loads(df.to_json(orient="records", date_format="iso"))


def _split(df: pd.DataFrame) -> dict | None:
    if df.empty:
        return None
    return json.loads(df.to_json(orient="split", date_format="iso"))


@app.post("/matrix")
def matrix_endpoint(body: MatrixIn):
    txns = _txn_frame(body.transactions)
    income = build_streams(txns, "income")
    debts = build_streams(txns, "debt_payment")
    card_dicts = [
        {
            "name": c.name,
            "last4": c.last4,
            "balance_cents": c.balance_cents,
            "credit_limit_cents": c.credit_limit_cents,
            "apr_bps": c.apr_bps,
            "monthly_payment_cents": c.monthly_payment_cents,
        }
        for c in body.cards
    ]
    card = scorecard(income, debts, txns, card_dicts)
    months = []
    if not txns.empty:
        dated = txns.copy()
        dated["month"] = pd.to_datetime(dated["post_date"]).dt.to_period("M").astype(str)
        for month, g in dated.groupby("month"):
            months.append(
                {
                    "m": str(month),
                    "income": int(g.loc[g["category_kind"] == "income", "amount_cents"].clip(lower=0).sum()),
                    "debt": -int(g.loc[g["category_kind"] == "debt_payment", "amount_cents"].abs().sum()),
                    "expense": -int(g.loc[g["category_kind"] == "expense", "amount_cents"].abs().sum()),
                }
            )
    return {
        "ok": True,
        "scorecard": {
            "grossMonthlyIncomeCents": card.gross_monthly_income_cents,
            "totalMonthlyDebtCents": card.total_monthly_debt_cents,
            "dti": card.dti,
            "frontEndDti": card.front_end_dti,
            "utilizationOverall": card.utilization_overall,
            "utilizationMaxCard": card.utilization_max_card,
            "cardsOver30pct": card.cards_over_30pct,
            "nsf12mo": card.nsf_count_12mo,
            "lateFee12mo": card.late_fee_count_12mo,
            "monthsVerified": card.months_verified,
            "incomeStability": card.income_stability,
        },
        "income_streams": _records(income),
        "debt_streams": _records(debts),
        "coverage": _split(coverage_matrix(income, debts)),
        "payoff": payoff_plan(card_dicts, body.extra_monthly_cents, body.payoff_method)
        if card_dicts
        else [],
        "months": months,
        "cards": [
            {
                "name": c.name,
                "last4": c.last4,
                "bal": c.balance_cents,
                "limit": c.credit_limit_cents or 0,
                "apr": c.apr_bps or 0,
                "pay": c.monthly_payment_cents,
            }
            for c in body.cards
        ],
    }


class ForecastIn(BaseModel):
    income: list[dict] = Field(default_factory=list)
    debts: list[dict] = Field(default_factory=list)
    expenses: list[dict] = Field(default_factory=list)
    starting_balance_cents: int = 0
    months: int = 6
    cards: list[CardIn] = Field(default_factory=list)


@app.post("/forecast")
def forecast_endpoint(body: ForecastIn):
    cols = ["name", "cadence", "median_cents", "last_seen"]
    income = pd.DataFrame(body.income) if body.income else pd.DataFrame(columns=cols)
    debts = pd.DataFrame(body.debts) if body.debts else pd.DataFrame(columns=cols)
    expenses = pd.DataFrame(body.expenses) if body.expenses else pd.DataFrame(columns=cols)
    for df in (income, debts, expenses):
        if not df.empty and "last_seen" in df.columns:
            df["last_seen"] = pd.to_datetime(df["last_seen"]).dt.date
    points = project_cashflow(
        income, debts, expenses, body.starting_balance_cents, months=body.months
    )
    run = runway(points)
    cards = []
    for c in body.cards:
        if not c.credit_limit_cents:
            continue
        util = project_utilization(
            c.balance_cents,
            c.credit_limit_cents,
            c.apr_bps or 0,
            c.monthly_payment_cents,
        )
        cards.append(
            {
                "name": c.name,
                "last4": c.last4,
                "months_to_29": months_to_threshold(
                    c.balance_cents,
                    c.credit_limit_cents,
                    c.apr_bps or 0,
                    c.monthly_payment_cents,
                ),
                "path": [
                    {
                        "month": p.month,
                        "balance_cents": p.balance_cents,
                        "utilization": p.utilization,
                        "crosses_30": p.crosses_30,
                        "crosses_10": p.crosses_10,
                    }
                    for p in util
                ],
            }
        )
    return {
        "ok": True,
        "runway": {
            "firstShortfall": run.first_shortfall.isoformat() if run.first_shortfall else None,
            "daysUntil": run.days_until_shortfall,
            "worstCents": run.worst_balance_cents,
            "worstDate": run.worst_date.isoformat() if run.worst_date else None,
            "shortfallDays": run.shortfall_days,
            "surplusCents": run.median_monthly_surplus_cents,
        },
        "days": [
            {
                "date": p.date.isoformat(),
                "opening_cents": p.opening_cents,
                "inflow_cents": p.inflow_cents,
                "outflow_cents": p.outflow_cents,
                "closing_cents": p.closing_cents,
                "below_zero": p.below_zero,
            }
            for p in points[::7]  # weekly samples for the UI
        ],
        "cards": cards,
    }


class ClaimIn(BaseModel):
    basis_key: str
    tradeline_id: str
    creditor: str
    account_last4: str | None = None
    asserted_fact: str
    evidence_ids: dict[str, list[int]] = Field(default_factory=dict)


@app.get("/disputes/bases")
def dispute_bases():
    return {
        "ok": True,
        "bases": [
            {
                "key": b.key,
                "label": b.label,
                "route": b.route.value,
                "requires": [k.value for k in b.requires],
                "guidance": b.guidance,
            }
            for b in BASES.values()
        ],
    }


@app.post("/disputes/validate")
def dispute_validate(body: ClaimIn):
    kinds = {}
    for k, ids in body.evidence_ids.items():
        kinds[EvidenceKind(k)] = ids
    claim = Claim(
        basis_key=body.basis_key,
        tradeline_id=body.tradeline_id,
        creditor=body.creditor,
        account_last4=body.account_last4,
        asserted_fact=body.asserted_fact,
        evidence_ids=kinds,
    )
    try:
        basis = validate(claim)
    except EvidenceError as e:
        raise HTTPException(status_code=422, detail=str(e)) from e
    return {
        "ok": True,
        "key": basis.key,
        "label": basis.label,
        "route": basis.route.value,
        "provisions": basis.provisions,
    }


class MatrixPeriodIn(BaseModel):
    period_start: dt.date
    period_end: dt.date
    inflow_cents: int = 0
    outflow_cents: int
    liquid_balance_cents: int
    reconciled: bool = True
    statement_ids: list[int] = Field(default_factory=list)
    matrix_cell_ids: list[int] = Field(default_factory=list)


class InsightsIn(BaseModel):
    periods: list[MatrixPeriodIn]


class GoalProjectIn(BaseModel):
    target_cents: int
    saved_cents: int = 0
    target_date: dt.date
    today: dt.date | None = None


@app.post("/insights/evaluate")
def insights_evaluate(body: InsightsIn):
    """Stage 10: rule evaluation over matrix periods. Integer cents, no eval()."""
    periods = [
        MatrixPeriod(
            period_start=p.period_start,
            period_end=p.period_end,
            inflow_cents=p.inflow_cents,
            outflow_cents=p.outflow_cents,
            liquid_balance_cents=p.liquid_balance_cents,
            reconciled=p.reconciled,
            statement_ids=p.statement_ids,
            matrix_cell_ids=p.matrix_cell_ids,
        )
        for p in body.periods
    ]
    results = evaluate_insights(periods)
    return {
        "ok": True,
        "results": [
            {
                "rule_key": r.rule_key,
                "emitted": r.emitted,
                "suppressed": r.suppressed,
                "severity": r.severity,
                "facts": r.facts,
                "message": r.message,
                "evidence": [{"source_table": t, "source_id": i} for t, i in r.evidence],
                "period_count": r.period_count,
            }
            for r in results
        ],
    }


@app.post("/goals/project")
def goals_project(body: GoalProjectIn):
    proj = project_goal(
        target_cents=body.target_cents,
        saved_cents=body.saved_cents,
        target_date=body.target_date,
        today=body.today,
    )
    return {
        "ok": True,
        "status": proj.status,
        "saved_cents": proj.saved_cents,
        "remaining_cents": proj.remaining_cents,
        "months_remaining": proj.months_remaining,
        "required_cents": proj.required_cents,
    }


class SubTxnIn(BaseModel):
    id: int | str = 0
    posted_date: dt.date
    amount_cents: int
    description: str


class DetectSubsIn(BaseModel):
    transactions: list[SubTxnIn]
    today: dt.date | None = None


@app.post("/subscriptions/detect")
def subscriptions_detect(body: DetectSubsIn):
    found = detect_subscriptions(
        [
            Outflow(
                id=t.id,
                posted_date=t.posted_date,
                amount_cents=t.amount_cents,
                description=t.description,
            )
            for t in body.transactions
        ],
        today=body.today,
    )
    return {
        "ok": True,
        "subscriptions": [
            {
                "merchant_norm": s.merchant_norm,
                "cadence": s.cadence,
                "amount_type": s.amount_type,
                "typical_cents": s.typical_cents,
                "last_cents": s.last_cents,
                "confidence": s.confidence,
                "status": s.status,
                "price_increased": s.price_increased,
                "first_seen": s.first_seen.isoformat(),
                "last_seen": s.last_seen.isoformat(),
                "next_expected": s.next_expected.isoformat(),
                "txn_ids": s.txn_ids,
            }
            for s in found
        ],
    }


class CloseIn(BaseModel):
    source: str = "stripe"
    source_refs: list[str]


@app.post("/ledger/close")
def ledger_close(body: CloseIn):
    from app.db import SessionLocal
    from app.ledger.close import ProviderTxn, close_period

    db = SessionLocal()
    try:
        result = close_period(
            db,
            source=body.source,
            provider_txns=[ProviderTxn(source_ref=r, source=body.source) for r in body.source_refs],
        )
        if not result.ok:
            return {
                "ok": False,
                "halted": True,
                "missing_in_ledger": result.missing_in_ledger,
                "missing_in_provider": result.missing_in_provider,
            }
        return {"ok": True, "closed": True}
    finally:
        db.close()


@app.post("/webhooks/stripe")
async def stripe_webhook(
    request: Request,
    stripe_signature: str | None = Header(None, alias="Stripe-Signature"),
):
    from app.config import settings
    from app.db import SessionLocal
    from app.ledger.webhooks import WebhookSignatureError, ingest_webhook, verify_stripe_signature
    from app.tasks import process_webhook_task

    raw = await request.body()
    if not settings.stripe_webhook_secret:
        raise HTTPException(status_code=503, detail="STRIPE_WEBHOOK_SECRET is not set")
    if not stripe_signature:
        raise HTTPException(status_code=400, detail="missing Stripe-Signature")
    try:
        verify_stripe_signature(raw, stripe_signature, settings.stripe_webhook_secret)
    except WebhookSignatureError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    try:
        event = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail="invalid json") from exc
    event_id = str(event.get("id") or "")
    if not event_id:
        raise HTTPException(status_code=400, detail="event id missing")
    db = SessionLocal()
    try:
        ingest_webhook(db, "stripe", event_id, event)
        db.commit()
    finally:
        db.close()
    process_webhook_task.delay(event_id)
    return {"ok": True}


@app.get("/corpus/status")
def corpus_status(title: int = 12, part: str = "1022"):
    status = ecfr_title_status(title)
    return {"ok": True, "title": title, "part": part, "status": status}


@app.get("/corpus/watch")
def corpus_watch(title: int = 12, part: str = "1022", since: dt.date | None = None):
    since = since or (dt.date.today() - dt.timedelta(days=30))
    return {"ok": True, "results": watch_rulemaking(title, part, since)}
