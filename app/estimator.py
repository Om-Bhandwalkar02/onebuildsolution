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

# Base ranges in INR. Rough, illustrative figures for a Pune-based build —
# not a real rate card.
BASE_RANGES: dict[tuple[ProjectCategory, str], tuple[int, int]] = {
    (ProjectCategory.construction, "under-1500"): (18_00_000, 24_00_000),
    (ProjectCategory.construction, "1500-2500"): (30_00_000, 44_00_000),
    (ProjectCategory.construction, "2500-4000"): (52_00_000, 71_50_000),
    (ProjectCategory.construction, "4000-plus"): (85_00_000, 1_20_00_000),
    (ProjectCategory.interior_design, "studio"): (80_000, 1_50_000),
    (ProjectCategory.interior_design, "1-bed"): (4_00_000, 7_00_000),
    (ProjectCategory.interior_design, "2-bed"): (7_00_000, 12_00_000),
    (ProjectCategory.interior_design, "3-bed"): (11_00_000, 18_00_000),
    (ProjectCategory.interior_design, "4-bed-plus"): (16_00_000, 28_00_000),
    (ProjectCategory.renovation, "single-room"): (1_50_000, 3_50_000),
    (ProjectCategory.renovation, "multi-room"): (4_00_000, 8_00_000),
    (ProjectCategory.renovation, "whole-home"): (9_00_000, 18_00_000),
    (ProjectCategory.renovation, "exterior-addition"): (10_00_000, 22_00_000),
}

# --- Step 2: scope checklist (options + a flat INR add-on per selection) ---
SCOPE_OPTIONS: dict[ProjectCategory, list[Option]] = {
    ProjectCategory.construction: [
        Option("foundation", "Foundation & structure"),
        Option("structure-roof", "RCC structure & roofing"),
        Option("mep", "Electrical & plumbing rough-in"),
        Option("envelope", "Exterior walls & windows"),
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
        Option("systems", "Systems upgrade (electrical / plumbing)"),
    ],
}

SCOPE_INCREMENT: dict[ProjectCategory, int] = {
    ProjectCategory.construction: 3_00_000,
    ProjectCategory.interior_design: 40_000,
    ProjectCategory.renovation: 80_000,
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
    """Return a (low, high) ballpark INR range. Not a real bid."""
    base_low, base_high = BASE_RANGES[(category, size_value)]
    increment = SCOPE_INCREMENT[category] * len(scope_values)
    multiplier = PACKAGE_MULTIPLIER.get(package_value, 1.0)

    low = (base_low + increment) * multiplier
    high = (base_high + increment) * multiplier

    step = 50_000 if category == ProjectCategory.construction else 10_000
    return round_to(low, step), round_to(high, step)


def format_inr(value: int) -> str:
    """Format a whole-rupee amount using Indian digit grouping: 1234567 ->
    '₹12,34,567' (the last three digits, then groups of two)."""
    sign = "-" if value < 0 else ""
    digits = str(abs(int(value)))
    if len(digits) <= 3:
        grouped = digits
    else:
        head, tail = digits[:-3], digits[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        if head:
            parts.insert(0, head)
        grouped = ",".join([*parts, tail])
    return f"{sign}₹{grouped}"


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
