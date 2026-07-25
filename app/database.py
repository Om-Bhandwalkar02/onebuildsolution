"""Async database engine + session management.

The database is *optional*. When ``DATABASE_URL`` is not configured the engine
is ``None`` and the site serves bundled seed data (see ``app.content``). This
lets the client review the fully designed homepage before Postgres is wired up,
exactly as required.
"""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from .config import settings
from .models import Base

log = logging.getLogger("onebuildsolution.database")

engine: AsyncEngine | None = None
async_session_maker: async_sessionmaker[AsyncSession] | None = None

if settings.async_database_url:
    engine = create_async_engine(
        settings.async_database_url,
        echo=settings.DEBUG,
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=5,
    )
    async_session_maker = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    log.info("Database engine configured.")
else:
    log.warning(
        "DATABASE_URL is not set — running with bundled seed data. "
        "The public site works fully; the /admin CMS is disabled until a "
        "database is provided."
    )


def database_enabled() -> bool:
    return engine is not None


async def get_session() -> AsyncIterator[AsyncSession | None]:
    """FastAPI dependency.

    Yields an ``AsyncSession`` when a database is configured, otherwise ``None``
    so route handlers can transparently fall back to seed data.
    """
    if async_session_maker is None:
        yield None
        return
    async with async_session_maker() as session:
        yield session


async def create_all() -> None:
    """Create tables if they don't exist (used for local dev / first boot).

    Production should use Alembic migrations instead — see the README.
    """
    if engine is None:
        return
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
