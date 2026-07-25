"""Service detail pages: /services/{slug}."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from .. import content
from ..database import get_session

router = APIRouter(prefix="/services")


@router.get("/{slug}")
async def service_detail(
    slug: str,
    request: Request,
    session: AsyncSession | None = Depends(get_session),
):
    from ..templating import templates

    service = await content.get_service(session, slug)
    if service is None:
        return RedirectResponse("/#services", status_code=302)

    detail = content.service_detail(slug)
    services = await content.get_services(session)
    projects = await content.get_projects(session)
    related = [p for p in projects if p.category.value == slug][:3]

    return templates.TemplateResponse(
        request,
        "service_detail.html",
        {
            "request": request,
            "solid_nav": True,
            "service": service,
            "detail": detail,
            "services": services,
            "related_projects": related,
        },
    )
