"""Async database engine + session management.

The database is *optional*. When ``DATABASE_URL`` is not configured the engine
is ``None`` and the site serves bundled seed data (see ``app.content``). This
lets the client review the fully designed homepage before Postgres is wired up,
exactly as required.
"""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from uuid import uuid4

from sqlalchemy import NullPool
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from .config import settings
from .models import Base

log = logging.getLogger("onebuildsolution.database")

LOCAL_HOSTS = {None, "", "localhost", "127.0.0.1", "::1"}


def build_engine(url: str) -> AsyncEngine:
    """Create the async engine for ``url``.

    Remote Postgres is assumed to sit behind Supabase's transaction pooler
    (Supavisor, port 6543), which can't keep prepared statements between
    transactions: asyncpg's statement cache is disabled and statement names
    are made unique. SSL is always required for non-local hosts. On Vercel
    each function instance is short-lived, so connections are not pooled
    in-process — Supavisor does the pooling.
    """
    parsed = make_url(url)
    kwargs: dict = {"echo": settings.DEBUG, "pool_pre_ping": True}

    if parsed.get_backend_name() == "sqlite":
        return create_async_engine(url, **kwargs)

    connect_args: dict = {
        "statement_cache_size": 0,
        "prepared_statement_cache_size": 0,
        "prepared_statement_name_func": lambda: f"__asyncpg_{uuid4()}__",
    }
    if parsed.host not in LOCAL_HOSTS:
        connect_args["ssl"] = "require"
    kwargs["connect_args"] = connect_args

    if settings.on_vercel:
        kwargs["poolclass"] = NullPool
    else:
        kwargs.update(pool_size=5, max_overflow=5)
    return create_async_engine(url, **kwargs)


engine: AsyncEngine | None = None
async_session_maker: async_sessionmaker[AsyncSession] | None = None

if settings.async_database_url:
    engine = build_engine(settings.async_database_url)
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
