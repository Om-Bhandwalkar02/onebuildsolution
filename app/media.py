"""Verified, license-safe image URLs and responsive-image helpers.

Every URL below was checked to return HTTP 200 from the Pexels / Unsplash CDNs.
Both licenses permit free commercial use without attribution, so they are safe
for a live business site. Widths are driven by a ``w=`` query param, which the
``srcset`` / ``sized`` Jinja globals rewrite to build responsive variants.

Replace any of these with the client's own project photography via the /admin
CMS (paste a URL, or upload — uploads go to Cloudinary, see app/storage.py).
"""

from __future__ import annotations

import re

_WIDTHS = (480, 768, 1200, 1600)


def _pexels(slug: str) -> str:
    return f"https://images.pexels.com/photos/{slug}.jpeg?auto=compress&cs=tinysrgb&w=1200"


def _unsplash(photo: str) -> str:
    return f"https://images.unsplash.com/{photo}?auto=format&fit=crop&w=1200&q=68"


# --- Verified images (content confirmed by eye where used against a label) ---
IMG = {
    # Construction (verified subjects)
    "constr_roof": _pexels("159306/construction-site-build-construction-work-159306"),
    "constr_workers": _pexels("1216589/pexels-photo-1216589"),
    "steel_frame": _pexels("8961065/pexels-photo-8961065"),
    "crane": _unsplash("photo-1523217582562-09d0def993a6"),
    "architecture": _unsplash("photo-1487958449943-2429e8be8625"),
    "office": _unsplash("photo-1497366216548-37526070297c"),
    "modern_house": _unsplash("photo-1512917774080-9991f1c4c750"),
    "house_blue": _unsplash("photo-1580587771525-78b9dba3b914"),
    # Interior (verified subjects)
    "living_warm": _pexels("1571460/pexels-photo-1571460"),
    "living_1": _pexels("259588/pexels-photo-259588"),
    "kitchen_white": _pexels("2724749/pexels-photo-2724749"),
    "kitchen_1": _pexels("1080721/pexels-photo-1080721"),
    "bedroom": _pexels("1866149/pexels-photo-1866149"),
    "dining": _pexels("1571453/pexels-photo-1571453"),
    "interior_a": _unsplash("photo-1600585154340-be6161a56a0c"),
    "interior_b": _unsplash("photo-1600607687939-ce8a6c25118c"),
    "interior_c": _unsplash("photo-1600566753086-00f18fb6b3ea"),
    # Renovation / exteriors (verified subjects)
    "home_exterior": _pexels("210617/pexels-photo-210617"),
    "home_renovated": _pexels("280229/pexels-photo-280229"),
}


def img(key: str) -> str:
    return IMG[key]


def sized(url: str | None, width: int) -> str:
    """Return ``url`` with its width query param set to ``width``.

    Returns "" for a missing URL so templates never render ``src="None"``.
    """
    if not url:
        return ""
    if "w=" in url:
        return re.sub(r"w=\d+", f"w={width}", url)
    return url


def srcset(url: str | None, widths: tuple[int, ...] = _WIDTHS) -> str:
    """Build a ``srcset`` string from a URL that carries a ``w=`` param.

    Works for both Pexels and Unsplash URLs, and for any admin-pasted URL that
    includes a ``w=`` query param. Returns "" when no variants apply (so the
    attribute renders empty rather than the literal string "None").
    """
    if not url or "w=" not in url:
        return ""
    return ", ".join(f"{re.sub(r'w=\\d+', f'w={w}', url)} {w}w" for w in widths)
