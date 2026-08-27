"""
Key provider. Closes the gap left in crypto.py, where _master_key() read a raw
key from the environment and the comment said "replace with a KMS call."

An env-var master key means the key sits in your process memory, your shell
history, your CI logs, and every `docker inspect`. It's fine for dev and
nowhere near good enough for SSNs in production. But AWS KMS bills $1/month per
key plus request charges, so "use KMS" isn't a free answer.

The free answer is OPENBAO TRANSIT.

OpenBao is the Linux Foundation fork of HashiCorp Vault, MPL-2.0, created after
Vault moved to the BUSL 1.1 source-available licence in 2023. Its transit
engine is encryption-as-a-service: you send it a DEK, it returns a wrapped one,
and the master key never leaves the OpenBao process. That is precisely the
envelope pattern crypto.py already implements — so this is a drop-in, and it
costs nothing but a container.

    provider          cost        master key lives      use
    ----------------  ----------  --------------------  ------------------
    env               free        your app's memory     dev only
    openbao           free        OpenBao process       DEFAULT
    aws_kms           $1/key/mo   AWS HSM               if already on AWS

Swap providers with KMS_PROVIDER in .env. crypto.py calls only get_provider().
"""
from __future__ import annotations

import base64
import functools
import os
from typing import Protocol

import requests


class KeyProvider(Protocol):
    def wrap(self, dek: bytes) -> str: ...
    def unwrap(self, wrapped: str) -> bytes: ...


# ------------------------------------------------------------------ dev
class EnvProvider:
    """Local dev only. Refuses to run when APP_ENV=production so nobody ships
    it by leaving a default in place."""

    def __init__(self) -> None:
        if os.getenv("APP_ENV") == "production":
            raise RuntimeError(
                "EnvProvider is dev-only. Set KMS_PROVIDER=openbao in production.")
        raw = os.environ["PROFILE_MASTER_KEY"]
        self._key = base64.b64decode(raw)
        if len(self._key) != 32:
            raise ValueError("PROFILE_MASTER_KEY must be 32 bytes, base64")

    def wrap(self, dek: bytes) -> str:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
        nonce = os.urandom(12)
        return base64.b64encode(
            nonce + AESGCM(self._key).encrypt(nonce, dek, b"dek")).decode()

    def unwrap(self, wrapped: str) -> bytes:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
        blob = base64.b64decode(wrapped)
        return AESGCM(self._key).decrypt(blob[:12], blob[12:], b"dek")


# ------------------------------------------------------------------ free prod
class OpenBaoProvider:
    """OpenBao / Vault transit engine. MPL-2.0, self-hosted, free.

    Setup (once):
        bao secrets enable transit
        bao write -f transit/keys/profile-dek type=aes256-gcm96

    Rotation is a single command, and OpenBao keeps old key versions so
    existing wrapped DEKs still unwrap:
        bao write -f transit/keys/profile-dek/rotate

    Wrapped values look like `vault:v3:base64...` — the version prefix is how
    you can tell, at a glance, which profiles still need rewrapping after a
    rotation.
    """

    def __init__(self, addr: str | None = None, token: str | None = None,
                 key_name: str = "profile-dek") -> None:
        self.addr = (addr or os.environ["OPENBAO_ADDR"]).rstrip("/")
        self.token = token or os.environ["OPENBAO_TOKEN"]
        self.key = key_name
        self._s = requests.Session()
        self._s.headers["X-Vault-Token"] = self.token

    def _post(self, path: str, payload: dict) -> dict:
        r = self._s.post(f"{self.addr}/v1/{path}", json=payload, timeout=10)
        r.raise_for_status()
        return r.json()["data"]

    def wrap(self, dek: bytes) -> str:
        return self._post(f"transit/encrypt/{self.key}",
                          {"plaintext": base64.b64encode(dek).decode()})["ciphertext"]

    def unwrap(self, wrapped: str) -> bytes:
        data = self._post(f"transit/decrypt/{self.key}", {"ciphertext": wrapped})
        return base64.b64decode(data["plaintext"])

    def rewrap(self, wrapped: str) -> str:
        """Re-encrypt an old-version ciphertext under the current key WITHOUT
        the plaintext DEK ever crossing the wire. Run over all profiles after a
        rotation; it's the cheapest possible rotation path."""
        return self._post(f"transit/rewrap/{self.key}", {"ciphertext": wrapped})["ciphertext"]


# ------------------------------------------------------------------ paid
class AwsKmsProvider:
    """Only worth it if you're already on AWS. ~$1/month per key plus request
    charges — the free tier covers requests, not the key itself."""

    def __init__(self, key_id: str | None = None) -> None:
        import boto3
        self.key_id = key_id or os.environ["AWS_KMS_KEY_ID"]
        self._c = boto3.client("kms", region_name=os.getenv("AWS_REGION", "us-east-1"))

    def wrap(self, dek: bytes) -> str:
        r = self._c.encrypt(KeyId=self.key_id, Plaintext=dek,
                            EncryptionContext={"use": "profile-dek"})
        return base64.b64encode(r["CiphertextBlob"]).decode()

    def unwrap(self, wrapped: str) -> bytes:
        r = self._c.decrypt(CiphertextBlob=base64.b64decode(wrapped),
                            EncryptionContext={"use": "profile-dek"})
        return r["Plaintext"]


PROVIDERS = {"env": EnvProvider, "openbao": OpenBaoProvider, "aws_kms": AwsKmsProvider}


@functools.lru_cache(maxsize=1)
def get_provider() -> KeyProvider:
    name = os.getenv("KMS_PROVIDER", "env")
    try:
        return PROVIDERS[name]()
    except KeyError:
        raise ValueError(f"unknown KMS_PROVIDER '{name}'; pick one of {list(PROVIDERS)}")
