"""stage 10 insights + savings goals

Revision ID: 010_stage10
Revises:
Create Date: 2026-09-02
"""
from __future__ import annotations

from pathlib import Path

from alembic import op

revision = "010_stage10"
down_revision = None
branch_labels = None
depends_on = None

SQL = Path(__file__).resolve().parents[2] / "schema" / "010_stage10_insights_goals.sql"


def upgrade() -> None:
    op.execute(SQL.read_text())


def downgrade() -> None:
    op.execute(
        """
        DROP TRIGGER IF EXISTS trg_goal_name_immutable ON savings_goal;
        DROP FUNCTION IF EXISTS evaluate_runway_facts(BIGINT);
        DROP FUNCTION IF EXISTS refresh_matrix_period_totals(BIGINT);
        DROP FUNCTION IF EXISTS required_monthly_cents(BIGINT, BIGINT, INTEGER);
        DROP FUNCTION IF EXISTS median_monthly_outflow_cents(BIGINT, DATE);
        DROP FUNCTION IF EXISTS goal_name_immutable();
        DROP TABLE IF EXISTS insight_evidence CASCADE;
        DROP TABLE IF EXISTS insight_instance CASCADE;
        DROP TABLE IF EXISTS insight_suppression CASCADE;
        DROP TABLE IF EXISTS goal_contribution CASCADE;
        DROP TABLE IF EXISTS savings_goal CASCADE;
        DROP TABLE IF EXISTS matrix_period_totals CASCADE;
        DROP TABLE IF EXISTS insight_rule CASCADE;
        """
    )
