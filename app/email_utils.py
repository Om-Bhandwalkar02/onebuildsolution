"""Outbound email for contact-form notifications.

Supports two backends, chosen by configuration:

* **Resend** — used when ``RESEND_API_KEY`` is set (HTTP API via httpx).
* **SMTP**   — used when ``SMTP_HOST`` is set (aiosmtplib).

If neither is configured the send is logged and skipped. Sending never raises
into the request path — a mail failure must not lose a lead or 500 the user.
Third-party libraries are imported lazily so the app boots without them.
"""

from __future__ import annotations

import logging
from email.message import EmailMessage
from html import escape

from .config import settings
from .estimator import format_inr

log = logging.getLogger("onebuildsolution.email")


def _render(submission) -> tuple[str, str, str]:
    subject = f"New enquiry — {submission.project_type} — {submission.name}"

    text = (
        f"New enquiry via the OneBuildSolution website\n"
        f"----------------------------------------------\n"
        f"Name:         {submission.name}\n"
        f"Email:        {submission.email}\n"
        f"Phone:        {submission.phone or '—'}\n"
        f"Project type: {submission.project_type}\n\n"
        f"Message:\n{submission.message}\n"
    )

    html = f"""\
<div style="font-family:Arial,sans-serif;color:#22201C;max-width:560px">
  <h2 style="color:#35566E;margin:0 0 4px">New website enquiry</h2>
  <p style="color:#6B675F;margin:0 0 20px">via onebuildsolution.com</p>
  <table style="border-collapse:collapse;width:100%">
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Name</td><td style="padding:6px 0"><strong>{escape(submission.name)}</strong></td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Email</td><td style="padding:6px 0"><a href="mailto:{escape(submission.email)}">{escape(submission.email)}</a></td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Phone</td><td style="padding:6px 0">{escape(submission.phone or "—")}</td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Project</td><td style="padding:6px 0">{escape(submission.project_type)}</td></tr>
  </table>
  <p style="margin:20px 0 6px;color:#6B675F">Message</p>
  <div style="padding:14px 16px;background:#EDEBE6;border-left:3px solid #A8703F;border-radius:4px;white-space:pre-wrap">{escape(submission.message)}</div>
</div>"""
    return subject, text, html


async def send_contact_notification(submission) -> bool:
    """Notify the business owner about a new submission. Returns success."""
    if not settings.email_configured:
        log.info(
            "Email not configured — skipping notification for %s (<%s>). "
            "Set RESEND_API_KEY or SMTP_HOST to enable.",
            submission.name,
            submission.email,
        )
        return False

    subject, text, html = _render(submission)
    try:
        if settings.RESEND_API_KEY:
            return await _send_resend(subject, text, html, reply_to=submission.email)
        return await _send_smtp(subject, text, html, reply_to=submission.email)
    except Exception:  # noqa: BLE001
        log.exception("Failed to send contact notification email")
        return False


def _render_quote(quote) -> tuple[str, str, str]:
    subject = f"New quote estimate — {quote.category.label} — {quote.name}"

    text = (
        f"New estimator lead via the OneBuildSolution website\n"
        f"----------------------------------------------------\n"
        f"Name:     {quote.name}\n"
        f"Email:    {quote.email}\n"
        f"Phone:    {quote.phone or '—'}\n"
        f"Category: {quote.category.label}\n"
        f"Size:     {quote.size_label}\n"
        f"Scope:    {quote.scope_labels}\n"
        f"Package:  {quote.package_label}\n"
        f"Timeline: {quote.timeline_label or '—'}\n"
        f"Ballpark: {format_inr(quote.estimate_low)} – {format_inr(quote.estimate_high)}\n"
    )

    html = f"""\
<div style="font-family:Arial,sans-serif;color:#22201C;max-width:560px">
  <h2 style="color:#35566E;margin:0 0 4px">New quote estimator lead</h2>
  <p style="color:#6B675F;margin:0 0 20px">via onebuildsolution.com/estimate</p>
  <table style="border-collapse:collapse;width:100%">
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Name</td><td style="padding:6px 0"><strong>{escape(quote.name)}</strong></td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Email</td><td style="padding:6px 0"><a href="mailto:{escape(quote.email)}">{escape(quote.email)}</a></td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Phone</td><td style="padding:6px 0">{escape(quote.phone or "—")}</td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Category</td><td style="padding:6px 0">{escape(quote.category.label)}</td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Size</td><td style="padding:6px 0">{escape(quote.size_label)}</td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Scope</td><td style="padding:6px 0">{escape(quote.scope_labels)}</td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Package</td><td style="padding:6px 0">{escape(quote.package_label)}</td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Timeline</td><td style="padding:6px 0">{escape(quote.timeline_label or "—")}</td></tr>
    <tr><td style="padding:6px 12px 6px 0;color:#6B675F">Ballpark</td><td style="padding:6px 0"><strong>{format_inr(quote.estimate_low)} – {format_inr(quote.estimate_high)}</strong></td></tr>
  </table>
</div>"""
    return subject, text, html


async def send_quote_notification(quote) -> bool:
    """Notify the business owner about a new estimator lead. Returns success."""
    if not settings.email_configured:
        log.info(
            "Email not configured — skipping quote notification for %s (<%s>).",
            quote.name,
            quote.email,
        )
        return False

    subject, text, html = _render_quote(quote)
    try:
        if settings.RESEND_API_KEY:
            return await _send_resend(subject, text, html, reply_to=quote.email)
        return await _send_smtp(subject, text, html, reply_to=quote.email)
    except Exception:  # noqa: BLE001
        log.exception("Failed to send quote notification email")
        return False


async def _send_resend(subject: str, text: str, html: str, reply_to: str) -> bool:
    import httpx

    payload = {
        "from": settings.EMAIL_FROM,
        "to": [settings.EMAIL_TO],
        "subject": subject,
        "text": text,
        "html": html,
        "reply_to": reply_to,
    }
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
            json=payload,
        )
        resp.raise_for_status()
    log.info("Sent contact notification via Resend.")
    return True


async def _send_smtp(subject: str, text: str, html: str, reply_to: str) -> bool:
    import aiosmtplib

    msg = EmailMessage()
    msg["From"] = settings.EMAIL_FROM
    msg["To"] = settings.EMAIL_TO
    msg["Reply-To"] = reply_to
    msg["Subject"] = subject
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")

    await aiosmtplib.send(
        msg,
        hostname=settings.SMTP_HOST,
        port=settings.SMTP_PORT,
        username=settings.SMTP_USERNAME,
        password=settings.SMTP_PASSWORD,
        start_tls=settings.SMTP_USE_TLS,
    )
    log.info("Sent contact notification via SMTP.")
    return True
