# OneBuildSolution

Website for **OneBuildSolution**, a construction and interior design company in
Pune, India. *"We build the structure. We design the space."*

A **static site on Vercel** with **Supabase as the entire backend** â€” no server
of our own. Plain HTML, Tailwind CSS, Alpine.js and GSAP + Lenis on the front;
Supabase Postgres, Auth and Storage behind it.

## Contents

- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Setup: Supabase](#setup-supabase)
- [Setup: Vercel](#setup-vercel)
- [The CMS](#the-cms-admin)
- [Email alerts (optional)](#email-alerts-optional)
- [Local development](#local-development)
- [Editing the site](#editing-the-site)
- [Plans and costs](#plans-and-costs)

## How it works

| Concern     | Choice                                                                    |
|-------------|---------------------------------------------------------------------------|
| Hosting     | Vercel, serving the `public/` folder as static files                      |
| Content     | Supabase Postgres (`services`, `projects`, `team_members`, `posts`)       |
| Forms       | Browser inserts straight into Supabase (`contact_submissions`, `quote_requests`) |
| CMS         | `/admin` â€” Supabase Auth login plus forms that read and write the tables  |
| Images      | Supabase Storage (public `media` bucket)                                  |
| Styling     | Tailwind CSS 3, compiled to `public/static/css/output.css`                |

**Pages are pre-built HTML**, so they load fast, are indexable, and work even
before Supabase is configured (they show the bundled starter content). When
Supabase is connected, `site.js` swaps in the live content, and builds the pages
for anything you add in the CMS (`/projects/<slug>`, `/services/<slug>`,
`/blog/<slug>` fall back to a client-rendered page for records that don't have a
pre-built file).

**Security is Row Level Security.** The anon key in the browser can only read
published content and *insert* leads. Only the user listed in `public.admins`
can change content or read leads. The `service_role` key is never used here â€”
**never put it in this repo.**

## Project structure

```
public/                     everything Vercel serves
  index.html, about.html, team.html, blog.html, contact.html, estimate.html ...
  services/, projects/, blog/, estimate/    pre-built detail pages
  project.html, service.html, post.html     client-rendered pages for new CMS records
  admin/index.html          the CMS
  sitemap.xml, robots.txt
  static/
    css/    input.css (Tailwind source), output.css (compiled), admin.css
    js/     config.js   Supabase URL + anon key (edit this)
            supabase.js minimal Supabase client (REST, Auth, Storage)
            site.js     live content, forms, quote estimator
            admin.js    the CMS
            main.js     animation and scroll behaviour
supabase/
  setup.sql               tables, Row Level Security, storage bucket
  seed.sql                starter content
  functions/notify-lead/  optional email-alert Edge Function
vercel.json               output folder, URL rewrites, headers
tailwind.config.js        brand tokens
```

## Setup: Supabase

1. Create a project at [supabase.com](https://supabase.com). Choose the region
   nearest your visitors (**South Asia / Mumbai** for Pune).
2. **SQL Editor** â†’ paste [`supabase/setup.sql`](supabase/setup.sql) â†’ **Run**.
3. Paste [`supabase/seed.sql`](supabase/seed.sql) â†’ **Run** for the starter
   content (re-running does nothing).
4. **Authentication â†’ Users â†’ Add user**: your email and a strong password, with
   **Auto Confirm** ticked.
5. **Authentication â†’ Sign In / Providers** â†’ turn **off** "Allow new users to
   sign up".
6. In the SQL Editor, make that user the admin (use your email):

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com'
   on conflict do nothing;
   ```

7. **Project Settings â†’ API**: copy the **Project URL** and the **anon /
   publishable** key into [`public/static/js/config.js`](public/static/js/config.js).
   These two values are meant to be public.

## Setup: Vercel

1. Push this repository to GitHub, then **Add New â†’ Project** in Vercel and
   import it.
2. Leave the framework as **Other** and build settings empty â€” `vercel.json`
   already sets `public` as the output folder.
3. **Deploy.** Add your domain under Settings â†’ Domains.
4. Replace `https://onebuildsolution.com` in the HTML (`JSON-LD` block),
   `public/sitemap.xml` and `public/robots.txt` if your final domain differs.

## The CMS (`/admin`)

Open `/admin` on the live site and sign in with the user from step 4. You can
add, edit and delete **Projects**, **Services**, **Team** and **Journal** posts
(images can be pasted as a URL or uploaded to Storage), and read, export (CSV) or
delete **Enquiries** and **Quotes**.

**Site content** (second SQL step: run [`supabase/site-content.sql`](supabase/site-content.sql)
once, after `setup.sql`). Every piece of text on the pages â€” headings,
paragraphs, button labels, menu and footer, FAQ, stats numbers, images, page
titles for Google, and the phone / email / address / WhatsApp number â€” is
editable under **Site content** in the sidebar. Edits are stored per item; use
**Reset to original** to undo one. Shared text (menu, footer, banners) is edited
once and changes everywhere.

Not editable from the admin: the field labels and validation messages inside the
contact and quote forms, the quote price tables, and adding or removing whole
sections or FAQ items (the text of the existing ones can be changed).

**Lead tracking** (third SQL step: run [`supabase/lead-status.sql`](supabase/lead-status.sql)
once). Each enquiry and quote request gets a status (New, Contacted, Site visit
booked, Won, Lost) and private notes, set from the lead's details window. The
overview and sidebar count the leads still waiting for a first reply.

**Analytics (optional):** put a Google Analytics 4 Measurement ID in
`ga4Id` in `public/static/js/config.js`. It then records calls, WhatsApp and email
clicks, enquiries and quote requests (IP anonymised). Leave it empty for none.

**More admins:** create each person under Authentication â†’ Users (Add user,
Auto Confirm), then re-run the `insert into public.admins` statement at the
bottom of `site-content.sql` with their email. Each admin can change their own
password from the sidebar.

`public/static/data/content-map.json` lists every editable item and its original
text. Text added to the HTML by hand is not editable from the admin until it is
tagged with a `data-cms` key and added to that file.

A signed-in user who isn't in `public.admins` sees "No admin access" and can't
read or change anything â€” the database enforces it, not the page.

Changes appear on the site immediately. New projects/services/posts get their
own page automatically; their URLs are not in `sitemap.xml` until you add them.

## Mistri chat assistant (optional)

Mistri is an AI assistant that answers visitors in English and Hinglish, runs
cost estimates from your pricing tables, and saves callback requests as leads.
It only states facts from **Admin â†’ Mistri knowledge** and the site details. It
uses Google Gemini (the free tier works).

Mistri stays off the site until you finish these steps:

1. **Database:** run [`supabase/chat.sql`](supabase/chat.sql) once in the Supabase SQL
   editor (after the other SQL files). It creates the chat tables and starter
   knowledge taken from the website. Review that knowledge in the admin.
2. **AI key:** create a key at aistudio.google.com/apikey.
3. **Deploy the function:** Supabase â†’ **Edge Functions â†’ Deploy a new function â†’
   Via Editor**. Name it `mistri-chat`, paste
   [`supabase/functions/mistri-chat/index.ts`](supabase/functions/mistri-chat/index.ts),
   switch **Verify JWT** OFF, and deploy. (CLI alternative:
   `supabase functions deploy mistri-chat --no-verify-jwt`.)
4. **Secrets:** Edge Functions â†’ **Secrets** â†’ add `GEMINI_API_KEY`. Optional:
   `MISTRI_MODEL` (default `gemini-2.5-flash-lite`; use the exact model name shown in
   AI Studio), `ALLOWED_ORIGINS` (your site addresses, comma separated) and
   `DAILY_MESSAGE_CAP` (default 150 visitor messages a day).
5. **Switch it on:** set `mistri: true` in `public/static/js/config.js` and push.
6. **Check it:** open the site, chat with Mistri, then read the transcript under
   Admin â†’ Conversations. Leads Mistri saves appear in Enquiries with the source
   "Mistri chat".

**Free tier limits and privacy.** The free Gemini quota is per day and per minute and
counts every model request; one visitor message can use up to three (when Mistri
looks up an estimate or saves a lead). When the quota runs out Mistri tells the
visitor it is busy and points to WhatsApp and call. Under Google's free terms,
content sent to the API may be used to improve Google's products, which includes
the names and phone numbers visitors type into the chat. If that is a concern,
switch the Gemini project to a paid plan or ask for the lead form to be moved
outside the model.

Protections built in: limits per visitor, per chat and per day for the whole site,
short messages only, an allow-list of site addresses, leads saved only after the
visitor confirms and gives a valid phone number, and no secret ever reaches the
browser. The greeting, header line and pop-up are editable under
**Site content â†’ Mistri texts**.

## Email alerts (optional)

Leads are always saved and visible in `/admin`. To also get an email:

1. Create a [Resend](https://resend.com) account and verify a sending domain.
2. Deploy the function and set its secrets (Supabase CLI):

   ```bash
   supabase functions deploy notify-lead --no-verify-jwt
   supabase secrets set RESEND_API_KEY=... NOTIFY_TO=you@yourdomain.in \
     NOTIFY_FROM="OneBuildSolution <hello@yourdomain.in>" WEBHOOK_SECRET=<random string>
   ```

3. **Database â†’ Webhooks â†’ Create**: table `contact_submissions`, event
   **Insert**, type **Supabase Edge Functions** â†’ `notify-lead`, add header
   `x-webhook-secret: <the same string>`. Repeat for `quote_requests`.

## Local development

No build step is needed to view the site; serve `public/` with any static server:

```bash
npx serve public          # or: python -m http.server -d public 8000
```

The static server won't apply `vercel.json`'s rewrites, so pages for
CMS-created records (like `/projects/new-slug`) only work on Vercel or with
`npx vercel dev`.

## Editing the site

- **Content** â€” use `/admin`.
- **Brand colours / fonts** â€” `tailwind.config.js` and `public/static/css/input.css`.
- **Markup** â€” edit the HTML in `public/`. The navigation and footer are repeated
  in each page, so change them in every file (a find-and-replace works).
- **Stylesheet** â€” after changing markup classes or the theme, rebuild it:

  ```bash
  npm install && npm run build:css       # or: npm run watch:css
  ```

  or with the standalone Tailwind CLI (v3.4):
  `tailwindcss -c tailwind.config.js -i public/static/css/input.css -o public/static/css/output.css --minify`

- **Quote prices** â€” the `BASE_RANGES`, `SCOPE_INCREMENT` and `PACKAGES` tables
  at the top of the estimator section in `public/static/js/site.js`.
- **Contact details** â€” phone, email and address live in the footer and contact
  section of each page.

## Plans and costs

- **Vercel Hobby** is for personal, non-commercial use; a business site belongs
  on **Pro** (about $20/month).
- **Supabase Free** pauses the project after a week of inactivity, which would
  take the content and forms offline until you resume it. **Pro** (about
  $25/month) doesn't pause.

Check both vendors' current pricing and terms before launch.

## Before you launch

- [ ] `config.js` has your Supabase URL and anon key.
- [ ] `setup.sql` and `seed.sql` have run, sign-ups are disabled, you are in `admins`.
- [ ] You can sign in to `/admin` and edit a project.
- [ ] A test enquiry and a test quote appear under Enquiries / Quotes.
- [ ] Replace placeholder copy, contact details and stock photos with real ones.
- [ ] Domain added; canonical URL updated in the HTML, sitemap and robots.txt.
