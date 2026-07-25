"""Project detail pages: /projects/{slug}."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from .. import content
from ..database import get_session

router = APIRouter(prefix="/projects")


@router.get("/{slug}")
async def project_detail(
    slug: str,
    request: Request,
    session: AsyncSession | None = Depends(get_session),
):
    from ..templating import templates

    project = await content.get_project(session, slug)
    if project is None:
        return RedirectResponse("/#projects", status_code=302)

    related = await content.get_related_projects(session, project, limit=3)

    return templates.TemplateResponse(
        request,
        "project_detail.html",
        {
            "request": request,
            "solid_nav": True,
            "project": project,
            "related_projects": related,
        },
    )
