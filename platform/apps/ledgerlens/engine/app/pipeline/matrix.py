"""
Recurrence detection, then the cross matrices.

All arithmetic is here, in pandas, over integer cents. No model touches a
number. Every output figure is reproducible from the transactions table.
"""
from __future__ import annotations

import datetime as dt
from dataclasses import dataclass

import pandas as pd

CADENCE_BANDS = {          # (min_days, max_days, periods_per_year)
    "weekly": (6, 8, 52),
    "biweekly": (12, 16, 26),
    "semimonthly": (14, 17, 24),
    "monthly": (27, 34, 12),
    "quarterly": (85, 96, 4),
}


# --------------------------------------------------------------- recurrence
def detect_cadence(dates: list[dt.date]) -> tuple[str, float]:
    """Returns (cadence, regularity 0-1). Needs >=3 observations."""
    if len(dates) < 3:
        return "irregular", 0.0
    ds = sorted(dates)
    gaps = [(b - a).days for a, b in zip(ds, ds[1:])]
    median_gap = sorted(gaps)[len(gaps) // 2]

    for name, (lo, hi, _) in CADENCE_BANDS.items():
        if lo <= median_gap <= hi:
            inband = sum(1 for g in gaps if lo <= g <= hi)
            return name, round(inband / len(gaps), 3)
    return "irregular", 0.0


def monthly_equivalent(amount_cents: int, cadence: str) -> int:
    """Normalize any cadence to a monthly figure.

    Note biweekly is 26/12 = 2.1667 pay periods per month, NOT 2. Treating
    biweekly pay as twice-monthly understates annual income by ~8% and is a
    classic underwriting error.
    """
    per_year = CADENCE_BANDS.get(cadence, (0, 0, 12))[2]
    return round(amount_cents * per_year / 12)


def build_streams(txns: pd.DataFrame, kind: str) -> pd.DataFrame:
    """Group transactions into recurring streams (income sources or debts)."""
    df = txns[txns["category_kind"] == kind].copy()
    if df.empty:
        return pd.DataFrame()

    rows = []
    for name, g in df.groupby("description_norm"):
        if len(g) < 3:
            continue
        # Drop outliers before measuring the amount: a one-off bonus should not
        # define a salary. IQR clip on absolute amount.
        amts = g["amount_cents"].abs()
        q1, q3 = amts.quantile(0.25), amts.quantile(0.75)
        core = g[amts.between(q1 - 1.5 * (q3 - q1), q3 + 1.5 * (q3 - q1))]
        if len(core) < 3:
            core = g

        cadence, regularity = detect_cadence(list(core["post_date"]))
        median = int(core["amount_cents"].abs().median())
        std_raw = core["amount_cents"].abs().std()
        std = 0.0 if pd.isna(std_raw) else float(std_raw)
        cv = std / median if median else 1.0

        rows.append({
            "name": name,
            "cadence": cadence,
            "regularity": regularity,
            "median_cents": median,
            "monthly_equiv_cents": monthly_equivalent(median, cadence),
            "observations": len(core),
            "stability": round(max(0.0, 1 - cv), 3),
            "first_seen": core["post_date"].min(),
            "last_seen": core["post_date"].max(),
        })
    if not rows:
        return pd.DataFrame()
    return pd.DataFrame(rows).sort_values("monthly_equiv_cents", ascending=False)


# --------------------------------------------------------------- matrix A
def cashflow_matrix(txns: pd.DataFrame) -> pd.DataFrame:
    """Month x Category. Transfers excluded — they are not income or expense."""
    df = txns[txns["category_kind"] != "transfer"].copy()
    df["month"] = pd.to_datetime(df["post_date"]).dt.to_period("M").astype(str)
    pivot = df.pivot_table(index="month", columns="category_code",
                           values="amount_cents", aggfunc="sum", fill_value=0)
    pivot["net_cents"] = pivot.sum(axis=1)
    return pivot.sort_index()


# --------------------------------------------------------------- matrix B
def coverage_matrix(income: pd.DataFrame, debts: pd.DataFrame) -> pd.DataFrame:
    """Income source (rows) x Debt obligation (cols), allocated pro-rata by
    income share. Answers 'which income services which debt' — the view that
    makes a payoff conversation concrete."""
    if income.empty or debts.empty:
        return pd.DataFrame()

    total_income = income["monthly_equiv_cents"].sum()
    if total_income == 0:
        return pd.DataFrame()

    shares = (income["monthly_equiv_cents"] / total_income).to_numpy()
    m = pd.DataFrame(
        {
            d["name"]: (shares * d["monthly_equiv_cents"]).round().astype(int)
            for _, d in debts.iterrows()
        },
        index=income["name"].to_list(),
    )
    m["income_monthly"] = income["monthly_equiv_cents"].values
    m["allocated_to_debt"] = m.drop(columns="income_monthly").sum(axis=1)
    m["residual"] = m["income_monthly"] - m["allocated_to_debt"]
    return m


# --------------------------------------------------------------- scorecard
@dataclass
class Scorecard:
    gross_monthly_income_cents: int
    total_monthly_debt_cents: int
    dti: float
    front_end_dti: float
    utilization_overall: float | None
    utilization_max_card: float | None
    cards_over_30pct: int
    nsf_count_12mo: int
    late_fee_count_12mo: int
    months_verified: int
    income_stability: float


def scorecard(income: pd.DataFrame, debts: pd.DataFrame,
              txns: pd.DataFrame, cards: list[dict]) -> Scorecard:
    """cards: [{'name':..,'balance_cents':..,'credit_limit_cents':..}, ...]
    pulled from credit-card statement headers."""
    gross = int(income["monthly_equiv_cents"].sum()) if not income.empty else 0
    debt = int(debts["monthly_equiv_cents"].sum()) if not debts.empty else 0

    housing = 0
    if not debts.empty:
        housing = int(debts[debts["name"].str.contains(
            "MORTGAGE|RENT|HOA", case=False, na=False)]["monthly_equiv_cents"].sum())

    limited = [c for c in cards if c.get("credit_limit_cents")]
    total_bal = sum(abs(c["balance_cents"]) for c in limited)
    total_lim = sum(c["credit_limit_cents"] for c in limited)
    per_card = [abs(c["balance_cents"]) / c["credit_limit_cents"] for c in limited]

    cutoff = pd.Timestamp.today() - pd.DateOffset(months=12)
    recent = txns[pd.to_datetime(txns["post_date"]) >= cutoff]

    months = 0
    if not txns.empty:
        months = pd.to_datetime(txns["post_date"]).dt.to_period("M").nunique()

    return Scorecard(
        gross_monthly_income_cents=gross,
        total_monthly_debt_cents=debt,
        dti=round(debt / gross, 4) if gross else 0.0,
        front_end_dti=round(housing / gross, 4) if gross else 0.0,
        utilization_overall=round(total_bal / total_lim, 4) if total_lim else None,
        utilization_max_card=round(max(per_card), 4) if per_card else None,
        # 30% is the conventional threshold; every card above it is a
        # concrete, actionable paydown target.
        cards_over_30pct=sum(1 for u in per_card if u > 0.30),
        nsf_count_12mo=int((recent["category_code"] == "nsf_fee").sum()),
        late_fee_count_12mo=int((recent["category_code"] == "late_fee").sum()),
        months_verified=months,
        income_stability=round(float(income["stability"].mean()), 3) if not income.empty else 0.0,
    )


# --------------------------------------------------------------- payoff
def payoff_plan(cards: list[dict], extra_monthly_cents: int,
                method: str = "avalanche") -> list[dict]:
    """Avalanche (highest APR first) minimizes interest paid.
    Snowball (smallest balance first) pays more but has better completion rates.
    For utilization-driven score repair, neither is optimal — target the card
    closest to dropping below 30% first. That's 'utilization' below."""
    order = {
        "avalanche": lambda c: -c.get("apr_bps", 0),
        "snowball": lambda c: abs(c["balance_cents"]),
        "utilization": lambda c: abs(
            abs(c["balance_cents"]) - 0.29 * c.get("credit_limit_cents", 0)
        ) if c.get("credit_limit_cents") else 1e12,
    }[method]

    plan, budget = [], extra_monthly_cents
    for c in sorted(cards, key=order):
        target = c.get("credit_limit_cents")
        to_30 = max(0, abs(c["balance_cents"]) - int(0.29 * target)) if target else None
        apply = min(budget, abs(c["balance_cents"]))
        plan.append({
            "creditor": c["name"],
            "balance_cents": c["balance_cents"],
            "apr_bps": c.get("apr_bps"),
            "utilization": round(abs(c["balance_cents"]) / target, 4) if target else None,
            "cents_to_reach_29pct": to_30,
            "apply_extra_cents": apply,
        })
        budget -= apply
    return plan
