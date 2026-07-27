# OneBuildSolution

Production website for **OneBuildSolution** — a construction & interior design
company. *"We build the structure. We design the space."*

A single monolithic **FastAPI** app that renders **Jinja2** templates, styled
with **Tailwind CSS**, animated with **GSAP + ScrollTrigger + Lenis**, made
interactive with **Alpine.js**, backed by **PostgreSQL** (async SQLAlchemy +
Alembic), and edited through a **SQLAdmin** CMS at `/admin`.

> The homepage runs and looks fully designed **without a database** — route
> handlers fall back to bundled seed content — so you can review the design
> before Postgres is wired up.

---

## Table of contents
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Quick start (local)](#quick-start-local)
- [Rebuilding the CSS](#rebuilding-the-css)
- [Database & migrations](#database--migrations)
- [The CMS (`/admin`)](#the-cms-admin)
- [Email notifications](#email-notifications)
- [Image uploads](#image-uploads)
- [Deploying to Railway](#deploying-to-railway)
- [Environment variables](#environment-variables)
- [Accessibility & performance](#accessibility--performance)
- [Before you launch](#before-you-launch)

---

## Tech stack

| Concern        | Choice                                              |
|----------------|-----------------------------------------------------|
| Web framework  | FastAPI (Jinja2 templates, one app)                 |
| Styling        | Tailwind CSS, compiled via the Tailwind CLI         |
| Interactivity  | Alpine.js (tabs, mobile nav, filters, hero divider) |
| Scroll motion  | GSAP + ScrollTrigger, Lenis smooth-scroll (CDN)     |
| Database       | PostgreSQL, async SQLAlchemy 2.0 + asyncpg          |
| Migrations     | Alembic                                             |
| CMS            | SQLAdmin at `/admin` (auth-protected)               |
| Email          | Resend **or** SMTP                                   |
| Media uploads  | Cloudinary                                          |
| Deploy target  | Railway (single service + Postgres plugin)          |

## Project structure

```
app/
  main.py              # app entry point, routers, middleware, admin mount
  config.py            # env-driven settings
  database.py          # async engine + session (optional / graceful no-DB)
  models.py            # SQLAlchemy models
  content.py           # data access with seed-data fallback
  seed_data.py         # bundled starter content + DB seeding
  media.py             # verified image URLs + responsive-image helpers
  email_utils.py       # Resend / SMTP notifications
  storage.py           # Cloudinary uploads for the CMS
  admin.py             # SQLAdmin views + auth
  templating.py        # shared Jinja2 env + globals
  routers/             # pages, services, projects, contact
  templates/           # base, pages, partials/ (hero, sections, form, …)
  static/
    css/input.css      # Tailwind source
    css/output.css     # compiled (committed — no build step needed to deploy)
    js/main.js         # GSAP/Lenis/Alpine wiring + contact-form fetch
alembic/               # migrations
requirements.txt  package.json  tailwind.config.js  .env.example  Procfile  railway.json
```

## Quick start (local)

Requires **Python 3.11+** (3.12 recommended). Node is **not** required — the
compiled `output.css` is committed.

```bash
# 1. Create a virtual environment and install dependencies
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# 2. (Optional) create a .env — the site runs fine without one
cp .env.example .env

# 3. Run it
uvicorn app.main:app --reload
```

Open <http://localhost:8000>. With no `DATABASE_URL`, the site serves seed
content and `/admin` is disabled — perfect for reviewing the design.

## Rebuilding the CSS

`output.css` is committed, so you only need this if you change templates or the
theme. Two options:

**With Node:**
```bash
npm install
npm run build:css      # or: npm run watch:css
```

**Without Node** (uses the standalone Tailwind CLI binary):
```bash
# download tailwindcss(.exe) for your OS from the Tailwind releases page, then:
./tailwindcss -c ./tailwind.config.js -i ./app/static/css/input.css -o ./app/static/css/output.css --minify
```

## Database & migrations

The app works with **or without** a database.

- **No `DATABASE_URL`** → seed content, `/admin` off. Good for design review.
- **With `DATABASE_URL`** → live data + CMS.

`DATABASE_URL` may be `postgres://`, `postgresql://`, or
`postgresql+asyncpg://`; it is normalised automatically.

**Schema options:**

1. **Auto (default):** on startup the app creates tables and seeds starter
   content (`AUTO_INIT_DB=true`). Zero-config; great for a first deploy.
2. **Alembic (recommended for production):** set `AUTO_INIT_DB=false` and run:
   ```bash
   alembic upgrade head
   ```
   To generate new migrations after changing models:
   ```bash
   alembic revision --autogenerate -m "describe change"
   ```
   > If you use Alembic, run `alembic upgrade head` **before** the app first
   > boots (or keep `AUTO_INIT_DB=false`) to avoid table-already-exists clashes.

## The CMS (`/admin`)

Mounted only when a database is configured. Log in with `ADMIN_USERNAME` /
`ADMIN_PASSWORD`. You can manage **Services**, **Projects** and **Team**, and
review **Enquiries** (contact submissions, read-only) — export them to CSV.

**⚠️ Change `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `SECRET_KEY` before launch.**

## Email notifications

On a successful contact submission the owner (`EMAIL_TO`) is notified. Configure
**one** backend:

- **Resend:** set `RESEND_API_KEY` (and a verified `EMAIL_FROM` domain).
- **SMTP:** set `SMTP_HOST` / `SMTP_PORT` / `SMTP_USERNAME` / `SMTP_PASSWORD`.

If neither is set, submissions are still saved; the email step is logged and
skipped. Email sending never blocks or fails the user's request.

## Image uploads

The starter photography hot-links Pexels/Unsplash CDN URLs (free for commercial
use). To use the client's own photos, either **paste an image URL** into any
image field in the CMS, or **upload a file** — uploads go to **Cloudinary**
(set `CLOUDINARY_URL`). Railway's filesystem is ephemeral, so local-disk uploads
are intentionally not supported.

## Deploying to Railway

1. Push this repo to GitHub and create a Railway project from it.
2. Add the **PostgreSQL** plugin. In the web service's Variables tab, add a
   variable named `DATABASE_URL` and set its value to a **reference** to the
   Postgres service's own `DATABASE_URL` (Railway's "Add Reference" picker) —
   this isn't always wired automatically and the app falls back to seed data
   (with `/admin` disabled) until it is.
3. Set service variables (see below): at minimum `SECRET_KEY`,
   `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and your email vars.
4. Start command (already in `Procfile` / `railway.json`):
   ```
   uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips=*
   ```
   `--proxy-headers` is required — without it, Uvicorn doesn't trust Railway's
   `X-Forwarded-Proto` header, so any absolute URLs the app generates (e.g.
   SQLAdmin's own CSS/JS) come out as `http://` on an `https://` page and get
   silently blocked as mixed content, leaving `/admin` completely unstyled.
5. Health check: `/healthz`.

No build step is required (compiled CSS is committed). Nixpacks installs
`requirements.txt` from `.python-version` (3.12); `nixpacks.toml` forces the
Python provider explicitly, since auto-detection can otherwise pick Node
(triggered by the root `package.json`, used only for the optional local
Tailwind CLI) and skip installing Python dependencies entirely.

## Environment variables

See [`.env.example`](.env.example) for the full annotated list. The essentials:

| Variable | Purpose |
|----------|---------|
| `SECRET_KEY` | Session signing — **set a long random value** |
| `DATABASE_URL` | Postgres connection (Railway injects this) |
| `AUTO_INIT_DB` | Auto create+seed on boot (default `true`) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | `/admin` login |
| `EMAIL_TO` / `EMAIL_FROM` | Contact notification addresses |
| `RESEND_API_KEY` *or* `SMTP_*` | Email backend |
| `CLOUDINARY_URL` | CMS image uploads |
| `CONTACT_EMAIL` / `CONTACT_PHONE` / `CONTACT_ADDRESS` | Shown on the site |

## Interactive features

- **Signature hero** — draggable structure↔design divider (native range input →
  clip-path reveal), with light parallax on the background layers.
- **Smooth scrolling** — Lenis wired into GSAP's ticker (includes Lenis's
  required CSS so it never fights the browser), with a scroll-progress bar,
  scroll-spy nav highlighting, and a back-to-top button.
- **Scroll motion** — staggered section entrances, image scale-in reveals,
  count-up stats, and a process timeline whose connector draws in on scroll.
- **Projects** — Alpine category filter; each project page has an interactive
  **before/after drag-to-compare** slider and a **click-to-zoom lightbox**.
- **FAQ** — accessible accordion (pure-CSS grid collapse, no extra plugin).
- **Contact** — inline-validated form that submits via `fetch()` (no reload),
  swapping to a success or error state.

All of the above respect `prefers-reduced-motion` and degrade gracefully if the
animation CDNs are unavailable.

## SEO

- `/sitemap.xml` — generated from live content (static pages + every service and
  project slug); `robots.txt` points at it.
- **Structured data** — `GeneralContractor` JSON-LD (name, contact, address,
  services) on every page for rich local-search results.
- Per-page `<title>` / meta description and Open Graph tags.

Set `SITE_URL` to the production domain so the sitemap and structured data emit
absolute URLs.

## Linting & formatting

```bash
pip install -r requirements-dev.txt
ruff check app/ alembic/
ruff format app/ alembic/
```

Configuration lives in `pyproject.toml`.

## Accessibility & performance

- Fully responsive; the hero divider and nav adapt down to mobile (hamburger).
- Keyboard-accessible: visible focus rings, the hero range slider and project
  filters are operable without a mouse.
- **`prefers-reduced-motion` is respected everywhere** — with it set, the site
  skips straight to the final state with no motion (and no Lenis).
- Images are lazy-loaded (except the hero) with `srcset`; animations use
  transforms only, so there's no layout shift.
- If the animation CDNs fail to load, the page still renders fully (content is
  only hidden once JS confirms it can animate it).

## Before you launch

- [ ] Set `SECRET_KEY`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`.
- [ ] Provision Postgres and confirm `/admin` loads.
- [ ] Configure email (`RESEND_API_KEY` or `SMTP_*`) and send a test enquiry.
- [ ] Replace placeholder copy and swap in the client's real project photos.
- [ ] Update `CONTACT_EMAIL` / `CONTACT_PHONE` / `CONTACT_ADDRESS`.
- [ ] (Optional) Set `CLOUDINARY_URL` if staff will upload images.
- [ ] Point the client's domain at the Railway service.
