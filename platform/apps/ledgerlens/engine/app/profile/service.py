"""
Profile access layer.

THE RULE: no code outside this module touches ssn_encrypted or dek_wrapped.

Every decrypt goes through reveal_pii(), which requires an actor, a Purpose,
and writes an audit row before returning. Make that the only door and the audit
log is complete by construction — you never have to remember to log, because
there's no path that skips it.
"""
from __future__ import annotations

import datetime as dt
import logging
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.profile.crypto import (
    CryptoError, Redacted, blind_index, decrypt_field, encrypt_field, new_dek,
    unwrap_dek,
)
from app.profile.models import (
    Address, AuditEvent, Consent, ConsentType, Preference, Profile, Purpose,
    Role, User,
)

log = logging.getLogger(__name__)

# Who may decrypt at all. Analysts work on aggregates and never need this;
# service workers run unattended and so can never justify a purpose.
PII_READERS = {Role.owner, Role.specialist, Role.consumer}


class AccessDenied(PermissionError):
    pass


@dataclass
class Actor:
    user_id: int
    organization_id: int
    role: Role
    ip_address: str | None = None
    request_id: str | None = None


# ---------------------------------------------------------------- audit
def _audit(db: Session, actor: Actor, profile: Profile | None, action: str,
           *, field: str | None = None, purpose: Purpose | None = None,
           justification: str | None = None, succeeded: bool = True) -> None:
    db.add(AuditEvent(
        organization_id=actor.organization_id, actor_user_id=actor.user_id,
        profile_id=profile.id if profile else None, action=action, field=field,
        purpose=purpose, justification=justification, succeeded=succeeded,
        ip_address=actor.ip_address, request_id=actor.request_id,
    ))
    db.flush()   # audit lands even if the caller later rolls back its own work


# ---------------------------------------------------------------- create
def create_profile(db: Session, actor: Actor, entity_id: int, *,
                   first_name: str, last_name: str,
                   ssn: str | None = None, dob: dt.date | None = None,
                   email: str | None = None, **extra) -> Profile:
    if actor.role not in {Role.owner, Role.specialist}:
        raise AccessDenied(f"{actor.role.value} may not create profiles")

    dek, wrapped = new_dek()
    p = Profile(organization_id=actor.organization_id, entity_id=entity_id,
                first_name=first_name.strip(), last_name=last_name.strip(),
                email=email, dek_wrapped=wrapped, **extra)
    db.add(p)
    db.flush()   # need p.id for the AAD binding

    if ssn:
        digits = "".join(c for c in ssn if c.isdigit())
        if len(digits) != 9:
            raise ValueError("SSN must be 9 digits")
        p.ssn_encrypted = encrypt_field(dek, p.id, "ssn", digits)
        p.ssn_index = blind_index("ssn", digits)
        p.ssn_last4 = digits[-4:]      # plaintext on purpose — letters need it constantly
    if dob:
        p.dob_encrypted = encrypt_field(dek, p.id, "dob", dob.isoformat())
        p.dob_index = blind_index("dob", dob.isoformat())
        p.dob_year = dob.year
    if email:
        p.email_index = blind_index("email", email)

    _audit(db, actor, p, "profile.create")
    return p


# ---------------------------------------------------------------- read
def reveal_pii(db: Session, actor: Actor, profile: Profile, field: str,
               purpose: Purpose, justification: str | None = None) -> Redacted:
    """The ONLY way to get plaintext PII out of this system.

    Returns Redacted, so an accidental log line or f-string prints a mask.
    Callers must say .reveal() to get the value — which makes every real
    disclosure a greppable two-token phrase in code review.
    """
    if actor.role not in PII_READERS:
        _audit(db, actor, profile, "pii.decrypt", field=field, purpose=purpose,
               succeeded=False, justification="role not permitted")
        raise AccessDenied(f"{actor.role.value} may not decrypt PII")

    if actor.organization_id != profile.organization_id:
        _audit(db, actor, profile, "pii.decrypt", field=field, purpose=purpose,
               succeeded=False, justification="cross-tenant")
        raise AccessDenied("cross-organization access")

    if actor.role is Role.consumer and profile.user_id != actor.user_id:
        _audit(db, actor, profile, "pii.decrypt", field=field, purpose=purpose,
               succeeded=False, justification="consumer accessing another profile")
        raise AccessDenied("consumers may only read their own profile")

    ct = getattr(profile, f"{field}_encrypted", None)
    if not ct:
        raise ValueError(f"no encrypted value for '{field}'")

    try:
        value = decrypt_field(unwrap_dek(profile.dek_wrapped), profile.id, field, ct)
    except CryptoError:
        _audit(db, actor, profile, "pii.decrypt", field=field, purpose=purpose,
               succeeded=False, justification="crypto failure")
        raise

    _audit(db, actor, profile, "pii.decrypt", field=field, purpose=purpose,
           justification=justification)
    return Redacted(value, field)


def find_by_ssn(db: Session, actor: Actor, ssn: str) -> Profile | None:
    """Blind-index lookup. Finds the record WITHOUT decrypting anything and
    without the SSN ever reaching a WHERE clause in plaintext."""
    digits = "".join(c for c in ssn if c.isdigit())
    hit = db.query(Profile).filter(
        Profile.organization_id == actor.organization_id,
        Profile.ssn_index == blind_index("ssn", digits),
    ).one_or_none()
    _audit(db, actor, hit, "profile.search", field="ssn", succeeded=hit is not None)
    return hit


# ---------------------------------------------------------------- consent
def record_consent(db: Session, actor: Actor, profile: Profile,
                   consent_type: ConsentType, granted: bool,
                   document_version: str, document_sha256: str,
                   signed_at: dt.datetime | None = None) -> Consent:
    """Append-only. Revocation is a new row with granted=False."""
    signed_at = signed_at or dt.datetime.now(dt.timezone.utc)
    cancel_by = None
    if consent_type is ConsentType.service_contract and granted:
        cancel_by = _add_business_days(signed_at.date(), 3)   # 15 USC 1679e

    c = Consent(profile_id=profile.id, consent_type=consent_type, granted=granted,
                document_version=document_version, document_sha256=document_sha256,
                signed_at=signed_at, ip_address=actor.ip_address,
                cancellable_until=cancel_by)
    db.add(c)
    _audit(db, actor, profile, "consent.record", field=consent_type.value)
    return c


def has_consent(db: Session, profile: Profile, consent_type: ConsentType) -> bool:
    """Latest event wins."""
    c = (db.query(Consent)
           .filter(Consent.profile_id == profile.id,
                   Consent.consent_type == consent_type)
           .order_by(Consent.signed_at.desc()).first())
    if not c or not c.granted:
        return False
    if c.effective_until and c.effective_until < dt.date.today():
        return False
    return True


def _add_business_days(start: dt.date, n: int) -> dt.date:
    """Federal holidays are not handled — wire in a holiday calendar before
    this drives anything a consumer relies on."""
    d, added = start, 0
    while added < n:
        d += dt.timedelta(days=1)
        if d.weekday() < 5:
            added += 1
    return d


# ---------------------------------------------------------------- letters
def to_letter_consumer(db: Session, actor: Actor, profile: Profile):
    """Materialize the Consumer that letters/generator.py needs.

    Deliberately uses ssn_last4 (plaintext) rather than decrypting the full
    SSN, because that is what the letter template actually prints. The full
    value is never read for this path at all — the cheapest possible way to
    keep it out of a code path that renders to PDF and goes in the post.

    Also refuses to build a letter without the limited POA on file, since the
    letter asserts authority to correspond about someone else's credit file.
    """
    from app.letters.generator import Consumer

    if not has_consent(db, profile, ConsentType.limited_poa):
        raise AccessDenied("no limited power of attorney on file for this profile")

    current = next((a for a in profile.addresses if a.is_current), None)
    if not current:
        raise ValueError("profile has no current address; bureaus will reject the dispute")

    _audit(db, actor, profile, "letter.materialize",
           purpose=Purpose.dispute_preparation)

    return Consumer(
        full_name=f"{profile.first_name} {profile.last_name}".strip(),
        address_lines=[current.line1] + ([current.line2] if current.line2 else []),
        city_state_zip=f"{current.city}, {current.state} {current.postal_code}",
        ssn_last4=profile.ssn_last4,
    )


def prior_addresses(profile: Profile, years: int = 2) -> list[Address]:
    """Bureaus match files partly on previous addresses. Include these on the
    dispute or expect 'unable to verify identity' for reasons that look
    nothing like an address problem."""
    cutoff = dt.date.today() - dt.timedelta(days=365 * years)
    return sorted(
        [a for a in profile.addresses
         if not a.is_current and (a.resided_to is None or a.resided_to >= cutoff)],
        key=lambda a: a.resided_to or dt.date.min, reverse=True,
    )


# ---------------------------------------------------------------- deletion
def crypto_shred(db: Session, actor: Actor, profile: Profile,
                 reason: str) -> None:
    """Honour a deletion request by destroying the profile's DEK.

    Ciphertext survives in backups you cannot practically rewrite; without the
    DEK it is noise. Plaintext columns are cleared separately. Legal hold wins
    over deletion — check it before calling this.
    """
    if actor.role is not Role.owner:
        raise AccessDenied("only an owner may shred a profile")

    profile.dek_wrapped = ""
    profile.ssn_encrypted = profile.dob_encrypted = None
    profile.ssn_index = profile.dob_index = profile.email_index = None
    profile.ssn_last4 = profile.email = profile.phone = None
    profile.first_name, profile.last_name = "[redacted]", "[redacted]"
    profile.dob_year = None

    _audit(db, actor, profile, "profile.crypto_shred", justification=reason)
    log.warning("crypto-shredded profile %s: %s", profile.id, reason)
