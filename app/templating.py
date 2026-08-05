"""Shared Jinja2 templates instance and global helpers."""

from __future__ import annotations

from datetime import datetime
from pathlib import Path

from fastapi.templating import Jinja2Templates

from . import media
from .config import settings
from .content import PROJECT_CATEGORIES, PROJECT_TYPE_OPTIONS
from .estimator import format_inr

TEMPLATES_DIR = Path(__file__).parent / "templates"

templates = Jinja2Templates(directory=str(TEMPLATES_DIR))

# Responsive-image helpers usable inside any template.
templates.env.globals["srcset"] = media.srcset
templates.env.globals["sized"] = media.sized
templates.env.globals["img"] = media.img


def format_date(value) -> str:
    """Render a post date whether it's a real ``datetime`` (DB) or a plain
    display string (bundled seed data) — templates never need to care which."""
    if isinstance(value, datetime):
        return value.strftime("%B %Y")
    return str(value) if value else ""


templates.env.filters["format_date"] = format_date


def inr(value) -> str:
    """Format an integer as a whole-rupee amount with Indian digit grouping:
    1234567 -> '₹12,34,567'."""
    try:
        return format_inr(int(value))
    except (TypeError, ValueError):
        return str(value)


templates.env.filters["inr"] = inr

# Global brand / config context.
templates.env.globals["settings"] = settings
templates.env.globals["site_name"] = settings.APP_NAME
templates.env.globals["tagline"] = settings.APP_TAGLINE
templates.env.globals["project_categories"] = PROJECT_CATEGORIES
templates.env.globals["project_type_options"] = PROJECT_TYPE_OPTIONS
templates.env.globals["now_year"] = datetime.now().year

# Primary navigation (homepage anchor sections).
templates.env.globals["nav_links"] = [
    {"label": "Services", "href": "/#services"},
    {"label": "About", "href": "/#about"},
    {"label": "Projects", "href": "/#projects"},
    {"label": "Contact", "href": "/#contact"},
]
