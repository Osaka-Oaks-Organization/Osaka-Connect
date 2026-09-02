"""SQLAlchemy engine + session helpers."""
from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.models import Base

engine = create_engine(settings.database_url, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, class_=Session)


def init_db() -> None:
    from app.auth import session as _auth  # noqa: F401
    from app.profile import models as _profile  # noqa: F401
    from app.insights import models as _insights  # noqa: F401
    from app.ledger import models as _ledger  # noqa: F401

    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
