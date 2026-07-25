"""Content access layer.

Every page pulls its data through these helpers. When a database session is
available they read from Postgres; otherwise (or on any read error) they fall
back to the bundled seed content. Templates never need to know which.
"""

from __future__ import annotations

import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from . import seed_data
from .models import Post, Project, ProjectCategory, Service, TeamMember

log = logging.getLogger("onebuildsolution.content")


async def get_services(session: AsyncSession | None) -> list:
    if session is not None:
        try:
            rows = (
                await session.scalars(select(Service).order_by(Service.order, Service.id))
            ).all()
            if rows:
                return list(rows)
        except Exception:  # noqa: BLE001 — never let a DB hiccup break the page
            log.exception("get_services failed; falling back to seed data")
    return seed_data.SERVICES


async def get_service(session: AsyncSession | None, slug: str):
    if session is not None:
        try:
            row = await session.scalar(select(Service).where(Service.slug == slug))
            if row is not None:
                return row
        except Exception:  # noqa: BLE001
            log.exception("get_service failed; falling back to seed data")
    return next((s for s in seed_data.SERVICES if s.slug == slug), None)


def service_detail(slug: str) -> dict:
    """Extended, non-database copy for a service detail page."""
    return seed_data.SERVICE_DETAILS.get(
        slug,
        {
            "intro": "",
            "capabilities": [],
            "outcome": "",
            "image": None,
        },
    )


async def get_projects(session: AsyncSession | None) -> list:
    if session is not None:
        try:
            rows = (
                await session.scalars(select(Project).order_by(Project.order, Project.id))
            ).all()
            if rows:
                return list(rows)
        except Exception:  # noqa: BLE001
            log.exception("get_projects failed; falling back to seed data")
    return seed_data.PROJECTS


async def get_featured_projects(session: AsyncSession | None) -> list:
    projects = await get_projects(session)
    featured = [p for p in projects if getattr(p, "is_featured", False)]
    return featured or projects


async def get_project(session: AsyncSession | None, slug: str):
    if session is not None:
        try:
            row = await session.scalar(select(Project).where(Project.slug == slug))
            if row is not None:
                return row
        except Exception:  # noqa: BLE001
            log.exception("get_project failed; falling back to seed data")
    return next((p for p in seed_data.PROJECTS if p.slug == slug), None)


async def get_related_projects(session: AsyncSession | None, project, limit: int = 3) -> list:
    projects = await get_projects(session)
    same = [p for p in projects if p.slug != project.slug and p.category == project.category]
    others = [p for p in projects if p.slug != project.slug and p.category != project.category]
    return (same + others)[:limit]


async def get_team(session: AsyncSession | None) -> list:
    if session is not None:
        try:
            rows = (
                await session.scalars(select(TeamMember).order_by(TeamMember.order, TeamMember.id))
            ).all()
            if rows:
                return list(rows)
        except Exception:  # noqa: BLE001
            log.exception("get_team failed; falling back to seed data")
    return seed_data.TEAM


async def get_posts(session: AsyncSession | None) -> list:
    if session is not None:
        try:
            rows = (
                await session.scalars(
                    select(Post)
                    .where(Post.is_published.is_(True))
                    .order_by(Post.published_at.desc())
                )
            ).all()
            if rows:
                return list(rows)
        except Exception:  # noqa: BLE001
            log.exception("get_posts failed; falling back to seed data")
    return [p for p in seed_data.POSTS if p.is_published]


async def get_post(session: AsyncSession | None, slug: str):
    if session is not None:
        try:
            row = await session.scalar(select(Post).where(Post.slug == slug))
            if row is not None:
                return row
        except Exception:  # noqa: BLE001
            log.exception("get_post failed; falling back to seed data")
    return next((p for p in seed_data.POSTS if p.slug == slug), None)


async def get_related_posts(session: AsyncSession | None, post, limit: int = 3) -> list:
    posts = await get_posts(session)
    return [p for p in posts if p.slug != post.slug][:limit]


# Category options used by the projects filter and the contact form dropdown.
PROJECT_CATEGORIES = [
    {"value": "all", "label": "All"},
    {"value": ProjectCategory.construction.value, "label": "Construction"},
    {"value": ProjectCategory.interior_design.value, "label": "Interior Design"},
    {"value": ProjectCategory.renovation.value, "label": "Renovation"},
]

PROJECT_TYPE_OPTIONS = ["Construction", "Interior Design", "Renovation"]
