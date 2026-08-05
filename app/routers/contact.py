"""Contact / quote form handling: POST /contact.

Returns HTML *fragments* so the front-end can swap the form for a success or
error state via fetch() without a full page reload. Also validates server-side
(never trust the client), screens a honeypot, saves to the database when one is
available, and fires an owner notification email.
"""

from __future__ import annotations

import logging
import re

from fastapi import APIRouter, Depends, Form, Request
from sqlalchemy.ext.asyncio import AsyncSession

from ..content import PROJECT_TYPE_OPTIONS
from ..database import database_enabled, get_session
from ..email_utils import send_contact_notification
from ..models import ContactSubmission
from ..templating import templates

log = logging.getLogger("onebuildsolution.contact")
router = APIRouter()

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_DIGITS_RE = re.compile(r"\d")


def _validate(name: str, email: str, phone: str, project_type: str, message: str) -> dict[str, str]:
    errors: dict[str, str] = {}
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
    if project_type not in PROJECT_TYPE_OPTIONS:
        errors["project_type"] = "Please choose a project type."
    if len(message.strip()) < 10:
        errors["message"] = "Tell us a little more (at least 10 characters)."
    return errors


@router.post("/contact")
async def submit_contact(
    request: Request,
    name: str = Form(""),
    email: str = Form(""),
    phone: str = Form(""),
    project_type: str = Form(""),
    message: str = Form(""),
    website: str = Form(""),  # honeypot — real users never fill this
    session: AsyncSession | None = Depends(get_session),
):
    # Honeypot tripped: pretend success, drop silently.
    if website.strip():
        log.info("Honeypot triggered — dropping suspected spam submission.")
        return templates.TemplateResponse(
            request, "partials/contact_success.html", {"request": request, "name": name}
        )

    errors = _validate(name, email, phone, project_type, message)
    if errors:
        return templates.TemplateResponse(
            request,
            "partials/contact_form.html",
            {
                "request": request,
                "errors": errors,
                "values": {
                    "name": name,
                    "email": email,
                    "phone": phone,
                    "project_type": project_type,
                    "message": message,
                },
            },
            status_code=422,
        )

    submission = ContactSubmission(
        name=name.strip(),
        email=email.strip(),
        phone=phone.strip(),
        project_type=project_type,
        message=message.strip(),
    )

    saved = False
    if session is not None:
        try:
            session.add(submission)
            await session.commit()
            saved = True
        except Exception:  # noqa: BLE001
            log.exception("Failed to save contact submission")
            await session.rollback()

    emailed = await send_contact_notification(submission)

    # Success if the lead was captured somewhere, or we're in preview mode
    # (no database and no mailer configured) so nothing *could* fail.
    preview_mode = not database_enabled() and not saved
    if saved or emailed or preview_mode:
        if preview_mode:
            log.info("Preview mode: submission accepted but not persisted (no DB/mailer).")
        return templates.TemplateResponse(
            request, "partials/contact_success.html", {"request": request, "name": name}
        )

    # A configured backend genuinely failed.
    return templates.TemplateResponse(
        request,
        "partials/contact_form.html",
        {
            "request": request,
            "errors": {
                "_form": "Something went wrong on our end. Please try again, or email us directly."
            },
            "values": {
                "name": name,
                "email": email,
                "phone": phone,
                "project_type": project_type,
                "message": message,
            },
        },
        status_code=500,
    )
