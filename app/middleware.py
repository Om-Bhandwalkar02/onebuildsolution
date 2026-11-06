"""Small ASGI middleware."""

from __future__ import annotations


class ForwardedProtoMiddleware:
    """Honour ``X-Forwarded-Proto`` so the app knows when a request arrived
    over HTTPS.

    Vercel terminates TLS and forwards requests to the function. Without this,
    anything that builds absolute URLs from the request (SQLAdmin's CSS/JS
    links, ``url_for``) would emit ``http://`` URLs on an ``https://`` page,
    which browsers block as mixed content.
    """

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http":
            for name, value in scope["headers"]:
                if name == b"x-forwarded-proto":
                    proto = value.decode("latin-1").split(",")[0].strip().lower()
                    if proto in {"http", "https"}:
                        scope = {**scope, "scheme": proto}
                    break
        await self.app(scope, receive, send)
