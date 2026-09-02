"""layer 0 ledger, quota, subscriptions

Revision ID: 020_layer0
Revises: 010_stage10
Create Date: 2026-09-02
"""
from __future__ import annotations

from pathlib import Path

from alembic import op

revision = "020_layer0"
down_revision = "010_stage10"
branch_labels = None
depends_on = None

SQL = Path(__file__).resolve().parents[2] / "schema" / "020_layer0_ledger.sql"


def upgrade() -> None:
    op.execute(SQL.read_text())


def downgrade() -> None:
    op.execute(
        """
        DROP TRIGGER IF EXISTS trg_entry_balances ON journal_line;
        DROP TRIGGER IF EXISTS trg_journal_entry_immutable ON journal_entry;
        DROP TRIGGER IF EXISTS trg_journal_line_immutable ON journal_line;
        DROP FUNCTION IF EXISTS reserve_provider_quota(TEXT, BIGINT);
        DROP FUNCTION IF EXISTS assert_entry_balances();
        DROP FUNCTION IF EXISTS forbid_journal_mutation();
        DROP VIEW IF EXISTS org_gross_margin;
        DROP TABLE IF EXISTS subscription_occurrence CASCADE;
        DROP TABLE IF EXISTS detected_subscription CASCADE;
        DROP TABLE IF EXISTS ocr_provider CASCADE;
        DROP TABLE IF EXISTS webhook_event CASCADE;
        DROP TABLE IF EXISTS entitlement CASCADE;
        DROP TABLE IF EXISTS provider_quota CASCADE;
        DROP TABLE IF EXISTS cost_event CASCADE;
        DROP TABLE IF EXISTS usage_event CASCADE;
        DROP TABLE IF EXISTS journal_line CASCADE;
        DROP TABLE IF EXISTS journal_entry CASCADE;
        DROP TABLE IF EXISTS account CASCADE;
        DELETE FROM insight_rule WHERE rule_key IN (
          'subscription_price_increase',
          'duplicate_service_detected',
          'lapsed_but_still_billing'
        );
        """
    )
