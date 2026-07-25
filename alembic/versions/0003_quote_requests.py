"""add quote_requests table (Get a Quote estimator wizard leads)

Revision ID: 0003_quote_requests
Revises: 0002_posts
Create Date: 2026-07-25
"""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0003_quote_requests"
down_revision: Union[str, None] = "0002_posts"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Reuses the existing `projectcategory` enum type created in 0001_initial —
# do NOT recreate it here, or Postgres will raise "type already exists".
project_category = sa.Enum(
    "construction",
    "interior-design",
    "renovation",
    name="projectcategory",
    create_type=False,
)


def upgrade() -> None:
    op.create_table(
        "quote_requests",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("category", project_category, nullable=False),
        sa.Column("size_label", sa.String(length=80), nullable=False),
        sa.Column("scope_labels", sa.Text(), nullable=False, server_default=""),
        sa.Column("package_label", sa.String(length=40), nullable=False),
        sa.Column("timeline_label", sa.String(length=60), nullable=True),
        sa.Column("estimate_low", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("estimate_high", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("email", sa.String(length=200), nullable=False),
        sa.Column("phone", sa.String(length=60), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_quote_requests_category", "quote_requests", ["category"])
    op.create_index("ix_quote_requests_created_at", "quote_requests", ["created_at"])


def downgrade() -> None:
    op.drop_index("ix_quote_requests_created_at", table_name="quote_requests")
    op.drop_index("ix_quote_requests_category", table_name="quote_requests")
    op.drop_table("quote_requests")
