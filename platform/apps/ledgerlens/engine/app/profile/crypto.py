"""
Field-level encryption for profile PII.

Disk encryption is not enough here. A stolen backup, a misconfigured replica, a
SELECT * in a support tool, or a compromised app-server all defeat encryption
at rest. The threat you're defending against is an attacker who already has
valid database access.

ENVELOPE ENCRYPTION
    master key (KMS / env in dev)
      └─ wraps a per-profile DEK          <- rotate one profile without touching others
           └─ encrypts individual fields   <- AES-256-GCM, authenticated

AAD BINDING
Every ciphertext is bound to (profile_id, field_name) as additional
authenticated data. Move a ciphertext from one row or column to another and
decryption fails rather than silently returning someone else's SSN. Without
this, a DB-write attacker can swap ciphertexts between rows and the app never
notices — GCM proves the bytes are intact, not that they belong here.

BLIND INDEX
You still need to answer "do we already have this SSN on file?" You cannot
search AES-GCM ciphertext — it's randomized, the same input encrypts
differently every time. So compute HMAC-SHA256(index_key, normalized_value)
and index that. Equality lookup and duplicate detection, without storing the
plaintext or a crackable bare hash. The index key must be SEPARATE from the
encryption key and must never be in the same secret store entry — an attacker
with the index key alone can only confirm guesses, not decrypt.

A 9-digit SSN has ~10^9 possibilities; a bare SHA-256 of one is brute-forced
in seconds. The keyed HMAC is what makes this safe, not the hash.
"""
from __future__ import annotations

import base64
import hmac
import os
import re
from dataclasses import dataclass
from hashlib import sha256

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

DEK_BYTES = 32
NONCE_BYTES = 12


class CryptoError(Exception):
    pass


# --------------------------------------------------------------- key access
def _master_key() -> bytes:
    """Dev: PROFILE_MASTER_KEY (base64, 32 bytes). Production: replace this
    function body with a KMS Decrypt call — AWS KMS, GCP KMS, or Vault transit.
    The point of the envelope is that only THIS function ever touches the
    master key, so swapping it out is a one-function change."""
    raw = os.environ.get("PROFILE_MASTER_KEY")
    if not raw:
        raise CryptoError("PROFILE_MASTER_KEY not set")
    key = base64.b64decode(raw)
    if len(key) != DEK_BYTES:
        raise CryptoError("master key must be 32 bytes, base64-encoded")
    return key


def _index_key() -> bytes:
    """MUST be a different secret than the master key, stored separately."""
    raw = os.environ.get("PROFILE_INDEX_KEY")
    if not raw:
        raise CryptoError("PROFILE_INDEX_KEY not set")
    return base64.b64decode(raw)


# --------------------------------------------------------------- DEK
def new_dek() -> tuple[bytes, str]:
    """Returns (plaintext_dek, wrapped_dek_b64). Store only the wrapped form."""
    dek = os.urandom(DEK_BYTES)
    return dek, wrap_dek(dek)


def wrap_dek(dek: bytes) -> str:
    aes = AESGCM(_master_key())
    nonce = os.urandom(NONCE_BYTES)
    return base64.b64encode(nonce + aes.encrypt(nonce, dek, b"dek")).decode()


def unwrap_dek(wrapped_b64: str) -> bytes:
    blob = base64.b64decode(wrapped_b64)
    aes = AESGCM(_master_key())
    try:
        return aes.decrypt(blob[:NONCE_BYTES], blob[NONCE_BYTES:], b"dek")
    except Exception as e:
        raise CryptoError(f"DEK unwrap failed: {e}") from e


# --------------------------------------------------------------- fields
def _aad(profile_id: int, field: str) -> bytes:
    return f"profile:{profile_id}:field:{field}".encode()


def encrypt_field(dek: bytes, profile_id: int, field: str, plaintext: str) -> str:
    if plaintext is None:
        raise CryptoError("refusing to encrypt None")
    aes = AESGCM(dek)
    nonce = os.urandom(NONCE_BYTES)
    ct = aes.encrypt(nonce, plaintext.encode(), _aad(profile_id, field))
    return base64.b64encode(nonce + ct).decode()


def decrypt_field(dek: bytes, profile_id: int, field: str, ciphertext_b64: str) -> str:
    blob = base64.b64decode(ciphertext_b64)
    aes = AESGCM(dek)
    try:
        return aes.decrypt(blob[:NONCE_BYTES], blob[NONCE_BYTES:],
                           _aad(profile_id, field)).decode()
    except Exception as e:
        # Reaching here on data you wrote yourself means either key rotation
        # went wrong or a ciphertext was moved between rows. Both are incidents.
        raise CryptoError(f"decrypt failed for {field} on profile {profile_id}: {e}") from e


# --------------------------------------------------------------- blind index
_NORMALIZERS = {
    "ssn": lambda v: re.sub(r"\D", "", v),
    "dob": lambda v: re.sub(r"\D", "", v),
    "email": lambda v: v.strip().lower(),
    "phone": lambda v: re.sub(r"\D", "", v)[-10:],
}


def blind_index(field: str, value: str) -> str:
    """Deterministic, keyed. Enables equality search and duplicate detection.

    Normalize first or you get three different indexes for 123-45-6789,
    123456789, and ' 123 45 6789 '.
    """
    norm = _NORMALIZERS.get(field, lambda v: v.strip().lower())(value or "")
    if not norm:
        raise CryptoError(f"cannot index empty {field}")
    return hmac.new(_index_key(), f"{field}:{norm}".encode(), sha256).hexdigest()


# --------------------------------------------------------------- redaction
def mask_ssn(ssn: str) -> str:
    digits = re.sub(r"\D", "", ssn or "")
    return f"•••-••-{digits[-4:]}" if len(digits) >= 4 else "•••-••-••••"


@dataclass(frozen=True)
class Redacted:
    """Wrapper that makes accidental logging of PII loud instead of silent.

    Return this from anything that isn't an explicit, audited decrypt. If it
    ends up in a log line, an f-string, or a stack trace, you get the mask —
    not the value. The .reveal() call is the thing you grep for in review.
    """
    _value: str
    field: str

    def __str__(self) -> str:
        return mask_ssn(self._value) if self.field == "ssn" else "«redacted»"

    __repr__ = __str__

    def reveal(self) -> str:
        return self._value


# --------------------------------------------------------------- rotation
def rotate_profile_dek(old_wrapped: str, profile_id: int,
                       fields: dict[str, str]) -> tuple[str, dict[str, str]]:
    """Re-encrypt one profile's fields under a fresh DEK.

    Per-profile DEKs mean rotation is incremental — you can rotate the 40
    profiles a departing employee touched without a full-table rewrite, and a
    consumer exercising a deletion right can have their DEK destroyed, which
    renders their ciphertext unrecoverable without touching anyone else's data.
    Crypto-shredding is often the only practical way to honour deletion when
    the ciphertext also lives in six weeks of backups.
    """
    old_dek = unwrap_dek(old_wrapped)
    plain = {f: decrypt_field(old_dek, profile_id, f, ct) for f, ct in fields.items()}
    new_dek_bytes, new_wrapped = new_dek()
    return new_wrapped, {
        f: encrypt_field(new_dek_bytes, profile_id, f, v) for f, v in plain.items()
    }
