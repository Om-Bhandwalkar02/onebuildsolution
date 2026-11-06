"""SQLAdmin CMS mounted at /admin.

Provides editable views for Service, Project, TeamMember and Post, plus a
read-only view of ContactSubmission. Access is gated behind a username/password
login (``ADMIN_USERNAME`` / ``ADMIN_PASSWORD``). Each image field can be filled
by pasting a URL *or* by uploading a file, which is stored in Supabase Storage.
"""

from __future__ import annotations

import logging
import secrets
from pathlib import Path

from sqladmin import Admin, ModelView
from sqladmin.authentication import AuthenticationBackend
from starlette.requests import Request
from wtforms import FileField

from .config import settings
from .models import ContactSubmission, Post, Project, QuoteRequest, Service, TeamMember
from .storage import storage_available, upload_image

log = logging.getLogger("onebuildsolution.admin")

TEMPLATES_DIR = Path(__file__).parent / "admin_templates"
FAVICON = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
    "%3Crect width='32' height='32' rx='6' fill='%2322201C'/%3E"
    "%3Ctext x='6.5' y='23' font-family='Archivo, Arial, sans-serif' font-size='19' "
    "font-weight='700' fill='%23EDEBE6'%3EO%3C/text%3E"
    "%3Ccircle cx='23' cy='22.5' r='2.6' fill='%23A8703F'/%3E%3C/svg%3E"
)


class AdminAuth(AuthenticationBackend):
    async def login(self, request: Request) -> bool:
        form = await request.form()
        username = (form.get("username") or "").strip()
        password = form.get("password") or ""
        valid_user = secrets.compare_digest(username.encode(), settings.ADMIN_USERNAME.encode())
        valid_pass = secrets.compare_digest(password.encode(), settings.ADMIN_PASSWORD.encode())
        if valid_user and valid_pass:
            request.session["admin_authenticated"] = True
            return True
        return False

    async def logout(self, request: Request) -> bool:
        request.session.clear()
        return True

    async def authenticate(self, request: Request) -> bool:
        return bool(request.session.get("admin_authenticated"))


class _UploadMixin:
    """Adds optional file-upload fields that write to a URL column.

    Map ``upload_field_name -> url_column_name`` in ``upload_fields``. When a
    file is provided it is stored in Supabase Storage and the resulting URL is
    written to the column; otherwise any pasted URL is kept. Problems are
    raised so SQLAdmin shows them on the form instead of saving silently
    without the image.
    """

    upload_fields: dict[str, str] = {}

    async def on_model_change(self, data: dict, model, is_created: bool, request: Request) -> None:
        for upload_name, url_column in self.upload_fields.items():
            upload = data.pop(upload_name, None)
            if upload is None or not getattr(upload, "filename", None):
                continue
            if not storage_available():
                raise RuntimeError(
                    "Uploads need SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to be set. "
                    "Paste an image URL instead, or configure Supabase Storage."
                )
            try:
                data[url_column] = await upload_image(upload)
            except ValueError:
                raise
            except Exception as exc:
                log.exception("Supabase upload failed for %s", url_column)
                raise RuntimeError(
                    "The image upload failed. Check that the storage bucket exists "
                    "and the service role key is correct."
                ) from exc


class ServiceAdmin(_UploadMixin, ModelView, model=Service):
    name = "Service"
    name_plural = "Services"
    icon = "fa-solid fa-helmet-safety"
    category = "Content"

    column_list = [Service.order, Service.name, Service.slug, Service.icon]
    column_default_sort = [(Service.order, False)]
    column_searchable_list = [Service.name, Service.slug]
    form_columns = [
        Service.order,
        Service.name,
        Service.slug,
        Service.icon,
        Service.tagline,
        Service.description,
        Service.image_url,
    ]
    form_extra_fields = {"image_upload": FileField("Upload image (optional)")}
    upload_fields = {"image_upload": "image_url"}


class ProjectAdmin(_UploadMixin, ModelView, model=Project):
    name = "Project"
    name_plural = "Projects"
    icon = "fa-solid fa-building"
    category = "Content"

    column_list = [
        Project.order,
        Project.title,
        Project.category,
        Project.location,
        Project.year,
        Project.is_featured,
    ]
    column_default_sort = [(Project.order, False)]
    column_searchable_list = [Project.title, Project.slug, Project.location]
    column_sortable_list = [Project.order, Project.title, Project.year, Project.is_featured]
    form_columns = [
        Project.order,
        Project.is_featured,
        Project.title,
        Project.slug,
        Project.category,
        Project.location,
        Project.year,
        Project.summary,
        Project.description,
        Project.before_image_url,
        Project.after_image_url,
        Project.gallery_urls,
        Project.testimonial,
        Project.testimonial_author,
    ]
    form_extra_fields = {
        "before_upload": FileField("Upload before image (optional)"),
        "after_upload": FileField("Upload after image (optional)"),
    }
    upload_fields = {
        "before_upload": "before_image_url",
        "after_upload": "after_image_url",
    }
    form_widget_args = {
        "gallery_urls": {"placeholder": "One image URL per line"},
    }


class TeamMemberAdmin(_UploadMixin, ModelView, model=TeamMember):
    name = "Team Member"
    name_plural = "Team"
    icon = "fa-solid fa-user"
    category = "Content"

    column_list = [TeamMember.order, TeamMember.name, TeamMember.role]
    column_default_sort = [(TeamMember.order, False)]
    form_columns = [
        TeamMember.order,
        TeamMember.name,
        TeamMember.role,
        TeamMember.bio,
        TeamMember.photo_url,
    ]
    form_extra_fields = {"photo_upload": FileField("Upload photo (optional)")}
    upload_fields = {"photo_upload": "photo_url"}


class PostAdmin(_UploadMixin, ModelView, model=Post):
    name = "Post"
    name_plural = "Blog / News"
    icon = "fa-solid fa-newspaper"
    category = "Content"

    column_list = [Post.published_at, Post.title, Post.author, Post.is_published]
    column_default_sort = [(Post.published_at, True)]
    column_searchable_list = [Post.title, Post.slug, Post.author]
    column_sortable_list = [Post.published_at, Post.title, Post.is_published]
    form_columns = [
        Post.is_published,
        Post.title,
        Post.slug,
        Post.author,
        Post.excerpt,
        Post.body,
        Post.cover_image_url,
    ]
    form_extra_fields = {"cover_upload": FileField("Upload cover image (optional)")}
    upload_fields = {"cover_upload": "cover_image_url"}


class ContactSubmissionAdmin(ModelView, model=ContactSubmission):
    name = "Enquiry"
    name_plural = "Enquiries"
    icon = "fa-solid fa-envelope"
    category = "Leads"

    can_create = False
    can_edit = False
    can_delete = True  # let staff clear spam/handled leads
    can_export = True

    column_list = [
        ContactSubmission.created_at,
        ContactSubmission.name,
        ContactSubmission.email,
        ContactSubmission.project_type,
        ContactSubmission.phone,
    ]
    column_default_sort = [(ContactSubmission.created_at, True)]
    column_searchable_list = [ContactSubmission.name, ContactSubmission.email]
    column_details_list = [
        ContactSubmission.id,
        ContactSubmission.created_at,
        ContactSubmission.name,
        ContactSubmission.email,
        ContactSubmission.phone,
        ContactSubmission.project_type,
        ContactSubmission.message,
    ]


class QuoteRequestAdmin(ModelView, model=QuoteRequest):
    name = "Quote Request"
    name_plural = "Quote Requests"
    icon = "fa-solid fa-calculator"
    category = "Leads"

    can_create = False
    can_edit = False
    can_delete = True
    can_export = True

    column_list = [
        QuoteRequest.created_at,
        QuoteRequest.name,
        QuoteRequest.category,
        QuoteRequest.size_label,
        QuoteRequest.package_label,
        QuoteRequest.estimate_low,
        QuoteRequest.estimate_high,
    ]
    column_default_sort = [(QuoteRequest.created_at, True)]
    column_searchable_list = [QuoteRequest.name, QuoteRequest.email]
    column_sortable_list = [
        QuoteRequest.created_at,
        QuoteRequest.category,
        QuoteRequest.estimate_low,
    ]
    column_details_list = [
        QuoteRequest.id,
        QuoteRequest.created_at,
        QuoteRequest.name,
        QuoteRequest.email,
        QuoteRequest.phone,
        QuoteRequest.category,
        QuoteRequest.size_label,
        QuoteRequest.scope_labels,
        QuoteRequest.package_label,
        QuoteRequest.timeline_label,
        QuoteRequest.estimate_low,
        QuoteRequest.estimate_high,
    ]


def setup_admin(app, engine) -> Admin:
    authentication_backend = AdminAuth(secret_key=settings.SECRET_KEY)
    admin = Admin(
        app,
        engine,
        title="OneBuildSolution CMS",
        favicon_url=FAVICON,
        templates_dir=str(TEMPLATES_DIR),
        authentication_backend=authentication_backend,
    )
    admin.add_view(ServiceAdmin)
    admin.add_view(ProjectAdmin)
    admin.add_view(TeamMemberAdmin)
    admin.add_view(PostAdmin)
    admin.add_view(QuoteRequestAdmin)
    admin.add_view(ContactSubmissionAdmin)
    return admin
