"""OneBuildSolution — FastAPI application entry point.

Run locally:      uvicorn app.main:app --reload
Run on Railway:   uvicorn app.main:app --host 0.0.0.0 --port $PORT
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import PlainTextResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from .config import settings
from .database import create_all, database_enabled, engine
from .routers import blog, contact, estimate, pages, projects, services
from .templating import templates

logging.basicConfig(
    level=logging.DEBUG if settings.DEBUG else logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
log = logging.getLogger("onebuildsolution")

STATIC_DIR = Path(__file__).parent / "static"


@asynccontextmanager
async def lifespan(app: FastAPI):
    if database_enabled() and settings.AUTO_INIT_DB:
        try:
            await create_all()
            from .seed_data import seed_database

            await seed_database()
            log.info("Database ready (tables ensured, starter content seeded).")
        except Exception:  # noqa: BLE001 — never block startup on DB init
            log.exception("Database initialisation failed; serving seed content.")
    elif database_enabled():
        log.info("Database configured (AUTO_INIT_DB off — manage schema via Alembic).")
    else:
        log.info("Running without a database — serving bundled seed content.")
    yield


app = FastAPI(
    title=f"{settings.APP_NAME} website",
    debug=settings.DEBUG,
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

# Session middleware powers the SQLAdmin login. Required even if /admin is off.
app.add_middleware(SessionMiddleware, secret_key=settings.SECRET_KEY, https_only=False)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

app.include_router(pages.router)
app.include_router(services.router)
app.include_router(projects.router)
app.include_router(blog.router)
app.include_router(estimate.router)
app.include_router(contact.router)

# Mount the SQLAdmin CMS only when a database is configured.
if database_enabled() and engine is not None:
    from .admin import setup_admin

    setup_admin(app, engine)
    log.info("SQLAdmin CMS mounted at /admin")


@app.get("/healthz", response_class=PlainTextResponse)
async def healthz() -> str:
    return "ok"


@app.get("/robots.txt", response_class=PlainTextResponse)
async def robots() -> str:
    return (
        "User-agent: *\nAllow: /\nDisallow: /admin\n\n"
        f"Sitemap: {settings.SITE_URL.rstrip('/')}/sitemap.xml\n"
    )


@app.exception_handler(404)
async def not_found(request: Request, exc):
    return templates.TemplateResponse(
        request, "404.html", {"request": request, "solid_nav": True}, status_code=404
    )
