-- Public bucket for images uploaded through the CMS (/admin).
-- Run once in the Supabase SQL editor. The app uploads with the service role
-- key, so no storage policies are needed; the bucket only has to be public so
-- visitors' browsers can load the images.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;
