"""
Sessions, passwords, and MFA. Zero cost, zero vendor.

Auth is where teams reach for a hosted service and start paying per monthly
active user. You don't need one here. Staff logins number in the dozens, you
need exactly one federation protocol (none), and the whole thing is ~200 lines
of well-trodden code:

    argon2id     password hashing        argon2-cffi, MIT
    TOTP         second factor           pyotp, MIT
    opaque token session                 stdlib secrets + Postgres

If you later need SSO for an enterprise client, the free OSS options are
Keycloak (Apache-2.0), Zitadel (Apache-2.0), or Ory Kratos (Apache-2.0). Don't
adopt one before a customer asks — each is a service to run and patch.

WHY TOTP AND NOT SMS
GLBA's Safeguards Rule requires MFA for anyone accessing customer information.
SMS costs money per message, and SIM-swap is the exact attack you'd expect
against a firm that holds SSNs. TOTP is free forever, works offline, and is
strictly stronger. Passkeys/WebAuthn are better still — `webauthn` (BSD-3) when
you want them.
"""
from __future__ import annotations

import datetime as dt
import enum
import hashlib
import logging
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from sqlalchemy import Boolean, DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, Session as DbSession, mapped_column

from app.models import Base
from app.profile.models import Role, User

log = logging.getLogger(__name__)

# OWASP-recommended argon2id parameters. Tune time_cost up, not down.
_ph = PasswordHasher(time_cost=3, memory_cost=64 * 1024, parallelism=4)

SESSION_TTL = dt.timedelta(hours=8)
MFA_GRACE = dt.timedelta(minutes=5)      # window to complete the second factor


class SessionState(str, enum.Enum):
    pending_mfa = "pending_mfa"   # password accepted, second factor outstanding
    active = "active"
    revoked = "revoked"


class AuthSession(Base):
    """Opaque server-side sessions, not JWTs.

    A JWT can't be revoked before it expires, which is wrong for a system where
    "revoke that specialist's access right now" is a real requirement — a
    departing employee, a lost laptop, a suspected compromise. Opaque tokens
    are a DB row you can delete. The lookup cost is one indexed query.

    Only the SHA-256 of the token is stored, so a database leak doesn't hand
    the attacker live sessions.
    """
    __tablename__ = "auth_sessions"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    token_sha256: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    state: Mapped[str] = mapped_column(String(20), default=SessionState.pending_mfa.value)

    ip_address: Mapped[str | None] = mapped_column(String(45))
    user_agent: Mapped[str | None] = mapped_column(String(500))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), index=True)
    last_seen_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))


class MfaSecret(Base):
    __tablename__ = "mfa_secrets"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True, index=True)
    # Encrypt this with the same envelope as profile PII — a TOTP seed is a
    # credential, and a leaked seeds table defeats your entire second factor.
    secret_encrypted: Mapped[str] = mapped_column(String(500))
    confirmed: Mapped[bool] = mapped_column(Boolean, default=False)
    last_used_step: Mapped[int | None] = mapped_column(String(20))  # replay guard
    recovery_hashes: Mapped[str | None] = mapped_column(String(2000))  # newline-joined


# ---------------------------------------------------------------- passwords
def hash_password(plain: str) -> str:
    if len(plain) < 12:
        raise ValueError("password must be at least 12 characters")
    return _ph.hash(plain)


def verify_password(stored_hash: str, plain: str) -> tuple[bool, str | None]:
    """Returns (ok, new_hash_if_params_changed). Rehashing on login is how you
    upgrade argon2 parameters over time without a password reset campaign."""
    try:
        _ph.verify(stored_hash, plain)
    except (VerifyMismatchError, InvalidHashError):
        return False, None
    return True, (_ph.hash(plain) if _ph.check_needs_rehash(stored_hash) else None)


# ---------------------------------------------------------------- TOTP
def provision_totp(email: str, issuer: str = "statement-engine") -> tuple[str, str]:
    """Returns (secret, otpauth_uri). Render the URI as a QR with `qrcode`
    (BSD) — no third-party enrolment service needed."""
    import pyotp
    secret = pyotp.random_base32()
    uri = pyotp.totp.TOTP(secret).provisioning_uri(name=email, issuer_name=issuer)
    return secret, uri


def verify_totp(secret: str, code: str, last_step: str | None = None) -> tuple[bool, str]:
    """valid_window=1 tolerates ~30s of clock drift.

    The step check is a replay guard: without it, an attacker who shoulder-surfs
    or intercepts a code can reuse it for the remainder of its 30-second window.
    Store the returned step and reject any code from a step already used.
    """
    import pyotp
    totp = pyotp.TOTP(secret)
    step = str(int(dt.datetime.now(dt.timezone.utc).timestamp()) // 30)
    if last_step is not None and step == last_step:
        return False, step
    return totp.verify(code, valid_window=1), step


def generate_recovery_codes(n: int = 10) -> tuple[list[str], str]:
    """Plaintext shown once; only hashes stored."""
    codes = [f"{secrets.token_hex(2)}-{secrets.token_hex(2)}-{secrets.token_hex(2)}"
             for _ in range(n)]
    hashes = "\n".join(hashlib.sha256(c.encode()).hexdigest() for c in codes)
    return codes, hashes


# ---------------------------------------------------------------- sessions
def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def begin_session(db: DbSession, user: User, ip: str | None = None,
                  user_agent: str | None = None) -> tuple[str, AuthSession]:
    """Called AFTER a correct password. The session starts in pending_mfa and
    cannot authorize anything until the second factor lands."""
    token = secrets.token_urlsafe(32)
    now = dt.datetime.now(dt.timezone.utc)
    s = AuthSession(
        user_id=user.id, token_sha256=_hash_token(token),
        state=SessionState.pending_mfa.value, ip_address=ip, user_agent=user_agent,
        expires_at=now + (MFA_GRACE if user.mfa_enrolled else SESSION_TTL),
    )
    if not user.mfa_enrolled:
        # Roles that can decrypt PII must enrol. Others get a usable session
        # so they can log in and complete enrolment.
        from app.profile.service import PII_READERS
        if user.role in PII_READERS:
            s.state = SessionState.pending_mfa.value
        else:
            s.state = SessionState.active.value
    db.add(s)
    db.flush()
    return token, s


def complete_mfa(db: DbSession, session: AuthSession) -> AuthSession:
    session.state = SessionState.active.value
    session.expires_at = dt.datetime.now(dt.timezone.utc) + SESSION_TTL
    db.flush()
    return session


def resolve_actor(db: DbSession, token: str, ip: str | None = None,
                  request_id: str | None = None):
    """Token -> Actor, or None. The single choke point where a request becomes
    an authenticated identity.

    A session in pending_mfa resolves to None, so an unfinished second factor
    can't reach anything — including reveal_pii(), which is the point.
    """
    from app.profile.service import PII_READERS, Actor

    s = db.query(AuthSession).filter(
        AuthSession.token_sha256 == _hash_token(token)).one_or_none()
    now = dt.datetime.now(dt.timezone.utc)

    if not s or s.state != SessionState.active.value or s.expires_at <= now:
        return None

    user = db.get(User, s.user_id)
    if not user or not user.is_active:
        return None
    if user.role in PII_READERS and not user.mfa_enrolled:
        log.warning("user %s holds a PII role without MFA; denying", user.id)
        return None

    s.last_seen_at = now
    return Actor(user_id=user.id, organization_id=user.organization_id,
                 role=Role(user.role), ip_address=ip, request_id=request_id)


def revoke_session(db: DbSession, token: str) -> None:
    s = db.query(AuthSession).filter(
        AuthSession.token_sha256 == _hash_token(token)).one_or_none()
    if s:
        s.state = SessionState.revoked.value
        s.revoked_at = dt.datetime.now(dt.timezone.utc)


def revoke_all_for_user(db: DbSession, user_id: int) -> int:
    """Kill every live session for a user. Offboarding, lost device, suspected
    compromise. This is the operation a JWT cannot give you."""
    now = dt.datetime.now(dt.timezone.utc)
    return (db.query(AuthSession)
              .filter(AuthSession.user_id == user_id,
                      AuthSession.state == SessionState.active.value)
              .update({"state": SessionState.revoked.value, "revoked_at": now}))
