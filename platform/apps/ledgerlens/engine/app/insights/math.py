"""Integer-cents arithmetic for stage 10. No floats."""
from __future__ import annotations

import datetime as dt
import math
import re
from typing import Any

PLACEHOLDER = re.compile(r"\{(\w+)\}")


class TemplateFactsError(ValueError):
    """A template placeholder has no matching facts key — refuse rather than garble."""


def percentile_disc_50(values: list[int]) -> int | None:
    """PostgreSQL percentile_disc(0.5) WITHIN GROUP — integer, no interpolation."""
    if not values:
        return None
    ordered = sorted(values)
    idx = max(0, math.ceil(0.5 * len(ordered)) - 1)
    return ordered[idx]


def required_monthly_cents(
    target_cents: int,
    saved_cents: int,
    months_remaining: int | None,
) -> int | None:
    """Ceiling division: (remaining + months - 1) / months. None if not projectable."""
    if months_remaining is None or months_remaining <= 0:
        return None
    remaining = max(target_cents - saved_cents, 0)
    return (remaining + months_remaining - 1) // months_remaining


def months_remaining(today: dt.date, target: dt.date) -> int:
    months = (target.year - today.year) * 12 + (target.month - today.month)
    if target.day < today.day:
        months -= 1
    return months


def runway_months_label(liquid_cents: int, outflow_cents: int) -> str:
    """Display-only ratio. Ship both cents; format here with integer division."""
    if outflow_cents <= 0:
        return "—"
    whole = liquid_cents // outflow_cents
    frac = ((liquid_cents % outflow_cents) * 100) // outflow_cents
    return f"{whole}.{frac:02d}"


def template_placeholders(template: str) -> set[str]:
    return set(PLACEHOLDER.findall(template))


def render_template(template: str, facts: dict[str, Any]) -> str:
    keys = template_placeholders(template)
    missing = sorted(keys - set(facts))
    if missing:
        raise TemplateFactsError(
            f"template placeholders missing from facts: {missing}"
        )
    return template.format(**{k: facts[k] for k in keys})


def transition_goal_status(
    *,
    saved_cents: int,
    target_cents: int,
    target_date: dt.date,
    today: dt.date,
) -> str:
    if saved_cents >= target_cents:
        return "met"
    if target_date < today:
        return "abandoned"
    return "active"
