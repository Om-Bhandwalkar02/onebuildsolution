"""make phone required on contact_submissions and quote_requests

Revision ID: 0004_require_phone
Revises: 0003_quote_requests
Create Date: 2026-07-28
"""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0004_require_phone"
down_revision: Union[str, None] = "0003_quote_requests"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Backfill any existing NULLs before the column is made NOT NULL, so the
    # migration can never fail on rows saved before phone was mandatory.
    op.execute("UPDATE contact_submissions SET phone = '' WHERE phone IS NULL")
    op.execute("UPDATE quote_requests SET phone = '' WHERE phone IS NULL")

    op.alter_column(
        "contact_submissions", "phone", existing_type=sa.String(length=60), nullable=False
    )
    op.alter_column("quote_requests", "phone", existing_type=sa.String(length=60), nullable=False)


def downgrade() -> None:
    op.alter_column("quote_requests", "phone", existing_type=sa.String(length=60), nullable=True)
    op.alter_column(
        "contact_submissions", "phone", existing_type=sa.String(length=60), nullable=True
    )
