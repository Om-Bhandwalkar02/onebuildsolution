"""Application configuration, loaded from environment variables.

Everything here has a sensible default so the site boots and looks fully
designed *before* a database, mailer, or media host is wired up. Only
``SECRET_KEY`` and the admin credentials should really be overridden in
production.
"""

from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # --- Core -------------------------------------------------------------
    APP_NAME: str = "OneBuildSolution"
    APP_TAGLINE: str = "We build the structure. We design the space."
    # Public site URL — used for sitemap.xml and structured data.
    SITE_URL: str = "https://onebuildsolution.com"
    DEBUG: bool = False
    SECRET_KEY: str = "change-me-in-production-please-set-a-long-random-value"

    # Public-facing contact details (used in the footer / contact section).
    CONTACT_EMAIL: str = "hello@onebuildsolution.com"
    CONTACT_PHONE: str = "+91 98765 43210"
    CONTACT_ADDRESS: str = "Office No. 302, Foundry Business Park, Baner, Pune, Maharashtra 411045"

    # --- Database ---------------------------------------------------------
    # Optional on purpose: when unset the site renders from bundled seed data
    # so the design can be reviewed before Postgres is provisioned.
    DATABASE_URL: str | None = None

    # Create tables + seed starter content on startup (convenient for dev and
    # zero-config deploys). Set to false in production if you manage the schema
    # strictly with Alembic migrations.
    AUTO_INIT_DB: bool = True

    # --- Admin / SQLAdmin -------------------------------------------------
    ADMIN_USERNAME: str = "admin"
    ADMIN_PASSWORD: str = "change-me"

    # --- Email (SMTP or Resend) ------------------------------------------
    # If RESEND_API_KEY is set, Resend is used; otherwise SMTP_* is used.
    # If neither is configured, submissions are still saved and the email
    # send is logged and skipped (never blocks the user's request).
    EMAIL_FROM: str = "OneBuildSolution <hello@onebuildsolution.com>"
    EMAIL_TO: str = "owner@onebuildsolution.com"

    RESEND_API_KEY: str | None = None

    SMTP_HOST: str | None = None
    SMTP_PORT: int = 587
    SMTP_USERNAME: str | None = None
    SMTP_PASSWORD: str | None = None
    SMTP_USE_TLS: bool = True

    # --- Media storage (Supabase Storage) for SQLAdmin image uploads ------
    # SUPABASE_URL is the project URL (https://<ref>.supabase.co). The service
    # role key is a server-side secret: it is only ever sent from this app to
    # Supabase and must never be exposed to the browser.
    SUPABASE_URL: str | None = None
    SUPABASE_SERVICE_ROLE_KEY: str | None = None
    SUPABASE_STORAGE_BUCKET: str = "media"

    # Set automatically by Vercel ("1") at build and run time.
    VERCEL: str | None = None

    # ---------------------------------------------------------------------
    @property
    def on_vercel(self) -> bool:
        return bool(self.VERCEL)

    @property
    def insecure_defaults(self) -> list[str]:
        """Names of secrets still set to their shipped placeholder values."""
        found = []
        if self.SECRET_KEY.startswith("change-me"):
            found.append("SECRET_KEY")
        if self.ADMIN_PASSWORD in {"change-me", "admin", "admin123", "password"}:
            found.append("ADMIN_PASSWORD")
        return found

    @property
    def database_configured(self) -> bool:
        return bool(self.DATABASE_URL)

    @property
    def async_database_url(self) -> str | None:
        """Return DATABASE_URL normalised to an asyncpg driver URL.

        Supabase hands out ``postgresql://`` URLs; SQLAlchemy's async engine
        needs the ``postgresql+asyncpg://`` form. Query parameters that
        libpq/Prisma-style URLs carry but asyncpg rejects are dropped.
        """
        url = self.DATABASE_URL
        if not url:
            return None
        if url.startswith("postgres://"):
            url = "postgresql+asyncpg://" + url[len("postgres://") :]
        elif url.startswith("postgresql://"):
            url = "postgresql+asyncpg://" + url[len("postgresql://") :]
        if "?" in url:
            base, _, query = url.partition("?")
            unsupported = ("sslmode=", "pgbouncer=", "connection_limit=", "pool_timeout=")
            params = [p for p in query.split("&") if not p.startswith(unsupported)]
            url = base + (("?" + "&".join(params)) if params else "")
        return url

    @property
    def sync_database_url(self) -> str | None:
        """Sync (psycopg2) URL for Alembic migrations."""
        url = self.DATABASE_URL
        if not url:
            return None
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://") :]
        return url

    @property
    def email_configured(self) -> bool:
        return bool(self.RESEND_API_KEY) or bool(self.SMTP_HOST)


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
