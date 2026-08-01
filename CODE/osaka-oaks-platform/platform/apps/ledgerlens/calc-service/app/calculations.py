"""
Decimal-precise financial equations for LedgerLens.
Period cards use monthly run-rate scaling so weekly ≠ monthly when data is sparse.
"""

from __future__ import annotations

from decimal import Decimal, ROUND_HALF_UP, getcontext
from typing import Any, Literal

getcontext().prec = 28
TWOPLACES = Decimal("0.01")
ZERO = Decimal("0.00")

Period = Literal["weekly", "monthly", "quarterly", "yearly"]

PERIOD_DAYS: dict[Period, Decimal] = {
    "weekly": Decimal("7"),
    "monthly": Decimal("30"),
    "quarterly": Decimal("91"),
    "yearly": Decimal("365"),
}

# Scale factors from a monthly baseline (30-day run rate)
PERIOD_FROM_MONTHLY: dict[Period, Decimal] = {
    "weekly": Decimal("12") / Decimal("52"),
    "monthly": Decimal("1"),
    "quarterly": Decimal("3"),
    "yearly": Decimal("12"),
}


def money(value: Any) -> Decimal:
    """Parse to Decimal dollars quantized to cents (banker's rounding)."""
    if isinstance(value, Decimal):
        d = value
    elif isinstance(value, (int, float, str)):
        d = Decimal(str(value))
    else:
        d = Decimal("0")
    return d.quantize(TWOPLACES, rounding=ROUND_HALF_UP)


def rate_pct(value: Any) -> Decimal:
    """Annual percentage rate as Decimal, e.g. 19.99."""
    return Decimal(str(value)).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)


def _sum_flow(lines: list[dict[str, Any]], flow: str) -> Decimal:
    total = ZERO
    for line in lines:
        if line.get("flow") == flow:
            total += to_monthly(line.get("amount", 0), line.get("frequency"))
    return total.quantize(TWOPLACES, rounding=ROUND_HALF_UP)


Frequency = Literal["weekly", "biweekly", "monthly", "quarterly", "yearly"]

# Convert stated cadence → monthly equivalent (payroll-aligned weeks)
TO_MONTHLY: dict[Frequency, Decimal] = {
    "weekly": Decimal("52") / Decimal("12"),
    "biweekly": Decimal("26") / Decimal("12"),
    "monthly": Decimal("1"),
    "quarterly": Decimal("1") / Decimal("3"),
    "yearly": Decimal("1") / Decimal("12"),
}


def to_monthly(amount: Any, frequency: Any = "monthly") -> Decimal:
    freq = str(frequency or "monthly").lower()
    if freq not in TO_MONTHLY:
        freq = "monthly"
    return (money(amount).copy_abs() * TO_MONTHLY[freq]).quantize(  # type: ignore[index]
        TWOPLACES, rounding=ROUND_HALF_UP
    )


def monthly_baseline(lines: list[dict[str, Any]]) -> dict[str, Decimal]:
    """
    Build a monthly run-rate from recorded lines.

    Prefer lines dated within the last 30 days. If none, use all lines
    (OCR often stamps everything as today).
    """
    from datetime import datetime, timezone, timedelta

    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=30)

    recent: list[dict[str, Any]] = []
    for line in lines:
        raw = str(line.get("date") or "")
        try:
            # Accept YYYY-MM-DD or ISO
            dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
        except ValueError:
            recent.append(line)
            continue
        if dt >= cutoff:
            recent.append(line)

    sample = recent if recent else list(lines)
    income = _sum_flow(sample, "income")
    expense = _sum_flow(sample, "expense")
    debt = _sum_flow(sample, "debt")
    net = (income - expense - debt).quantize(TWOPLACES, rounding=ROUND_HALF_UP)
    return {
        "income": income,
        "expense": expense,
        "debt": debt,
        "net": net,
    }


def period_totals(lines: list[dict[str, Any]], period: Period) -> dict[str, str]:
    base = monthly_baseline(lines)
    factor = PERIOD_FROM_MONTHLY[period]
    return {
        "period": period,
        "income": str((base["income"] * factor).quantize(TWOPLACES, rounding=ROUND_HALF_UP)),
        "expense": str((base["expense"] * factor).quantize(TWOPLACES, rounding=ROUND_HALF_UP)),
        "debt": str((base["debt"] * factor).quantize(TWOPLACES, rounding=ROUND_HALF_UP)),
        "net": str((base["net"] * factor).quantize(TWOPLACES, rounding=ROUND_HALF_UP)),
        "basis": "monthly_run_rate",
    }


def all_period_totals(lines: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "periods": {
            p: period_totals(lines, p)
            for p in ("weekly", "monthly", "quarterly", "yearly")
        }
    }


def debt_to_income(lines: list[dict[str, Any]]) -> dict[str, Any]:
    income = _sum_flow(lines, "income")
    debt = _sum_flow(lines, "debt")
    if income <= ZERO:
        return {"ratio": None, "pct": None, "income": str(income), "debt": str(debt)}
    ratio = (debt / income).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
    pct = (ratio * Decimal("100")).quantize(TWOPLACES, rounding=ROUND_HALF_UP)
    return {
        "ratio": str(ratio),
        "pct": str(pct),
        "income": str(income),
        "debt": str(debt),
    }


def forecast_net(lines: list[dict[str, Any]], horizon_days: int = 90) -> dict[str, Any]:
    base = monthly_baseline(lines)
    days = Decimal(str(max(1, horizon_days)))
    avg_daily = (base["net"] / Decimal("30")).quantize(
        Decimal("0.0001"), rounding=ROUND_HALF_UP
    )
    projected = (avg_daily * days).quantize(TWOPLACES, rounding=ROUND_HALF_UP)
    avg_daily_display = avg_daily.quantize(TWOPLACES, rounding=ROUND_HALF_UP)
    return {
        "horizonDays": int(days),
        "avgDailyNet": str(avg_daily_display),
        "projected": str(projected),
        "monthlyNet": str(base["net"]),
    }


def summary(lines: list[dict[str, Any]], horizon_days: int = 90) -> dict[str, Any]:
    return {
        **all_period_totals(lines),
        "dti": debt_to_income(lines),
        "forecast": forecast_net(lines, horizon_days),
    }


def monthly_rate(apr_annual: Any) -> Decimal:
    return (rate_pct(apr_annual) / Decimal("100") / Decimal("12")).quantize(
        Decimal("0.0000001"), rounding=ROUND_HALF_UP
    )


def build_amortization(
    balance: Any,
    apr_annual: Any,
    payment: Any,
    max_periods: int = 600,
) -> dict[str, Any]:
    remaining = money(balance)
    pay = money(payment)
    r = monthly_rate(apr_annual)
    rows: list[dict[str, str | int]] = []

    if remaining <= ZERO or pay <= ZERO:
        return {"rows": rows, "months": 0, "totalInterest": "0.00"}

    total_interest = ZERO
    for period in range(1, max_periods + 1):
        if remaining <= Decimal("0.005"):
            break
        interest = (remaining * r).quantize(TWOPLACES, rounding=ROUND_HALF_UP)
        due = pay
        if due < interest and remaining > interest:
            due = (interest + Decimal("0.01")).quantize(TWOPLACES, rounding=ROUND_HALF_UP)
        principal = (due - interest).quantize(TWOPLACES, rounding=ROUND_HALF_UP)
        if principal > remaining:
            principal = remaining
            due = (principal + interest).quantize(TWOPLACES, rounding=ROUND_HALF_UP)
        remaining = (remaining - principal).quantize(TWOPLACES, rounding=ROUND_HALF_UP)
        total_interest += interest
        rows.append(
            {
                "period": period,
                "payment": str(due),
                "interest": str(interest),
                "principal": str(principal),
                "balance": str(max(ZERO, remaining)),
            }
        )
        if principal <= ZERO and interest >= due:
            break

    return {
        "rows": rows,
        "months": len(rows),
        "totalInterest": str(total_interest.quantize(TWOPLACES, rounding=ROUND_HALF_UP)),
    }
