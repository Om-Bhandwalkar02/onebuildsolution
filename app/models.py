"""SQLAlchemy ORM models (async-ready).

Kept intentionally simple and CMS-friendly — every field an editor touches in
SQLAdmin maps directly to a column here.
"""

from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, Integer, String, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class ProjectCategory(str, enum.Enum):
    construction = "construction"
    interior_design = "interior-design"
    renovation = "renovation"

    @property
    def label(self) -> str:
        return {
            "construction": "Construction",
            "interior-design": "Interior Design",
            "renovation": "Renovation",
        }[self.value]


class Service(Base):
    __tablename__ = "services"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    slug: Mapped[str] = mapped_column(String(140), unique=True, index=True, nullable=False)
    tagline: Mapped[str | None] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    image_url: Mapped[str | None] = mapped_column(String(500))
    icon: Mapped[str | None] = mapped_column(String(40))  # steel | oak | renovation
    order: Mapped[int] = mapped_column(Integer, default=0, index=True)

    def __str__(self) -> str:  # shown in SQLAdmin lists / dropdowns
        return self.name


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    slug: Mapped[str] = mapped_column(String(180), unique=True, index=True, nullable=False)
    category: Mapped[ProjectCategory] = mapped_column(
        Enum(ProjectCategory, values_callable=lambda e: [m.value for m in e]),
        nullable=False,
        default=ProjectCategory.construction,
        index=True,
    )
    location: Mapped[str | None] = mapped_column(String(160))
    year: Mapped[str | None] = mapped_column(String(12))
    summary: Mapped[str | None] = mapped_column(String(280))
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    before_image_url: Mapped[str | None] = mapped_column(String(500))
    after_image_url: Mapped[str | None] = mapped_column(String(500))
    gallery_urls: Mapped[str | None] = mapped_column(Text)  # newline-separated URLs
    testimonial: Mapped[str | None] = mapped_column(Text)
    testimonial_author: Mapped[str | None] = mapped_column(String(160))
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    order: Mapped[int] = mapped_column(Integer, default=0, index=True)

    @property
    def gallery(self) -> list[str]:
        """Parse the newline-separated ``gallery_urls`` field into a list."""
        if not self.gallery_urls:
            return []
        return [u.strip() for u in self.gallery_urls.splitlines() if u.strip()]

    @property
    def cover_image_url(self) -> str | None:
        return (
            self.after_image_url
            or self.before_image_url
            or (self.gallery[0] if self.gallery else None)
        )

    def __str__(self) -> str:
        return self.title


class TeamMember(Base):
    __tablename__ = "team_members"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    role: Mapped[str | None] = mapped_column(String(160))
    bio: Mapped[str | None] = mapped_column(Text)
    photo_url: Mapped[str | None] = mapped_column(String(500))
    order: Mapped[int] = mapped_column(Integer, default=0, index=True)

    def __str__(self) -> str:
        return self.name


class Post(Base):
    __tablename__ = "posts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    slug: Mapped[str] = mapped_column(String(220), unique=True, index=True, nullable=False)
    excerpt: Mapped[str | None] = mapped_column(String(300))
    body: Mapped[str] = mapped_column(Text, nullable=False, default="")
    cover_image_url: Mapped[str | None] = mapped_column(String(500))
    author: Mapped[str | None] = mapped_column(String(160))
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    published_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )

    def __str__(self) -> str:
        return self.title


class ContactSubmission(Base):
    __tablename__ = "contact_submissions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    email: Mapped[str] = mapped_column(String(200), nullable=False)
    phone: Mapped[str] = mapped_column(String(60), nullable=False)
    project_type: Mapped[str] = mapped_column(String(60), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )

    def __str__(self) -> str:
        return f"{self.name} — {self.project_type}"


class QuoteRequest(Base):
    """A lead captured through the multi-step /estimate wizard.

    Distinct from ``ContactSubmission`` (the plain "send us a message" form) —
    this one carries the structured wizard answers so the ballpark estimate
    can be reproduced and the lead is pre-qualified before the owner calls.
    """

    __tablename__ = "quote_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    category: Mapped[ProjectCategory] = mapped_column(
        Enum(ProjectCategory, values_callable=lambda e: [m.value for m in e]),
        nullable=False,
        index=True,
    )
    size_label: Mapped[str] = mapped_column(String(80), nullable=False)
    scope_labels: Mapped[str] = mapped_column(Text, nullable=False, default="")  # comma-separated
    package_label: Mapped[str] = mapped_column(String(40), nullable=False)
    timeline_label: Mapped[str | None] = mapped_column(String(60))
    estimate_low: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    estimate_high: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    email: Mapped[str] = mapped_column(String(200), nullable=False)
    phone: Mapped[str] = mapped_column(String(60), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )

    def __str__(self) -> str:
        return f"{self.name} — {self.category.label}"
