"""Configuration and pricing logic for the /estimate wizard.

The numbers here produce a *ballpark* range for lead-qualification purposes —
they are not a real bid. The wizard and the success screen both say so
explicitly. Keeping all of this in one module means the wizard steps, the
server-side validation, and the estimate math can never drift out of sync.
"""

from __future__ import annotations

from dataclasses import dataclass

from .models import ProjectCategory

CATEGORY_LABELS = {
    ProjectCategory.construction: "Construction",
    ProjectCategory.interior_design: "Interior Design",
    ProjectCategory.renovation: "Renovation",
}

CATEGORY_TAGLINES = {
    ProjectCategory.construction: "Ground-up builds and structural additions.",
    ProjectCategory.interior_design: "A full interior scheme for your home.",
    ProjectCategory.renovation: "Rework what's there without starting over.",
}


@dataclass(frozen=True)
class Option:
    value: str
    label: str
    sublabel: str = ""


# --- Step 1: project size (options + base $ range per category+size) ------
SIZE_OPTIONS: dict[ProjectCategory, list[Option]] = {
    ProjectCategory.construction: [
        Option("under-1500", "Under 1,500 sq ft", "A compact single-storey build"),
        Option("1500-2500", "1,500–2,500 sq ft", "A typical single-family home"),
        Option("2500-4000", "2,500–4,000 sq ft", "A larger family home"),
        Option("4000-plus", "4,000+ sq ft", "A large home or light-commercial build"),
    ],
    ProjectCategory.interior_design: [
        Option("studio", "Studio / 1 room", "A single room refresh"),
        Option("1-bed", "1 bedroom home", ""),
        Option("2-bed", "2 bedroom home", ""),
        Option("3-bed", "3 bedroom home", ""),
        Option("4-bed-plus", "4+ bedroom home", ""),
    ],
    ProjectCategory.renovation: [
        Option("single-room", "Single room", "e.g. one kitchen or bathroom"),
        Option("multi-room", "Multiple rooms", "A few connected spaces"),
        Option("whole-home", "Whole home", "A full interior renovation"),
        Option("exterior-addition", "Exterior / addition", "Extension, re-clad, or re-roof"),
    ],
}

BASE_RANGES: dict[tuple[ProjectCategory, str], tuple[int, int]] = {
    (ProjectCategory.construction, "under-1500"): (220_000, 320_000),
    (ProjectCategory.construction, "1500-2500"): (320_000, 480_000),
    (ProjectCategory.construction, "2500-4000"): (480_000, 720_000),
    (ProjectCategory.construction, "4000-plus"): (720_000, 1_100_000),
    (ProjectCategory.interior_design, "studio"): (8_000, 15_000),
    (ProjectCategory.interior_design, "1-bed"): (18_000, 32_000),
    (ProjectCategory.interior_design, "2-bed"): (32_000, 55_000),
    (ProjectCategory.interior_design, "3-bed"): (48_000, 80_000),
    (ProjectCategory.interior_design, "4-bed-plus"): (70_000, 120_000),
    (ProjectCategory.renovation, "single-room"): (18_000, 35_000),
    (ProjectCategory.renovation, "multi-room"): (40_000, 75_000),
    (ProjectCategory.renovation, "whole-home"): (90_000, 160_000),
    (ProjectCategory.renovation, "exterior-addition"): (110_000, 200_000),
}

# --- Step 2: scope checklist (options + a flat $ add-on per selection) -----
SCOPE_OPTIONS: dict[ProjectCategory, list[Option]] = {
    ProjectCategory.construction: [
        Option("foundation", "Foundation & structure"),
        Option("framing-roof", "Framing & roofing"),
        Option("mep", "Electrical & plumbing rough-in"),
        Option("envelope", "Exterior envelope & windows"),
        Option("turnkey", "Full turnkey finish"),
    ],
    ProjectCategory.interior_design: [
        Option("living", "Living room"),
        Option("kitchen", "Kitchen"),
        Option("primary-bed", "Primary bedroom"),
        Option("other-beds", "Additional bedrooms"),
        Option("bath", "Bathroom(s)"),
        Option("dining", "Dining area"),
    ],
    ProjectCategory.renovation: [
        Option("demo", "Demolition"),
        Option("structural", "Structural changes"),
        Option("kitchen", "Kitchen"),
        Option("bath", "Bathroom(s)"),
        Option("flooring", "Flooring"),
        Option("systems", "Systems upgrade (electrical / HVAC)"),
    ],
}

SCOPE_INCREMENT: dict[ProjectCategory, int] = {
    ProjectCategory.construction: 35_000,
    ProjectCategory.interior_design: 4_500,
    ProjectCategory.renovation: 9_000,
}

# --- Step 3: package tier (shared across categories) -----------------------
PACKAGES: list[Option] = [
    Option("essential", "Essential", "Quality, code-compliant materials and finishes."),
    Option("premium", "Premium", "Upgraded fixtures, better efficiency, more custom detail."),
    Option("luxury", "Luxury", "Top-tier materials and fully custom architectural detail."),
]

PACKAGE_MULTIPLIER: dict[str, float] = {
    "essential": 1.0,
    "premium": 1.3,
    "luxury": 1.75,
}

# --- Step 4: timeline (shared) ----------------------------------------------
TIMELINE_OPTIONS: list[Option] = [
    Option("asap", "As soon as possible"),
    Option("1-3-months", "1–3 months"),
    Option("3-6-months", "3–6 months"),
    Option("exploring", "Just exploring"),
]


def _label_for(options: list[Option], value: str) -> str | None:
    return next((o.label for o in options if o.value == value), None)


def size_label(category: ProjectCategory, value: str) -> str | None:
    return _label_for(SIZE_OPTIONS[category], value)


def scope_labels(category: ProjectCategory, values: list[str]) -> list[str]:
    opts = SCOPE_OPTIONS[category]
    return [lbl for v in values if (lbl := _label_for(opts, v))]


def package_label(value: str) -> str | None:
    return _label_for(PACKAGES, value)


def timeline_label(value: str) -> str | None:
    return _label_for(TIMELINE_OPTIONS, value)


def round_to(n: float, step: int) -> int:
    return int(round(n / step) * step)


def compute_estimate(
    category: ProjectCategory, size_value: str, scope_values: list[str], package_value: str
) -> tuple[int, int]:
    """Return a (low, high) ballpark USD range. Not a real bid."""
    base_low, base_high = BASE_RANGES[(category, size_value)]
    increment = SCOPE_INCREMENT[category] * len(scope_values)
    multiplier = PACKAGE_MULTIPLIER.get(package_value, 1.0)

    low = (base_low + increment) * multiplier
    high = (base_high + increment) * multiplier

    step = 5_000 if category == ProjectCategory.construction else 500
    return round_to(low, step), round_to(high, step)


def validate_step1(category: ProjectCategory, size_value: str) -> str | None:
    if not size_value or size_value not in {o.value for o in SIZE_OPTIONS[category]}:
        return "Please select a project size."
    return None


def validate_step2(category: ProjectCategory, scope_values: list[str]) -> str | None:
    valid = {o.value for o in SCOPE_OPTIONS[category]}
    if not scope_values or not any(v in valid for v in scope_values):
        return "Please select at least one area."
    return None


def validate_step3(package_value: str) -> str | None:
    if package_value not in PACKAGE_MULTIPLIER:
        return "Please choose a package."
    return None
