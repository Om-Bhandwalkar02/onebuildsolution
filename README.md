# OneBuildSolution

Website for **OneBuildSolution**, a construction and interior design company in
Pune, India. *"We build the structure. We design the space."*

A single **FastAPI** app that renders **Jinja2** templates, styled with
**Tailwind CSS**, animated with **GSAP + Lenis**, made interactive with
**Alpine.js**, and edited through a **SQLAdmin** CMS at `/admin`. It is hosted on
**Vercel** (as a Python function) with **Supabase** providing Postgres and file
storage.

> The public site also runs with **no database at all** — pages fall back to
> bundled seed content — so you can preview the design before Supabase exists.

## Contents

- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Local development](#local-development)
- [Deploying: Supabase + Vercel](#deploying-supabase--vercel)
- [Environment variables](#environment-variables)
- [The CMS](#the-cms-admin)
- [Database changes](#database-changes)
- [Email](#email)
- [Features](#features)
- [Linting & formatting](#linting--formatting)

## Architecture

| Concern        | Choice                                                         |
|----------------|----------------------------------------------------------------|
| App            | FastAPI + Jinja2 (one app, server-rendered)                    |
| Hosting        | Vercel — Python function for the app, CDN for `public/`        |
| Database       | Supabase Postgres, async SQLAlchemy 2.0 + asyncpg              |
| Uploads        | Supabase Storage (public bucket)                               |
| Migrations     | Alembic (also exported as SQL for the Supabase SQL editor)     |
| CMS            | SQLAdmin at `/admin`                                           |
| Styling        | Tailwind CSS 3, compiled to `public/static/css/output.css`     |
| Email          | Resend or SMTP                                                 |

Static files live in `public/static/` and are served by Vercel's CDN, so CSS and
JS never invoke the Python function. Locally the app serves the same folder.

## Project structure

```
app/
  main.py            app, middleware, routers, admin mount
  config.py          environment-driven settings
  database.py        async engine (Supabase pooler aware)
  models.py          SQLAlchemy models
  content.py         data access, with seed-data fallback
  seed_data.py       starter content (also the source of supabase/seed.sql)
  estimator.py       quote wizard options and INR pricing
  storage.py         Supabase Storage uploads
  email_utils.py     Resend / SMTP notifications
  admin.py           SQLAdmin views + login
  admin_templates/   branded SQLAdmin base template
  routers/           pages, services, projects, blog, estimate, contact
  templates/         Jinja2 templates and partials
public/static/       css/ (Tailwind source + compiled), js/
alembic/             migrations
supabase/            schema.sql, seed.sql, storage.sql (generated / one-off SQL)
scripts/             export_supabase_sql.py
pyproject.toml       ruff config + Vercel entrypoint
vercel.json          region and cache headers
```

## Local development

Requires Python 3.12+. Node is not needed — the compiled CSS is committed.

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

Open <http://localhost:8000>. With no `DATABASE_URL` the site serves seed content
and `/admin` is off. To try the CMS locally without Supabase, create a `.env`:

```
DATABASE_URL=sqlite+aiosqlite:///./dev.db
ADMIN_PASSWORD=choose-something
```

The tables and starter content are created on first boot (`AUTO_INIT_DB`).

**Changing templates or the theme?** Rebuild the stylesheet:

```bash
npm install && npm run build:css      # or: npm run watch:css
```

Without Node, download the standalone Tailwind CLI (v3.4) and run:
`tailwindcss -c tailwind.config.js -i public/static/css/input.css -o public/static/css/output.css --minify`

## Deploying: Supabase + Vercel

Do Supabase first, then Vercel.

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com). Pick the region
   closest to your visitors (for Pune, **South Asia / Mumbai**) and save the
   database password. A password of letters and digits avoids URL-encoding
   problems later.
2. **SQL Editor** → paste all of [`supabase/schema.sql`](supabase/schema.sql) →
   **Run**. This creates the tables, enables Row Level Security, and records the
   migration state for Alembic.
3. Paste [`supabase/seed.sql`](supabase/seed.sql) → **Run** to load the starter
   projects, services, team and posts (re-running does nothing).
4. *(For CMS image uploads)* paste [`supabase/storage.sql`](supabase/storage.sql)
   → **Run** to create the public `media` bucket.
5. Click **Connect** at the top of the dashboard and copy the **Transaction
   pooler** connection string (port **6543**). Use the pooler, not the "Direct
   connection": Vercel can only reach Supabase over IPv4, and the pooler is the
   IPv4 option. Replace `[YOUR-PASSWORD]` with the real password.
6. *(For uploads)* **Project Settings → API**: copy the **Project URL** and the
   **service_role** key. The service role key is a secret — it goes only into
   Vercel's environment variables, never into the code or the browser.

### 2. Vercel

1. Push this repository to GitHub, then **Add New → Project** in Vercel and
   import it. Framework preset: **FastAPI** (auto-detected; **Other** also works). Leave build and output settings empty.
2. Add the environment variables below (Settings → Environment Variables) for
   **Production** *and* **Preview**.
3. **Deploy.** Vercel installs `requirements.txt` and runs `app.main:app`
   (configured in `pyproject.toml`). The function runs in Mumbai (`bom1`).
4. Set `SITE_URL` to the final address (the `*.vercel.app` URL or your custom
   domain), then redeploy. Add a custom domain under Settings → Domains.

`/admin` stays **disabled** until `SECRET_KEY` and `ADMIN_PASSWORD` are changed
from their placeholders — check the function logs if it returns 404.

**Limits to know:** request bodies are capped at 4.5 MB on Vercel, so CMS image
uploads are limited to 4 MB (pasting an image URL has no limit).

## Environment variables

Full annotated list in [`.env.example`](.env.example).

| Variable | Required | Purpose |
|----------|----------|---------|
| `DATABASE_URL` | yes | Supabase **transaction pooler** string (port 6543) |
| `SECRET_KEY` | yes | Signs the admin session cookie — long random value |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | yes | `/admin` login |
| `SITE_URL` | yes | Public URL, used in the sitemap and structured data |
| `CONTACT_EMAIL` / `CONTACT_PHONE` / `CONTACT_ADDRESS` | no | Shown on the site |
| `EMAIL_TO` / `EMAIL_FROM` | no | Notification addresses |
| `RESEND_API_KEY` *or* `SMTP_*` | no | Email backend; leads are saved without it |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | no | CMS image uploads |
| `SUPABASE_STORAGE_BUCKET` | no | Bucket name (default `media`) |

Generate a secret: `python -c "import secrets; print(secrets.token_urlsafe(48))"`

## The CMS (`/admin`)

Log in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`. Manage **Services**,
**Projects**, **Team** and **Blog / News**, and review **Enquiries** and **Quote
Requests** (read-only, exportable to CSV). Image fields accept a pasted URL or an
uploaded file (stored in Supabase Storage).

## Database changes

Supabase's SQL editor is the setup path, but the schema is managed with
**Alembic**, so future changes are migrations:

```bash
# edit app/models.py, then:
alembic revision --autogenerate -m "describe change"
python scripts/export_supabase_sql.py      # refresh supabase/*.sql
```

Apply a new migration to Supabase by pasting the new statements from the
regenerated `supabase/schema.sql`, or run `alembic upgrade head` with
`DATABASE_URL` set to the **Session pooler** string (port 5432, IPv4) — Alembic
uses a sync driver and can't use the transaction pooler.

Row Level Security is enabled on every table with no policies. The app connects
directly to Postgres as the owning role (which bypasses RLS), so nothing changes
for it, while Supabase's auto-generated Data API can read none of the lead data.

## Email

On a successful contact or quote submission the owner (`EMAIL_TO`) is notified.
Configure one backend: **Resend** (`RESEND_API_KEY`) or **SMTP** (`SMTP_HOST`,
`SMTP_USERNAME`, `SMTP_PASSWORD`). Without either, submissions are still saved —
check them in `/admin`.

## Features

- Hero with an auto-sweeping structure↔design divider, parallax, and intro.
- Smooth scrolling (Lenis + GSAP ScrollTrigger), staggered reveals, count-up
  stats, scroll progress and scroll-spy navigation.
- Filterable project grid; project pages with before/after compare slider and a
  gallery lightbox.
- **Get a Quote** — a four-step estimator (size → scope → package → contact) that
  returns a ballpark range in ₹ with Indian digit grouping.
- Contact form with inline validation, honeypot, and no-reload submit. Phone is
  required on both forms.
- Team page, blog, FAQ, branded 404, sitemap and `GeneralContractor` structured
  data.
- Responsive down to mobile; keyboard accessible; `prefers-reduced-motion` turns
  all motion off; content stays visible if scripts or CDNs fail.

## Linting & formatting

```bash
ruff check app/ alembic/ scripts/
ruff format app/ alembic/ scripts/
```

## Before you launch

- [ ] `SECRET_KEY` and `ADMIN_PASSWORD` set to real values.
- [ ] `/admin` loads and shows the seeded content.
- [ ] Email configured; send a test enquiry and a test quote.
- [ ] Replace placeholder copy and stock photos with real project content.
- [ ] `CONTACT_*` set to the real phone, email and address.
- [ ] `SITE_URL` set to the production address; custom domain added.
