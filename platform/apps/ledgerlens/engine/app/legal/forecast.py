"""
Forecast page.

Two distinct forecasts, deliberately kept apart because they have very
different confidence:

  1. CASH FLOW  — projected from observed recurring streams. Defensible: it's
                  arithmetic on things we actually saw happen, three or more
                  times each.
  2. UTILIZATION — projected from paydown. Also arithmetic.

There is NO score projection here, and that's a design decision. FICO and
VantageScore models are proprietary and version-fragmented; a specific "+42
points by November" number cannot be honestly computed from statement data, and
promising a specific result is exactly the kind of representation that gets
credit repair operators sued. What this module projects is the INPUT — reported
utilization — and reports the threshold crossings, which are real and provable.
Show the lever, not a fabricated outcome.
"""
from __future__ import annotations

import datetime as dt
from dataclasses import dataclass

import pandas as pd

from app.pipeline.matrix import CADENCE_BANDS


def _occurrences(start: dt.date, horizon_end: dt.date, cadence: str,
                 anchor: dt.date) -> list[dt.date]:
    """Project future dates for a stream, walking forward from the last
    observed occurrence rather than assuming the 1st of the month."""
    step = {"weekly": 7, "biweekly": 14, "semimonthly": 15,
            "monthly": 30, "quarterly": 91}.get(cadence)
    if step is None:
        return []
    out, d = [], anchor
    while d < start:
        d += dt.timedelta(days=step)
    while d <= horizon_end:
        out.append(d)
        d += dt.timedelta(days=step)
    return out


@dataclass
class DayPoint:
    date: dt.date
    opening_cents: int
    inflow_cents: int
    outflow_cents: int
    closing_cents: int
    below_zero: bool


def project_cashflow(income: pd.DataFrame, debts: pd.DataFrame,
                     expenses: pd.DataFrame, starting_balance_cents: int,
                     months: int = 6, today: dt.date | None = None) -> list[DayPoint]:
    """Daily balance projection. Daily, not monthly — a household can be
    monthly-solvent and still overdraft on the 3rd because rent lands before
    payroll. Monthly buckets hide exactly the failure you want to catch."""
    today = today or dt.date.today()
    end = today + dt.timedelta(days=30 * months)

    ledger: dict[dt.date, list[int]] = {}
    for df, sign in ((income, 1), (debts, -1), (expenses, -1)):
        if df is None or df.empty:
            continue
        for _, s in df.iterrows():
            for d in _occurrences(today, end, s["cadence"], s["last_seen"]):
                ledger.setdefault(d, []).append(sign * abs(int(s["median_cents"])))

    points, balance = [], starting_balance_cents
    d = today
    while d <= end:
        moves = ledger.get(d, [])
        inflow = sum(m for m in moves if m > 0)
        outflow = sum(-m for m in moves if m < 0)
        opening = balance
        balance = balance + inflow - outflow
        points.append(DayPoint(d, opening, inflow, outflow, balance, balance < 0))
        d += dt.timedelta(days=1)
    return points


@dataclass
class Runway:
    first_shortfall: dt.date | None
    days_until_shortfall: int | None
    worst_balance_cents: int
    worst_date: dt.date | None
    shortfall_days: int
    median_monthly_surplus_cents: int


def runway(points: list[DayPoint], today: dt.date | None = None) -> Runway:
    today = today or dt.date.today()
    negatives = [p for p in points if p.below_zero]
    worst = min(points, key=lambda p: p.closing_cents) if points else None

    df = pd.DataFrame([{"d": p.date, "net": p.inflow_cents - p.outflow_cents} for p in points])
    monthly = 0
    if not df.empty:
        df["m"] = pd.to_datetime(df["d"]).dt.to_period("M")
        monthly = int(df.groupby("m")["net"].sum().median())

    return Runway(
        first_shortfall=negatives[0].date if negatives else None,
        days_until_shortfall=(negatives[0].date - today).days if negatives else None,
        worst_balance_cents=worst.closing_cents if worst else 0,
        worst_date=worst.date if worst else None,
        shortfall_days=len(negatives),
        median_monthly_surplus_cents=monthly,
    )


# --------------------------------------------------------------- utilization
@dataclass
class UtilPoint:
    month: str
    balance_cents: int
    utilization: float
    crosses_30: bool
    crosses_10: bool


def project_utilization(balance_cents: int, credit_limit_cents: int,
                        apr_bps: int, monthly_payment_cents: int,
                        months: int = 12) -> list[UtilPoint]:
    """Amortize a revolving balance forward and mark threshold crossings.

    30% and 10% are the two conventional utilization bands. Crossing them is a
    fact about the reported number; what it does to any given score model is
    not something this system claims to know.
    """
    out, bal = [], abs(balance_cents)
    monthly_rate = (apr_bps or 0) / 10_000 / 12
    prev_util = bal / credit_limit_cents if credit_limit_cents else 0

    for m in range(1, months + 1):
        interest = int(bal * monthly_rate)
        bal = max(0, bal + interest - monthly_payment_cents)
        util = bal / credit_limit_cents if credit_limit_cents else 0
        out.append(UtilPoint(
            month=(dt.date.today() + pd.DateOffset(months=m)).strftime("%Y-%m"),
            balance_cents=bal, utilization=round(util, 4),
            crosses_30=prev_util > 0.30 >= util,
            crosses_10=prev_util > 0.10 >= util,
        ))
        prev_util = util
        if bal == 0:
            break
    return out


def months_to_threshold(balance_cents: int, credit_limit_cents: int,
                        apr_bps: int, monthly_payment_cents: int,
                        threshold: float = 0.29) -> int | None:
    """How many months of the current payment until this card clears the line?
    Returns None if the payment doesn't outrun the interest — which is itself
    the most important thing the dashboard can tell someone."""
    pts = project_utilization(balance_cents, credit_limit_cents, apr_bps,
                              monthly_payment_cents, months=120)
    for i, p in enumerate(pts, start=1):
        if p.utilization <= threshold:
            return i
    return None
