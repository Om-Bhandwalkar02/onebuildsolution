"""Media storage for SQLAdmin image uploads, backed by Supabase Storage.

Serverless filesystems are read-only, so uploads go to a Supabase Storage
bucket instead. The bucket must be public (``supabase/storage.sql`` creates
it); uploads are authorised with the service role key, which stays on the
server. If Supabase isn't configured, uploads are rejected with a clear
message — editors can always paste an image URL into the field instead.
"""

from __future__ import annotations

import logging
import mimetypes
from pathlib import PurePosixPath
from uuid import uuid4

from .config import settings

log = logging.getLogger("onebuildsolution.storage")

# Vercel rejects request bodies over 4.5 MB, so larger files can't arrive.
MAX_UPLOAD_BYTES = 4 * 1024 * 1024
ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/avif": ".avif",
}


def storage_available() -> bool:
    return bool(settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY)


def public_url(object_path: str) -> str:
    base = settings.SUPABASE_URL.rstrip("/")
    return f"{base}/storage/v1/object/public/{settings.SUPABASE_STORAGE_BUCKET}/{object_path}"


async def upload_image(file) -> str:
    """Upload a Starlette ``UploadFile`` to Supabase Storage; return its public URL."""
    if not storage_available():
        raise RuntimeError(
            "Image upload storage is not configured. Set SUPABASE_URL and "
            "SUPABASE_SERVICE_ROLE_KEY, or paste an image URL instead."
        )
    import httpx

    data = await file.read()
    if not data:
        raise ValueError("The uploaded file is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise ValueError("Images must be 4 MB or smaller.")

    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_TYPES:
        guessed, _ = mimetypes.guess_type(file.filename or "")
        content_type = (guessed or "").lower()
    if content_type not in ALLOWED_TYPES:
        raise ValueError("Unsupported file type. Use JPG, PNG, WebP, GIF or AVIF.")

    extension = ALLOWED_TYPES[content_type]
    object_path = str(PurePosixPath("uploads") / f"{uuid4().hex}{extension}")
    key = settings.SUPABASE_SERVICE_ROLE_KEY
    endpoint = (
        f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/"
        f"{settings.SUPABASE_STORAGE_BUCKET}/{object_path}"
    )

    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            endpoint,
            headers={
                "apikey": key,
                "Authorization": f"Bearer {key}",
                "Content-Type": content_type,
                "Cache-Control": "max-age=31536000",
            },
            content=data,
        )
        response.raise_for_status()

    url = public_url(object_path)
    log.info("Uploaded image to Supabase Storage: %s", url)
    return url
