"""Public page routes: homepage, standalone about, standalone contact."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from .. import content
from ..database import get_session
from ..models import ProjectCategory
from ..seed_data import ABOUT, FAQS, PROCESS, STATS
from ..templating import templates

router = APIRouter()


async def _home_context(request: Request, session: AsyncSession | None) -> dict:
    services = await content.get_services(session)
    projects = await content.get_projects(session)
    return {
        "request": request,
        "services": services,
        "projects": projects,
        "stats": STATS,
        "about": ABOUT,
        "process": PROCESS,
        "faqs": FAQS,
    }


@router.get("/")
async def homepage(request: Request, session: AsyncSession | None = Depends(get_session)):
    ctx = await _home_context(request, session)
    return templates.TemplateResponse(request, "index.html", ctx)


@router.get("/about")
async def about_page(request: Request, session: AsyncSession | None = Depends(get_session)):
    services = await content.get_services(session)
    return templates.TemplateResponse(
        request,
        "about.html",
        {
            "request": request,
            "solid_nav": True,
            "about": ABOUT,
            "process": PROCESS,
            "stats": STATS,
            "services": services,
        },
    )


@router.get("/contact")
async def contact_page(request: Request):
    return templates.TemplateResponse(
        request,
        "contact.html",
        {"request": request, "solid_nav": True},
    )


@router.get("/team")
async def team_page(request: Request, session: AsyncSession | None = Depends(get_session)):
    team = await content.get_team(session)
    return templates.TemplateResponse(
        request,
        "team.html",
        {"request": request, "solid_nav": True, "team": team},
    )


@router.get("/sitemap.xml")
async def sitemap(session: AsyncSession | None = Depends(get_session)):
    """XML sitemap covering every public page (static + service + project)."""
    from fastapi.responses import Response

    from ..config import settings

    base = settings.SITE_URL.rstrip("/")
    services = await content.get_services(session)
    projects = await content.get_projects(session)
    posts = await content.get_posts(session)

    paths = ["/", "/about", "/contact", "/team", "/blog", "/estimate"]
    paths += [f"/services/{s.slug}" for s in services]
    paths += [f"/projects/{p.slug}" for p in projects]
    paths += [f"/blog/{p.slug}" for p in posts]
    paths += [
        f"/estimate/{c.value}"
        for c in [
            ProjectCategory.construction,
            ProjectCategory.interior_design,
            ProjectCategory.renovation,
        ]
    ]

    entries = "".join(
        f"<url><loc>{base}{p}</loc>"
        f"<changefreq>{'weekly' if p == '/' else 'monthly'}</changefreq>"
        f"<priority>{'1.0' if p == '/' else '0.8'}</priority></url>"
        for p in paths
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        f"{entries}</urlset>"
    )
    return Response(content=xml, media_type="application/xml")
