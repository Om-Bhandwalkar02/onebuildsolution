"""Media storage for SQLAdmin image uploads.

Railway's filesystem is ephemeral, so uploads must go to an external host. This
uses Cloudinary (configured via the single ``CLOUDINARY_URL`` env var). If
Cloudinary isn't configured, uploads are rejected with a clear message — editors
can always paste an image URL into the field instead, which needs no storage.
"""

from __future__ import annotations

import logging

from .config import settings

log = logging.getLogger("onebuildsolution.storage")

_configured = False


def _ensure_configured() -> bool:
    global _configured
    if _configured:
        return True
    if not settings.CLOUDINARY_URL:
        return False
    import cloudinary  # lazy import

    cloudinary.config(cloudinary_url=settings.CLOUDINARY_URL, secure=True)
    _configured = True
    return True


def storage_available() -> bool:
    return bool(settings.CLOUDINARY_URL)


async def upload_image(file) -> str:
    """Upload a Starlette ``UploadFile`` to Cloudinary; return the secure URL."""
    if not _ensure_configured():
        raise RuntimeError(
            "Image upload storage is not configured. Set CLOUDINARY_URL, or paste "
            "an image URL into the field instead."
        )
    import cloudinary.uploader  # lazy import

    data = await file.read()
    result = cloudinary.uploader.upload(
        data,
        folder=settings.CLOUDINARY_FOLDER,
        resource_type="image",
    )
    url = result["secure_url"]
    log.info("Uploaded image to Cloudinary: %s", url)
    return url
