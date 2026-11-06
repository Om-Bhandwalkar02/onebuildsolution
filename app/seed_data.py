"""Bundled seed content.

Two jobs:

1. Provide lightweight objects (``SeedService`` / ``SeedProject`` / ...) whose
   attributes mirror the ORM models, so templates render identically whether a
   row came from Postgres or from here. This is what powers the fully-designed
   preview *before* a database is connected.
2. Provide ``seed_database()`` to populate a fresh Postgres database with the
   same starter content, so /admin has something to edit on day one.

All copy is original to OneBuildSolution.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime

from .media import IMG
from .models import ProjectCategory


# --------------------------------------------------------------------------
# Lightweight seed objects (attribute-compatible with the ORM models)
# --------------------------------------------------------------------------
@dataclass
class SeedService:
    name: str
    slug: str
    tagline: str
    description: str
    image_url: str
    icon: str
    order: int = 0


@dataclass
class SeedProject:
    title: str
    slug: str
    category: ProjectCategory
    location: str
    year: str
    summary: str
    description: str
    before_image_url: str | None = None
    after_image_url: str | None = None
    gallery: list[str] = field(default_factory=list)
    testimonial: str | None = None
    testimonial_author: str | None = None
    is_featured: bool = False
    order: int = 0

    @property
    def gallery_urls(self) -> str:
        return "\n".join(self.gallery)

    @property
    def cover_image_url(self) -> str | None:
        return (
            self.after_image_url
            or self.before_image_url
            or (self.gallery[0] if self.gallery else None)
        )


# --------------------------------------------------------------------------
# Services
# --------------------------------------------------------------------------
SERVICES: list[SeedService] = [
    SeedService(
        name="Construction",
        slug="construction",
        tagline="Ground-up builds, engineered to last.",
        description=(
            "From foundation to final inspection, we deliver structures that are "
            "true to the drawing and built to code. Our crews handle site prep, "
            "framing, and structural finishes with the precision of people who "
            "sign their name to the work."
        ),
        image_url=IMG["constr_roof"],
        icon="steel",
        order=1,
    ),
    SeedService(
        name="Interior Design",
        slug="interior-design",
        tagline="Spaces that feel considered, not decorated.",
        description=(
            "We design interiors around how you actually live and work — light, "
            "flow, and materials chosen to age well. Every finish, fixture, and "
            "line of joinery is specified in-house and installed by the same team "
            "that drew it."
        ),
        image_url=IMG["living_warm"],
        icon="oak",
        order=2,
    ),
    SeedService(
        name="Renovation",
        slug="renovation",
        tagline="Rework the bones, keep the character.",
        description=(
            "Whole-home remodels and targeted upgrades that respect what's worth "
            "keeping and rebuild what isn't. We manage the messy middle — "
            "demolition, structure, and mechanicals — so the reveal is the only "
            "surprise you get."
        ),
        image_url=IMG["home_renovated"],
        icon="renovation",
        order=3,
    ),
]

# Extended copy for the /services/{slug} detail pages. Keyed by slug; merged on
# top of the base Service so it works for DB-backed rows too.
SERVICE_DETAILS: dict[str, dict] = {
    "construction": {
        "intro": (
            "Building is where our name comes from. We self-perform the structural "
            "work that most firms subcontract, which means one accountable team "
            "from the first survey stake to the certificate of occupancy."
        ),
        "capabilities": [
            "Site preparation, excavation & foundations",
            "Structural framing — RCC, steel & masonry",
            "Envelope, roofing & waterproofing",
            "Mechanical, electrical & plumbing coordination",
            "Code compliance, inspections & sign-off",
        ],
        "outcome": "A structure that passes every inspection and still feels right ten years on.",
        "image": IMG["steel_frame"],
    },
    "interior-design": {
        "intro": (
            "Our design studio works in the same building as our carpenters. That "
            "closeness is deliberate — it means what we specify is what gets built, "
            "down to the reveal on a cabinet edge."
        ),
        "capabilities": [
            "Space planning & spatial concept",
            "Material, finish & lighting schemes",
            "Bespoke joinery & millwork",
            "Furniture, fixtures & equipment (FF&E)",
            "Styling & final handover",
        ],
        "outcome": "Rooms that photograph beautifully and live even better.",
        "image": IMG["kitchen_1"],
    },
    "renovation": {
        "intro": (
            "Renovation is equal parts detective work and craft. We open the walls, "
            "understand the building, and rebuild with modern performance while "
            "protecting the character that made it worth saving."
        ),
        "capabilities": [
            "Structural assessment & feasibility",
            "Selective demolition & make-safe",
            "Layout reconfiguration & extensions",
            "Systems upgrades — insulation, HVAC, electrical",
            "Finish carpentry & restoration",
        ],
        "outcome": "The home you already love, working the way it always should have.",
        "image": IMG["kitchen_white"],
    },
}


# --------------------------------------------------------------------------
# Projects
# --------------------------------------------------------------------------
PROJECTS: list[SeedProject] = [
    SeedProject(
        title="Ridgeline Structural Frame",
        slug="ridgeline-structural-frame",
        category=ProjectCategory.construction,
        location="Hinjewadi, Pune",
        year="2025",
        summary="A four-storey mixed-use frame delivered two weeks ahead of schedule.",
        description=(
            "OneBuildSolution was brought in to erect the primary structure for a "
            "mixed-use block on a tight urban infill lot. We sequenced steel "
            "delivery around a live street, poured decks on a seven-day cycle, and "
            "handed the envelope over to fit-out crews ahead of program."
        ),
        before_image_url=IMG["crane"],
        after_image_url=IMG["constr_roof"],
        gallery=[IMG["steel_frame"], IMG["architecture"], IMG["crane"]],
        testimonial="They ran the most organised site we've worked on in fifteen years of development.",
        testimonial_author="Rajesh Iyer, Ridgeline Developers",
        is_featured=True,
        order=1,
    ),
    SeedProject(
        title="Copperleaf Residence",
        slug="copperleaf-residence",
        category=ProjectCategory.interior_design,
        location="Koregaon Park, Pune",
        year="2025",
        summary="A warm, oak-led interior for a young family's forever home.",
        description=(
            "A ground-up interior scheme built around white oak, lime plaster, and "
            "brushed brass. We planned the whole ground floor as one connected "
            "space, then softened it with layered lighting and custom joinery that "
            "hides the clutter of family life."
        ),
        after_image_url=IMG["living_warm"],
        gallery=[IMG["living_warm"], IMG["living_1"], IMG["bedroom"], IMG["dining"]],
        testimonial="Every room feels like us. We didn't know a house could feel this settled so quickly.",
        testimonial_author="The Deshpande Family",
        is_featured=True,
        order=2,
    ),
    SeedProject(
        title="Maple & Ash Kitchen",
        slug="maple-and-ash-kitchen",
        category=ProjectCategory.renovation,
        location="Kothrud, Pune",
        year="2024",
        summary="A dark, dated galley reborn as a bright open kitchen.",
        description=(
            "We took a closed-off 1990s galley back to the studs, moved a "
            "non-structural wall, and rebuilt it as a light-filled kitchen with a "
            "full-height pantry and a stone island sized for homework and hosting "
            "alike."
        ),
        before_image_url=IMG["kitchen_1"],
        after_image_url=IMG["kitchen_white"],
        gallery=[IMG["kitchen_white"], IMG["kitchen_1"], IMG["dining"]],
        testimonial="The before-and-after still stops us in the doorway. Worth every day of dust.",
        testimonial_author="Priya & Sameer Kulkarni",
        is_featured=True,
        order=3,
    ),
    SeedProject(
        title="Kharadi Business Park Workspace",
        slug="kharadi-business-park-workspace",
        category=ProjectCategory.construction,
        location="Kharadi, Pune",
        year="2024",
        summary="A shell-and-core office fit-out for a 40-person studio.",
        description=(
            "Base-build construction and fit-out for a studio office in Pune's "
            "Kharadi IT corridor. We delivered the core, then built out flexible "
            "floors with exposed services and acoustic zoning for focus and "
            "collaboration."
        ),
        after_image_url=IMG["office"],
        gallery=[IMG["office"], IMG["architecture"]],
        is_featured=False,
        order=4,
    ),
    SeedProject(
        title="The Foundry Loft",
        slug="the-foundry-loft",
        category=ProjectCategory.interior_design,
        location="Kalyani Nagar, Pune",
        year="2024",
        summary="Industrial bones, softened with warm minimalism.",
        description=(
            "An interior scheme for a converted foundry loft that leans into the "
            "raw structure — steel columns and concrete — while introducing warmth "
            "through timber, textile, and a restrained material palette."
        ),
        after_image_url=IMG["interior_a"],
        gallery=[IMG["interior_a"], IMG["interior_c"], IMG["living_1"]],
        testimonial="They understood the building better than we did and let it speak.",
        testimonial_author="Owner, The Foundry Loft",
        is_featured=False,
        order=5,
    ),
    SeedProject(
        title="Elmwood Transformation",
        slug="elmwood-transformation",
        category=ProjectCategory.renovation,
        location="Baner, Pune",
        year="2023",
        summary="A tired suburban home rebuilt inside and out.",
        description=(
            "A whole-home renovation: re-roof, re-clad, reconfigured layout, and a "
            "complete interior refit. We kept the footprint and the mature garden, "
            "and replaced everything in between with a warmer, better-performing "
            "home."
        ),
        before_image_url=IMG["home_exterior"],
        after_image_url=IMG["home_renovated"],
        gallery=[IMG["home_renovated"], IMG["interior_b"], IMG["bedroom"]],
        testimonial="From dated to dream in eleven weeks. Communication was flawless throughout.",
        testimonial_author="The Joshi Family",
        is_featured=True,
        order=6,
    ),
    SeedProject(
        title="Cedar Point Extension",
        slug="cedar-point-extension",
        category=ProjectCategory.construction,
        location="Bavdhan, Pune",
        year="2023",
        summary="A structural rear extension that doubled the living space.",
        description=(
            "Design and construction of a double-height rear extension with a "
            "structural steel frame and a glazed gable, connecting the original "
            "house to the garden it had always ignored."
        ),
        before_image_url=IMG["modern_house"],
        after_image_url=IMG["house_blue"],
        gallery=[IMG["house_blue"], IMG["architecture"]],
        is_featured=False,
        order=7,
    ),
    SeedProject(
        title="Slate & Oak Apartment",
        slug="slate-and-oak-apartment",
        category=ProjectCategory.interior_design,
        location="Viman Nagar, Pune",
        year="2023",
        summary="A compact city apartment that lives twice its size.",
        description=(
            "A full interior for a compact downtown apartment, using built-in "
            "storage, a tight material palette of slate and oak, and mirror-backed "
            "joinery to borrow light and square footage."
        ),
        after_image_url=IMG["interior_b"],
        gallery=[IMG["interior_b"], IMG["interior_c"], IMG["dining"]],
        is_featured=False,
        order=8,
    ),
]


# --------------------------------------------------------------------------
# Team (model + CMS only — no public page unless the client asks for one)
# --------------------------------------------------------------------------
@dataclass
class SeedTeamMember:
    name: str
    role: str
    bio: str
    photo_url: str | None = None
    order: int = 0


TEAM: list[SeedTeamMember] = [
    SeedTeamMember(
        name="Arvind Kulkarni",
        role="Founder & Master Builder",
        bio="Thirty years on site and in the drawing room. Arvind keeps every build honest to the plan.",
        order=1,
    ),
    SeedTeamMember(
        name="Anjali Deshpande",
        role="Head of Interior Design",
        bio="Leads the design studio. Believes a room isn't finished until it works before it's beautiful.",
        order=2,
    ),
    SeedTeamMember(
        name="Rohan Mehta",
        role="Construction Director",
        bio="Runs our sites and schedules. The reason projects hand over on time.",
        order=3,
    ),
]


# --------------------------------------------------------------------------
# Blog / news
# --------------------------------------------------------------------------
@dataclass
class SeedPost:
    title: str
    slug: str
    excerpt: str
    body: str
    cover_image_url: str
    author: str
    published_at: str  # display string (seed data isn't a real datetime)
    is_published: bool = True


POSTS: list[SeedPost] = [
    SeedPost(
        title="How we price a construction project — and why the estimate takes a week",
        slug="how-we-price-a-construction-project",
        excerpt=(
            "A good estimate isn't a guess — it's a week of measuring, sourcing, "
            "and stress-testing a schedule before we put a number in front of you."
        ),
        body=(
            "Clients are sometimes surprised that our estimates take a week rather "
            "than a phone call. Here's what happens in that week.\n\n"
            "We start with a site visit and a measured survey, not just the drawings "
            "you hand us — structures rarely match the plan exactly, and the gap is "
            "where budgets go wrong. From there we price materials against current "
            "supplier quotes rather than a rate card, because timber and steel "
            "pricing moves month to month.\n\n"
            "Then we build a real schedule: trade sequencing, inspection windows, "
            "and a buffer for the delays monsoon season guarantees. Only once "
            "that schedule holds together do we put a number on paper. It's slower "
            "than a rough guess, but it's a number we'll actually stand behind."
        ),
        cover_image_url=IMG["constr_workers"],
        author="Rohan Mehta",
        published_at="March 2026",
    ),
    SeedPost(
        title="Five interior materials that actually age well in a busy family home",
        slug="materials-that-age-well",
        excerpt=(
            "Trend-proof doesn't mean boring. Here are the finishes we keep "
            "specifying for clients with kids, pets, and real life happening indoors."
        ),
        body=(
            "Every client asks some version of the same question: what's going to "
            "look tired in five years? After a decade of specifying finishes for "
            "working households, here's what holds up.\n\n"
            "Quartz over marble in kitchens — the look is close enough, and it "
            "shrugs off wine and lemon juice. Engineered white oak flooring, which "
            "hides the scratches a natural finish would show. Lime-washed plaster "
            "walls instead of flat paint, because the texture forgives scuffs. "
            "Brushed brass hardware, which develops a patina rather than showing "
            "every fingerprint. And in the bathroom, large-format porcelain tile — "
            "fewer grout lines means less to maintain.\n\n"
            "None of these are exotic. They're just the materials that still look "
            "considered after the first birthday party leaves a mark on the wall."
        ),
        cover_image_url=IMG["kitchen_white"],
        author="Anjali Deshpande",
        published_at="February 2026",
    ),
    SeedPost(
        title="Renovating an occupied home: how we keep a family living through the work",
        slug="renovating-an-occupied-home",
        excerpt=(
            "Not every renovation client can move out. Here's how we sequence a "
            "project so a household can keep functioning around the dust."
        ),
        body=(
            "Most of our renovation clients stay in the house while we work — moving "
            "out for months isn't realistic for a lot of families. That changes how "
            "we sequence a job.\n\n"
            "We isolate work zones with temporary partitions and negative-air "
            "setups so dust doesn't migrate to the rooms still in use. Kitchens are "
            "usually the hardest case, so we build a temporary cooking station — a "
            "folding table, a hot plate, a mini-fridge — before we ever disconnect "
            "the real one. We also front-load the noisy, disruptive work (demolition, "
            "framing) into the first few weeks and push the quieter finish trades "
            "later, so the loudest phase is also the shortest.\n\n"
            "It takes more planning than a vacant-house renovation, but it means our "
            "clients don't have to choose between the project and their routine."
        ),
        cover_image_url=IMG["home_renovated"],
        author="Arvind Kulkarni",
        published_at="January 2026",
    ),
]


# --------------------------------------------------------------------------
# Static brand content (not database-backed — this is copy, not data)
# --------------------------------------------------------------------------
STATS = [
    {"value": 240, "suffix": "+", "label": "Projects delivered"},
    {"value": 18, "suffix": "", "label": "Years building & designing"},
    {"value": 94, "suffix": "%", "label": "Repeat & referral clients"},
]

ABOUT = {
    "eyebrow": "Who we are",
    "heading": "One team for the structure and the space.",
    "lede": (
        "Most projects are handed between a builder and a designer, and the seams "
        "always show. OneBuildSolution was founded to close that gap — structural "
        "construction and interior design under one roof, one contract, one "
        "accountable team."
    ),
    "body": (
        "We're builders who care about how a room feels, and designers who "
        "understand how a wall stands up. That combination lets us make decisions "
        "early — where the light lands, how the joinery meets the floor — that a "
        "handoff would leave to chance."
    ),
    "tabs": {
        "History": (
            "OneBuildSolution started in 2008 as a two-person site crew and grew "
            "by referral. When clients kept asking us to finish what we built, we "
            "built a design studio to match the build team — and never looked back."
        ),
        "Mission": (
            "To deliver buildings and interiors that are structurally honest and "
            "genuinely liveable, from a single team that owns the whole outcome — "
            "no finger-pointing, no seams between trades."
        ),
        "Vision": (
            "A world where 'the builder' and 'the designer' aren't two phone "
            "numbers. We want integrated design-build to be the default for anyone "
            "who cares how their space is made."
        ),
    },
}

FAQS = [
    {
        "q": "Do you handle both the build and the interior design?",
        "a": "Yes — that's the whole point of OneBuildSolution. Structural construction and interior design sit under one roof, one contract and one project manager, so nothing gets lost in the handoff between trades.",
    },
    {
        "q": "How do you price a project?",
        "a": "After an initial consultation and site visit we prepare a detailed, itemised estimate — no vague ballparks. You'll see where every rupee goes before any work begins, and we flag anything that could move the number.",
    },
    {
        "q": "What areas do you serve?",
        "a": "We're based in Pune and work throughout Pune and the wider Pune Metropolitan Region. For larger builds we travel further — tell us where your project is and we'll let you know honestly whether we're the right fit.",
    },
    {
        "q": "How long does a typical project take?",
        "a": "It depends on scope: a focused interior or kitchen renovation can run 6–12 weeks, while a ground-up build spans several months. We give you a realistic schedule up front and keep you updated at every milestone.",
    },
    {
        "q": "Are you licensed and insured?",
        "a": "Fully. We carry general liability cover and workmen's compensation insurance for every site, and every build is delivered to code and independently inspected. Documentation is available on request.",
    },
    {
        "q": "Can you work with my architect or existing drawings?",
        "a": "Absolutely. We're happy to build to another firm's drawings, or to take a project from a blank page. Either way, our design and build teams work together so buildability is considered from day one.",
    },
]

PROCESS = [
    {
        "number": "01",
        "title": "Consult & Blueprint",
        "description": "We listen, survey the site, and turn your brief into a costed, buildable plan before a single wall moves.",
    },
    {
        "number": "02",
        "title": "Design & Specify",
        "description": "Structure and interiors are designed together, so every finish, fixture, and load path is resolved on paper first.",
    },
    {
        "number": "03",
        "title": "Build & Craft",
        "description": "One accountable crew builds it — self-performing the structural work and the finish carpentry that defines the space.",
    },
    {
        "number": "04",
        "title": "Finish & Handover",
        "description": "We snag, clean, and walk you through every detail, then stand behind the work long after the keys change hands.",
    },
]


# --------------------------------------------------------------------------
# Database seeding
# --------------------------------------------------------------------------
def seed_rows() -> list[tuple[type, dict]]:
    """Every starter row as ``(model class, column values)``.

    The single source for both ``seed_database()`` and the generated
    ``supabase/seed.sql`` (see ``scripts/export_supabase_sql.py``).
    """
    from .models import Post, Project, Service, TeamMember

    rows: list[tuple[type, dict]] = []
    for s in SERVICES:
        rows.append(
            (
                Service,
                {
                    "name": s.name,
                    "slug": s.slug,
                    "tagline": s.tagline,
                    "description": s.description,
                    "image_url": s.image_url,
                    "icon": s.icon,
                    "order": s.order,
                },
            )
        )
    for p in PROJECTS:
        rows.append(
            (
                Project,
                {
                    "title": p.title,
                    "slug": p.slug,
                    "category": p.category,
                    "location": p.location,
                    "year": p.year,
                    "summary": p.summary,
                    "description": p.description,
                    "before_image_url": p.before_image_url,
                    "after_image_url": p.after_image_url,
                    "gallery_urls": p.gallery_urls,
                    "testimonial": p.testimonial,
                    "testimonial_author": p.testimonial_author,
                    "is_featured": p.is_featured,
                    "order": p.order,
                },
            )
        )
    for m in TEAM:
        rows.append(
            (
                TeamMember,
                {
                    "name": m.name,
                    "role": m.role,
                    "bio": m.bio,
                    "photo_url": m.photo_url,
                    "order": m.order,
                },
            )
        )
    for post in POSTS:
        rows.append(
            (
                Post,
                {
                    "title": post.title,
                    "slug": post.slug,
                    "excerpt": post.excerpt,
                    "body": post.body,
                    "cover_image_url": post.cover_image_url,
                    "author": post.author,
                    "is_published": post.is_published,
                    # "March 2026" -> a real date, so seeded posts sort
                    # chronologically rather than all sharing the insert time.
                    "published_at": datetime.strptime(post.published_at, "%B %Y"),
                },
            )
        )
    return rows


async def seed_database() -> None:
    """Populate an empty database with the starter content above.

    Safe to run repeatedly: it no-ops if any Service rows already exist.
    """
    from sqlalchemy import select

    from .database import async_session_maker
    from .models import Service

    if async_session_maker is None:
        return

    async with async_session_maker() as session:
        if await session.scalar(select(Service).limit(1)) is not None:
            return
        for model, values in seed_rows():
            session.add(model(**values))
        await session.commit()
