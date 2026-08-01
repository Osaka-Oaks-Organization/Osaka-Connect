"""Vercel Python fallback for exact LedgerLens financial calculations."""

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP, getcontext
from http.server import BaseHTTPRequestHandler
import json

getcontext().prec = 34
CENTS = Decimal("0.01")
ZERO = Decimal("0")


def quantize(value: Decimal) -> Decimal:
    return value.quantize(CENTS, rounding=ROUND_HALF_UP)


def money(value: Decimal) -> str:
    return str(quantize(value))


def decimal_value(value: object) -> Decimal:
    try:
        parsed = Decimal(str(value))
    except (InvalidOperation, ValueError):
        return ZERO
    return parsed if parsed.is_finite() else ZERO


def calculate(payload: dict) -> dict:
    totals = {"income": ZERO, "expense": ZERO, "debt": ZERO}
    to_monthly = {
        "weekly": Decimal(52) / Decimal(12),
        "biweekly": Decimal(26) / Decimal(12),
        "monthly": Decimal(1),
        "quarterly": Decimal(1) / Decimal(3),
        "yearly": Decimal(1) / Decimal(12),
    }
    for line in payload.get("lines", []):
        flow = line.get("flow")
        if flow in totals:
            factor = to_monthly.get(str(line.get("frequency", "monthly")), Decimal(1))
            totals[flow] += abs(decimal_value(line.get("amount", "0"))) * factor

    monthly_net = totals["income"] - totals["expense"] - totals["debt"]
    factors = {
        "weekly": Decimal(12) / Decimal(52),
        "monthly": Decimal(1),
        "quarterly": Decimal(3),
        "yearly": Decimal(12),
    }
    periods = {
        period: {
            "period": period,
            "income": money(totals["income"] * factor),
            "expense": money(totals["expense"] * factor),
            "debt": money(totals["debt"] * factor),
            "net": money(monthly_net * factor),
            "basis": "monthly_run_rate",
        }
        for period, factor in factors.items()
    }

    horizon_days = max(1, min(3650, int(payload.get("horizonDays", 90))))
    average_daily = monthly_net / Decimal(30)
    dti_pct = None if totals["income"] == ZERO else money(totals["debt"] / totals["income"] * Decimal(100))
    return {
        "periods": periods,
        "dti": {"pct": dti_pct},
        "forecast": {
            "horizonDays": horizon_days,
            "avgDailyNet": money(average_daily),
            "projected": money(average_daily * Decimal(horizon_days)),
        },
    }


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            length = int(self.headers.get("content-length", "0"))
            response = calculate(json.loads(self.rfile.read(length) or b"{}"))
            self.send_response(200)
        except (ValueError, TypeError, json.JSONDecodeError) as exc:
            response = {"detail": f"Invalid calculation request: {exc}"}
            self.send_response(400)
        self.send_header("content-type", "application/json")
        self.send_header("cache-control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(response).encode("utf-8"))
