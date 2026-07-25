"""Blog / news: /blog listing and /blog/{slug} detail pages."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from .. import content
from ..database import get_session
from ..templating import templates

router = APIRouter(prefix="/blog")


@router.get("")
async def blog_index(request: Request, session: AsyncSession | None = Depends(get_session)):
    posts = await content.get_posts(session)
    return templates.TemplateResponse(
        request,
        "blog_index.html",
        {"request": request, "solid_nav": True, "posts": posts},
    )


@router.get("/{slug}")
async def blog_detail(
    slug: str,
    request: Request,
    session: AsyncSession | None = Depends(get_session),
):
    post = await content.get_post(session, slug)
    if post is None:
        return RedirectResponse("/blog", status_code=302)

    related = await content.get_related_posts(session, post, limit=3)

    return templates.TemplateResponse(
        request,
        "blog_detail.html",
        {"request": request, "solid_nav": True, "post": post, "related_posts": related},
    )
