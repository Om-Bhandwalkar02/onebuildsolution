"""add posts table (blog/news)

Revision ID: 0002_posts
Revises: 0001_initial
Create Date: 2026-07-25
"""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0002_posts"
down_revision: Union[str, None] = "0001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "posts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("slug", sa.String(length=220), nullable=False),
        sa.Column("excerpt", sa.String(length=300), nullable=True),
        sa.Column("body", sa.Text(), nullable=False, server_default=""),
        sa.Column("cover_image_url", sa.String(length=500), nullable=True),
        sa.Column("author", sa.String(length=160), nullable=True),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("published_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_posts_slug", "posts", ["slug"], unique=True)
    op.create_index("ix_posts_is_published", "posts", ["is_published"])
    op.create_index("ix_posts_published_at", "posts", ["published_at"])


def downgrade() -> None:
    op.drop_index("ix_posts_published_at", table_name="posts")
    op.drop_index("ix_posts_is_published", table_name="posts")
    op.drop_index("ix_posts_slug", table_name="posts")
    op.drop_table("posts")
