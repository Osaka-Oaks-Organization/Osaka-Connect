"""Runtime settings for the statement-engine sidecar."""
from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://app:app@postgres:5432/statements"
    redis_url: str = "redis://valkey:6379/0"
    storage_dir: str = "/data/blobs"

    allow_cloud_ocr: bool = True
    cloud_ocr_provider: str = "textract"
    aws_region: str = "us-east-1"
    native_text_min_chars: int = 100
    reconcile_tolerance_cents: int = 0
    extraction_ladder: str = "hybrid_free"

    adobe_client_id: str = ""
    adobe_client_secret: str = ""
    adobe_free_txn_per_month: int = 500

    govinfo_api_key: str = ""
    kms_provider: str = "env"
    app_env: str = "development"
    stripe_webhook_secret: str = ""


settings = Settings()
