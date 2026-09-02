"""Atomic free-tier reservation. Zero rows from the SQL function means refuse."""
from __future__ import annotations

from sqlalchemy import text
from sqlalchemy.orm import Session


def reserve_quota(db: Session | None, provider: str, units: int) -> bool:
    """True if the rung may run. Commit on success so a later crash cannot un-spend Adobe pages."""
    if db is None or units <= 0:
        return True
    used = db.execute(
        text("SELECT reserve_provider_quota(:provider, :units)"),
        {"provider": provider, "units": units},
    ).scalar()
    if used is None:
        return False
    db.commit()
    return True
