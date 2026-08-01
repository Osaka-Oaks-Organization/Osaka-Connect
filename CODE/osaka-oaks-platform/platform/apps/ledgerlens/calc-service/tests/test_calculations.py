import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "app"))

from calculations import forecast_net, money, period_totals, summary


def test_period_scaling_differs():
    lines = [
        {
            "flow": "income",
            "amount": "2097.22",
            "date": "2026-07-31",
        }
    ]
    weekly = period_totals(lines, "weekly")
    monthly = period_totals(lines, "monthly")
    yearly = period_totals(lines, "yearly")
    assert weekly["income"] == "483.97"
    assert monthly["income"] == "2097.22"
    assert yearly["income"] == "25166.64"
    assert weekly["income"] != monthly["income"]


def test_forecast_uses_unrounded_decimal_intermediate():
    lines = [{"flow": "income", "amount": "2097.22", "date": "2026-07-31"}]
    result = forecast_net(lines, 90)
    assert result["avgDailyNet"] == "69.91"
    assert result["projected"] == "6291.66"


def test_money_quantizes():
    assert isinstance(money("10.129"), type(money(0)))
    assert str(money("10.129")) == "10.13"


def test_biweekly_to_monthly():
    lines = [
        {
            "flow": "income",
            "amount": "1048.61",
            "frequency": "biweekly",
            "date": "2026-07-31",
        }
    ]
    monthly = period_totals(lines, "monthly")
    assert monthly["income"] == "2271.99"


def test_summary_shape():
    out = summary([{"flow": "expense", "amount": 10, "date": "2026-07-01"}], 30)
    assert "periods" in out and "forecast" in out and "dti" in out
