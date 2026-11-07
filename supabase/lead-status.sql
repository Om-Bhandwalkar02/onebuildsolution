-- OneBuildSolution — lead tracking (status + private notes).
--
-- Run ONCE in the Supabase SQL editor. Safe to re-run.
--
-- Adds a status (new / contacted / visit / won / lost) and a private notes
-- field to enquiries and quote requests so /admin can work as a simple sales
-- tracker. Visitors can still only submit new leads; only the admin can change
-- the status or notes.

alter table public.contact_submissions
  add column if not exists status text not null default 'new'
    check (status in ('new', 'contacted', 'visit', 'won', 'lost')),
  add column if not exists notes text check (char_length(notes) <= 5000);

alter table public.quote_requests
  add column if not exists status text not null default 'new'
    check (status in ('new', 'contacted', 'visit', 'won', 'lost')),
  add column if not exists notes text check (char_length(notes) <= 5000);

-- Only these two columns may be edited, and only by the admin.
grant update (status, notes) on public.contact_submissions, public.quote_requests to authenticated;

do $$
declare t text;
begin
  foreach t in array array['contact_submissions', 'quote_requests'] loop
    execute format('drop policy if exists "admin update" on public.%I', t);
    execute format('create policy "admin update" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);

    -- Visitors may submit leads, but cannot pre-set a status or notes.
    execute format('drop policy if exists "anyone can submit" on public.%I', t);
    execute format('create policy "anyone can submit" on public.%I for insert to anon, authenticated with check (status = ''new'' and notes is null)', t);
  end loop;
end $$;
