"""The /estimate wizard — a structured, multi-step "Get a Quote" flow.

Distinct from the plain message form at /contact: this walks the visitor
through project size → scope → package → contact details, computes a
ballpark estimate, and saves a pre-qualified lead (``QuoteRequest``).
"""

from __future__ import annotations

import logging
import re

from fastapi import APIRouter, Depends, Form, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from .. import estimator
from ..database import database_enabled, get_session
from ..email_utils import send_quote_notification
from ..models import ProjectCategory, QuoteRequest
from ..templating import templates

log = logging.getLogger("onebuildsolution.estimate")
router = APIRouter(prefix="/estimate")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_DIGITS_RE = re.compile(r"\d")

CATEGORY_ORDER = [
    ProjectCategory.construction,
    ProjectCategory.interior_design,
    ProjectCategory.renovation,
]


def _category_or_none(raw: str) -> ProjectCategory | None:
    try:
        return ProjectCategory(raw)
    except ValueError:
        return None


@router.get("")
async def estimate_landing(request: Request):
    cards = [
        {
            "category": cat,
            "label": estimator.CATEGORY_LABELS[cat],
            "tagline": estimator.CATEGORY_TAGLINES[cat],
        }
        for cat in CATEGORY_ORDER
    ]
    return templates.TemplateResponse(
        request,
        "estimate_landing.html",
        {"request": request, "solid_nav": True, "cards": cards},
    )


@router.get("/{category}")
async def estimate_wizard(category: str, request: Request):
    cat = _category_or_none(category)
    if cat is None:
        return RedirectResponse("/estimate", status_code=302)

    return templates.TemplateResponse(
        request,
        "estimate_wizard.html",
        {
            "request": request,
            "solid_nav": True,
            "category": cat,
            "category_label": estimator.CATEGORY_LABELS[cat],
            "size_options": estimator.SIZE_OPTIONS[cat],
            "scope_options": estimator.SCOPE_OPTIONS[cat],
            "packages": estimator.PACKAGES,
            "timeline_options": estimator.TIMELINE_OPTIONS,
        },
    )


@router.post("/{category}")
async def estimate_submit(
    category: str,
    request: Request,
    size: str = Form(""),
    scope: list[str] = Form([]),
    package: str = Form(""),
    timeline: str = Form(""),
    name: str = Form(""),
    email: str = Form(""),
    phone: str = Form(""),
    website: str = Form(""),  # honeypot
    session: AsyncSession | None = Depends(get_session),
):
    cat = _category_or_none(category)
    if cat is None:
        return RedirectResponse("/estimate", status_code=302)

    if website.strip():
        log.info("Honeypot triggered on /estimate — dropping suspected spam submission.")
        return templates.TemplateResponse(
            request,
            "estimate_result.html",
            {"request": request, "solid_nav": True, "name": name, "low": 0, "high": 0},
        )

    errors: dict[str, str] = {}
    if err := estimator.validate_step1(cat, size):
        errors["size"] = err
    if err := estimator.validate_step2(cat, scope):
        errors["scope"] = err
    if err := estimator.validate_step3(package):
        errors["package"] = err
    if not name.strip():
        errors["name"] = "Please tell us your name."
    if not email.strip():
        errors["email"] = "An email address is required."
    elif not EMAIL_RE.match(email.strip()):
        errors["email"] = "That email address doesn't look right."
    if not phone.strip():
        errors["phone"] = "A phone number is required."
    elif len(PHONE_DIGITS_RE.findall(phone)) < 7:
        errors["phone"] = "That phone number doesn't look right."

    if errors:
        return templates.TemplateResponse(
            request,
            "estimate_wizard.html",
            {
                "request": request,
                "solid_nav": True,
                "category": cat,
                "category_label": estimator.CATEGORY_LABELS[cat],
                "size_options": estimator.SIZE_OPTIONS[cat],
                "scope_options": estimator.SCOPE_OPTIONS[cat],
                "packages": estimator.PACKAGES,
                "timeline_options": estimator.TIMELINE_OPTIONS,
                "errors": errors,
                "values": {
                    "size": size,
                    "scope": scope,
                    "package": package,
                    "timeline": timeline,
                    "name": name,
                    "email": email,
                    "phone": phone,
                },
            },
            status_code=422,
        )

    low, high = estimator.compute_estimate(cat, size, scope, package)
    quote = QuoteRequest(
        category=cat,
        size_label=estimator.size_label(cat, size) or size,
        scope_labels=", ".join(estimator.scope_labels(cat, scope)),
        package_label=estimator.package_label(package) or package,
        timeline_label=estimator.timeline_label(timeline),
        estimate_low=low,
        estimate_high=high,
        name=name.strip(),
        email=email.strip(),
        phone=phone.strip(),
    )

    saved = False
    if session is not None:
        try:
            session.add(quote)
            await session.commit()
            saved = True
        except Exception:  # noqa: BLE001
            log.exception("Failed to save quote request")
            await session.rollback()

    emailed = await send_quote_notification(quote)
    preview_mode = not database_enabled() and not saved

    return templates.TemplateResponse(
        request,
        "estimate_result.html",
        {
            "request": request,
            "solid_nav": True,
            "name": name,
            "low": low,
            "high": high,
            "saved_ok": saved or emailed or preview_mode,
        },
    )
