-- OneBuildSolution — editable site content + extra admin.
--
-- Run ONCE in the Supabase SQL editor, after setup.sql. Safe to re-run.
--
-- site_content holds every text, number and image the admin edits from
-- /admin → Site content. A row exists only for values that were changed; the
-- pages fall back to their built-in text for everything else.

create table if not exists public.site_content (
  key         text primary key check (char_length(key) <= 200),
  value       text not null check (char_length(value) <= 20000),
  updated_at  timestamptz not null default now()
);

alter table public.site_content enable row level security;

revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;

drop policy if exists "public read" on public.site_content;
drop policy if exists "admin write" on public.site_content;

create policy "public read" on public.site_content
  for select to anon, authenticated using (true);
create policy "admin write" on public.site_content
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------ admins -----
-- Each person must first exist under Authentication → Users (Add user, with
-- "Auto Confirm User" ticked). Then list their emails here.

insert into public.admins (user_id)
select id from auth.users
where lower(email) in ('ombhandwalkar002@gmail.com', 'babluparkar2@gmail.com')
on conflict do nothing;

-- Check who is an admin:
-- select u.email from public.admins a join auth.users u on u.id = a.user_id;
