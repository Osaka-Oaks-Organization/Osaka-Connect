"""
Profile domain model.

TENANCY — the distinction most people get wrong here:

    Organization   the credit repair firm / your tenant
      └─ User      someone who LOGS IN (staff, or the consumer themselves)
           └─ Profile ── 1:1 ── Entity   the person the matrix is ABOUT

A staff specialist is a User with no Profile. A consumer may be a Profile with
no User (managed on their behalf) or both (self-serve). Collapsing User and
Profile into one table forces you to give every consumer a login and makes
"specialist Dana pulled up client Marcus's SSN" unrepresentable — which is
exactly the event you most need in the audit log.

Entity already exists in app/models.py and owns the financial side. Profile
attaches the identity side to it and holds nothing financial.
"""
from __future__ import annotations

import datetime as dt
import enum

from sqlalchemy import (
    JSON, Boolean, Date, DateTime, Enum, ForeignKey, Index, Integer, String,
    Text, UniqueConstraint, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models import Base


class Role(str, enum.Enum):
    owner = "owner"            # billing, key rotation, user management
    specialist = "specialist"  # works files, sends letters, reads PII with purpose
    analyst = "analyst"        # aggregates only — never decrypts
    consumer = "consumer"      # sees only their own profile
    service = "service"        # background workers; no PII decrypt


class Purpose(str, enum.Enum):
    """Every PII decrypt must name one. Modelled on FCRA's permissible-purpose
    idea: not 'may this user read data' but 'why, right now, for this record'.
    A stated purpose turns the audit log from a list of reads into something
    you can actually review."""
    dispute_preparation = "dispute_preparation"
    identity_verification = "identity_verification"
    consumer_request = "consumer_request"       # they asked for their own file
    support_ticket = "support_ticket"
    legal_hold = "legal_hold"


class ConsentType(str, enum.Enum):
    croa_disclosure = "croa_disclosure"       # 15 USC 1679c, before any contract
    service_contract = "service_contract"     # 15 USC 1679d
    cancellation_notice = "cancellation_notice"  # 15 USC 1679e, 3 business days
    limited_poa = "limited_poa"               # authority to correspond with bureaus
    cloud_processing = "cloud_processing"     # may documents leave our network
    esign = "esign"
    revocation = "revocation"


class Organization(Base):
    __tablename__ = "organizations"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    # CROA/state licensing lives here — several states require a bond number
    # on file before you may operate.
    state_license_no: Mapped[str | None] = mapped_column(String(80))
    surety_bond_no: Mapped[str | None] = mapped_column(String(80))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    organization_id: Mapped[int] = mapped_column(ForeignKey("organizations.id"), index=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str | None] = mapped_column(String(255))  # argon2id
    role: Mapped[Role] = mapped_column(Enum(Role), default=Role.specialist)
    mfa_enrolled: Mapped[bool] = mapped_column(Boolean, default=False)
    # GLBA Safeguards requires MFA for anyone accessing customer information.
    # Enforce at the session layer, not just as a flag.
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_login_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Profile(Base):
    """Identity of the person a file is about.

    Field sensitivity is split deliberately:
      plaintext  — needed on nearly every screen, low harm alone (name, last4)
      encrypted  — needed rarely, catastrophic in bulk (full SSN, full DOB)
      blind index— searchable without storing plaintext
    """
    __tablename__ = "profiles"
    id: Mapped[int] = mapped_column(primary_key=True)
    organization_id: Mapped[int] = mapped_column(ForeignKey("organizations.id"), index=True)
    entity_id: Mapped[int] = mapped_column(ForeignKey("entities.id"), unique=True, index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), unique=True)

    # --- plaintext: displayed constantly, little marginal harm ---
    first_name: Mapped[str] = mapped_column(String(100))
    middle_name: Mapped[str | None] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    suffix: Mapped[str | None] = mapped_column(String(20))
    preferred_name: Mapped[str | None] = mapped_column(String(100))
    ssn_last4: Mapped[str | None] = mapped_column(String(4))   # what letters actually use
    dob_year: Mapped[int | None] = mapped_column(Integer)      # enough for file matching
    email: Mapped[str | None] = mapped_column(String(320))
    phone: Mapped[str | None] = mapped_column(String(32))

    # --- envelope-encrypted ---
    dek_wrapped: Mapped[str] = mapped_column(Text)
    ssn_encrypted: Mapped[str | None] = mapped_column(Text)
    dob_encrypted: Mapped[str | None] = mapped_column(Text)

    # --- blind indexes: equality search, no plaintext ---
    ssn_index: Mapped[str | None] = mapped_column(String(64), index=True)
    dob_index: Mapped[str | None] = mapped_column(String(64))
    email_index: Mapped[str | None] = mapped_column(String(64), index=True)

    key_version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), onupdate=func.now())

    addresses: Mapped[list["Address"]] = relationship(back_populates="profile")
    consents: Mapped[list["Consent"]] = relationship(back_populates="profile")

    __table_args__ = (
        # Same SSN twice in one org is a merge candidate, not a new client.
        UniqueConstraint("organization_id", "ssn_index", name="uq_profile_ssn"),
        Index("ix_profile_name", "organization_id", "last_name", "first_name"),
    )

    @property
    def display_name(self) -> str:
        return self.preferred_name or f"{self.first_name} {self.last_name}"


class Address(Base):
    """Address HISTORY, not a single current address.

    Bureaus match a consumer to a file partly on previous addresses, and a
    dispute filed under an address the bureau doesn't associate with the file
    comes back unverified for reasons that look like nothing to do with
    addresses. Two years of history is the usual ask; keep more.
    """
    __tablename__ = "addresses"
    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"), index=True)

    line1: Mapped[str] = mapped_column(String(200))
    line2: Mapped[str | None] = mapped_column(String(200))
    city: Mapped[str] = mapped_column(String(120))
    state: Mapped[str] = mapped_column(String(2))
    postal_code: Mapped[str] = mapped_column(String(12))
    country: Mapped[str] = mapped_column(String(2), default="US")

    is_current: Mapped[bool] = mapped_column(Boolean, default=False)
    resided_from: Mapped[dt.date | None] = mapped_column(Date)
    resided_to: Mapped[dt.date | None] = mapped_column(Date)
    # USPS CASS / a validation service. An unverified address on a dispute is a
    # common and entirely avoidable rejection.
    verified_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))

    profile: Mapped["Profile"] = relationship(back_populates="addresses")

    @property
    def one_line(self) -> str:
        parts = [self.line1, self.line2, f"{self.city}, {self.state} {self.postal_code}"]
        return ", ".join(p for p in parts if p)


class IdentityDocument(Base):
    """Government ID and proof of address. Every bureau dispute needs both, so
    this isn't optional paperwork — it's a letter prerequisite.

    Stored as encrypted blobs with an expiry. Do NOT keep these past their
    purpose: a folder of driver's licence scans is the single most attractive
    thing in your infrastructure.
    """
    __tablename__ = "identity_documents"
    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"), index=True)
    kind: Mapped[str] = mapped_column(String(40))     # drivers_license|passport|utility_bill|ssn_card
    storage_uri: Mapped[str] = mapped_column(String(1000))
    sha256: Mapped[str] = mapped_column(String(64))
    issued_on: Mapped[dt.date | None] = mapped_column(Date)
    expires_on: Mapped[dt.date | None] = mapped_column(Date)
    purge_after: Mapped[dt.date | None] = mapped_column(Date, index=True)
    uploaded_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Consent(Base):
    """Append-only consent events. Never a boolean column on Profile.

    A boolean tells you the current state and nothing else. CROA requires a
    written disclosure before any contract (1679c), a contract with specific
    terms (1679d), and a 3-business-day cancellation right (1679e) — if any of
    that is ever questioned you need to show WHAT was agreed, WHEN, and what
    the document said. That's an event log with the document hash, not a flag.

    Revocation is a new row, not an update.
    """
    __tablename__ = "consents"
    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"), index=True)
    consent_type: Mapped[ConsentType] = mapped_column(Enum(ConsentType), index=True)
    granted: Mapped[bool] = mapped_column(Boolean)

    document_version: Mapped[str] = mapped_column(String(40))
    document_sha256: Mapped[str] = mapped_column(String(64))  # exactly what they signed
    signed_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    ip_address: Mapped[str | None] = mapped_column(String(45))
    user_agent: Mapped[str | None] = mapped_column(String(500))
    # 1679e: cancellation runs 3 business days from signing. Compute and store
    # it — don't recompute later from a signing date and a guess at holidays.
    cancellable_until: Mapped[dt.date | None] = mapped_column(Date)
    effective_until: Mapped[dt.date | None] = mapped_column(Date)

    profile: Mapped["Profile"] = relationship(back_populates="consents")


class Preference(Base):
    """Non-sensitive settings. Kept in a separate table so the profile row
    itself can stay locked down and rarely read."""
    __tablename__ = "preferences"
    id: Mapped[int] = mapped_column(primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("profiles.id"), unique=True, index=True)

    # Phase 1's per-document consent flag belongs here as a durable default.
    allow_cloud_processing: Mapped[bool] = mapped_column(Boolean, default=False)
    preferred_dispute_route: Mapped[str] = mapped_column(String(20), default="both")
    payoff_strategy: Mapped[str] = mapped_column(String(20), default="utilization")
    notify_email: Mapped[bool] = mapped_column(Boolean, default=True)
    notify_sms: Mapped[bool] = mapped_column(Boolean, default=False)
    locale: Mapped[str] = mapped_column(String(10), default="en-US")
    timezone: Mapped[str] = mapped_column(String(40), default="America/Chicago")
    dashboard_layout: Mapped[dict | None] = mapped_column(JSON)


class AuditEvent(Base):
    """Append-only. No update path, no delete path.

    Log the ACT of reading PII, never the value. If a specialist decrypts an
    SSN, this row says who, when, which profile, and why — and the SSN itself
    appears nowhere in it. An audit log that contains the data it's protecting
    is a second copy of the breach.
    """
    __tablename__ = "audit_events"
    id: Mapped[int] = mapped_column(primary_key=True)
    organization_id: Mapped[int] = mapped_column(ForeignKey("organizations.id"), index=True)
    actor_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), index=True)
    profile_id: Mapped[int | None] = mapped_column(ForeignKey("profiles.id"), index=True)

    action: Mapped[str] = mapped_column(String(60), index=True)   # pii.decrypt, profile.update...
    field: Mapped[str | None] = mapped_column(String(60))
    purpose: Mapped[Purpose | None] = mapped_column(Enum(Purpose))
    justification: Mapped[str | None] = mapped_column(String(500))
    succeeded: Mapped[bool] = mapped_column(Boolean, default=True)

    ip_address: Mapped[str | None] = mapped_column(String(45))
    request_id: Mapped[str | None] = mapped_column(String(64), index=True)
    occurred_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True)

    __table_args__ = (Index("ix_audit_profile_time", "profile_id", "occurred_at"),)
