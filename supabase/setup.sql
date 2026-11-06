-- OneBuildSolution — Supabase setup.
--
-- Paste into the Supabase SQL editor and run once on a new project, then run
-- seed.sql for the starter content. This script creates the tables, locks them
-- down with Row Level Security, and creates the image bucket. The site talks
-- to Supabase straight from the browser using the public anon key, so these
-- policies ARE the security model:
--
--   visitors      read published content, and may only INSERT leads
--   the admin     (listed in public.admins) may edit everything
--
-- Safe to re-run: every statement is idempotent.

begin;

-- ---------------------------------------------------------------- tables --

create table if not exists public.services (
  id                bigint generated always as identity primary key,
  name              text not null,
  slug              text not null unique,
  tagline           text,
  description       text not null default '',
  image_url         text,
  icon              text,
  intro             text,
  capabilities      text,
  outcome           text,
  detail_image_url  text,
  "order"           integer not null default 0
);

create table if not exists public.projects (
  id                  bigint generated always as identity primary key,
  title               text not null,
  slug                text not null unique,
  category            text not null default 'construction'
                        check (category in ('construction', 'interior-design', 'renovation')),
  location            text,
  year                text,
  summary             text,
  description         text not null default '',
  before_image_url    text,
  after_image_url     text,
  gallery_urls        text,
  testimonial         text,
  testimonial_author  text,
  is_featured         boolean not null default false,
  "order"             integer not null default 0
);

create table if not exists public.team_members (
  id         bigint generated always as identity primary key,
  name       text not null,
  role       text,
  bio        text,
  photo_url  text,
  "order"    integer not null default 0
);

create table if not exists public.posts (
  id               bigint generated always as identity primary key,
  title            text not null,
  slug             text not null unique,
  excerpt          text,
  body             text not null default '',
  cover_image_url  text,
  author           text,
  is_published     boolean not null default true,
  published_at     timestamptz not null default now()
);

create table if not exists public.contact_submissions (
  id            bigint generated always as identity primary key,
  name          text not null check (char_length(name) between 1 and 160),
  email         text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone         text not null check (phone ~ '(\d.*){7}' and char_length(phone) <= 60),
  project_type  text not null check (char_length(project_type) between 1 and 60),
  message       text not null check (char_length(message) between 10 and 5000),
  created_at    timestamptz not null default now()
);

create table if not exists public.quote_requests (
  id              bigint generated always as identity primary key,
  category        text not null check (category in ('construction', 'interior-design', 'renovation')),
  size_label      text not null check (char_length(size_label) <= 80),
  scope_labels    text not null default '' check (char_length(scope_labels) <= 1000),
  package_label   text not null check (char_length(package_label) <= 40),
  timeline_label  text check (char_length(timeline_label) <= 60),
  estimate_low    integer not null default 0 check (estimate_low between 0 and 2000000000),
  estimate_high   integer not null default 0 check (estimate_high between 0 and 2000000000),
  name            text not null check (char_length(name) between 1 and 160),
  email           text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone           text not null check (phone ~ '(\d.*){7}' and char_length(phone) <= 60),
  created_at      timestamptz not null default now()
);

-- Who counts as an admin. Keyed by auth user id (not email) so nobody can take
-- over the role by signing up with the admin's address.
create table if not exists public.admins (
  user_id  uuid primary key references auth.users (id) on delete cascade
);

create index if not exists ix_services_order on public.services ("order");
create index if not exists ix_projects_order on public.projects ("order");
create index if not exists ix_team_members_order on public.team_members ("order");
create index if not exists ix_posts_published_at on public.posts (published_at desc);
create index if not exists ix_contact_submissions_created_at on public.contact_submissions (created_at desc);
create index if not exists ix_quote_requests_created_at on public.quote_requests (created_at desc);

-- ------------------------------------------------------- admin check ------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------- row level security --

alter table public.services             enable row level security;
alter table public.projects             enable row level security;
alter table public.team_members         enable row level security;
alter table public.posts                enable row level security;
alter table public.contact_submissions  enable row level security;
alter table public.quote_requests       enable row level security;
alter table public.admins               enable row level security;

-- Grants: RLS decides *which rows*, grants decide *which operations at all*.
revoke all on public.services, public.projects, public.team_members, public.posts,
              public.contact_submissions, public.quote_requests, public.admins
  from anon, authenticated;

grant select on public.services, public.projects, public.team_members, public.posts
  to anon, authenticated;
grant insert, update, delete on public.services, public.projects, public.team_members, public.posts
  to authenticated;

grant insert on public.contact_submissions, public.quote_requests to anon, authenticated;
grant select, delete on public.contact_submissions, public.quote_requests to authenticated;

-- Public content: everyone reads, only the admin writes.
do $$
declare t text;
begin
  foreach t in array array['services', 'projects', 'team_members'] loop
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
    execute format(
      'create policy "admin write" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

drop policy if exists "public read published" on public.posts;
drop policy if exists "admin write" on public.posts;
create policy "public read published" on public.posts
  for select to anon, authenticated using (is_published or public.is_admin());
create policy "admin write" on public.posts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Leads: anyone may submit (the CHECK constraints above validate the data),
-- only the admin may read or delete them. Nobody can edit a lead.
do $$
declare t text;
begin
  foreach t in array array['contact_submissions', 'quote_requests'] loop
    execute format('drop policy if exists "anyone can submit" on public.%I', t);
    execute format('drop policy if exists "admin read" on public.%I', t);
    execute format('drop policy if exists "admin delete" on public.%I', t);
    execute format('create policy "anyone can submit" on public.%I for insert to anon, authenticated with check (true)', t);
    execute format('create policy "admin read" on public.%I for select to authenticated using (public.is_admin())', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- admins: no policies and no grants — manageable only from the SQL editor.

-- ------------------------------------------------------------- storage ----

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin upload media" on storage.objects;
drop policy if exists "admin update media" on storage.objects;
drop policy if exists "admin delete media" on storage.objects;

create policy "admin upload media" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "admin update media" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "admin delete media" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());

commit;

-- --------------------------------------------------- make yourself admin ---
-- 1. Authentication -> Users -> Add user (email + password, tick "Auto Confirm").
-- 2. Authentication -> Sign In / Providers -> turn OFF "Allow new users to sign up".
-- 3. Run this with your email:
--
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'you@example.com'
-- on conflict do nothing;
