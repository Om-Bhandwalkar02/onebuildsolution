"""enable row level security on every table

Supabase exposes tables in the ``public`` schema through its auto-generated
Data API, authorised by the (public) anon key. This app never uses that API —
it connects to Postgres directly as the owning role, which bypasses RLS — so
RLS is switched on with no policies: the Data API can then read nothing, which
keeps lead contact details (names, emails, phone numbers) private.

Revision ID: 0005_enable_rls
Revises: 0004_require_phone
Create Date: 2026-11-06
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0005_enable_rls"
down_revision: str | None = "0004_require_phone"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = (
    "services",
    "projects",
    "team_members",
    "posts",
    "contact_submissions",
    "quote_requests",
    "alembic_version",
)


def upgrade() -> None:
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        # The anon/authenticated roles only exist on Supabase.
        op.execute(
            f"""
            DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                    REVOKE ALL ON TABLE {table} FROM anon, authenticated;
                END IF;
            END $$
            """
        )


def downgrade() -> None:
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY")
