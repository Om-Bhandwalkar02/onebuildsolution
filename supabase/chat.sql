-- OneBuildSolution — Mistri chat assistant: tables, rules and starter knowledge.
--
-- Run ONCE in the Supabase SQL editor, after setup.sql. Safe to re-run.
--
-- chat_knowledge   what Mistri is allowed to say (edit it in /admin → Mistri knowledge)
-- chat_sessions    one row per visitor conversation
-- chat_messages    the messages in each conversation (read in /admin → Conversations)
--
-- Only the admin can read or change these tables. The chat function writes to them
-- with its own server-side key, which bypasses these rules by design.

create table if not exists public.chat_knowledge (
  id         bigint generated always as identity primary key,
  topic      text not null check (char_length(topic) between 1 and 160),
  content    text not null check (char_length(content) between 1 and 4000),
  is_active  boolean not null default true,
  "order"    integer not null default 0
);

create table if not exists public.chat_sessions (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  last_at        timestamptz not null default now(),
  page           text,
  ip_hash        text,
  message_count  integer not null default 0,
  lead_saved     boolean not null default false
);

create table if not exists public.chat_messages (
  id          bigint generated always as identity primary key,
  session_id  uuid not null references public.chat_sessions (id) on delete cascade,
  role        text not null check (role in ('user', 'assistant')),
  content     text not null,
  created_at  timestamptz not null default now()
);

create index if not exists ix_chat_sessions_last on public.chat_sessions (last_at desc);
create index if not exists ix_chat_sessions_ip on public.chat_sessions (ip_hash, last_at);
create index if not exists ix_chat_messages_session on public.chat_messages (session_id, id);
create index if not exists ix_chat_messages_created on public.chat_messages (created_at);

alter table public.chat_knowledge enable row level security;
alter table public.chat_sessions  enable row level security;
alter table public.chat_messages  enable row level security;

revoke all on public.chat_knowledge, public.chat_sessions, public.chat_messages from anon, authenticated;
grant select, insert, update, delete on public.chat_knowledge to authenticated;
grant select, delete on public.chat_sessions, public.chat_messages to authenticated;

drop policy if exists "admin all" on public.chat_knowledge;
drop policy if exists "admin read" on public.chat_sessions;
drop policy if exists "admin delete" on public.chat_sessions;
drop policy if exists "admin read" on public.chat_messages;
drop policy if exists "admin delete" on public.chat_messages;

create policy "admin all" on public.chat_knowledge
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin read" on public.chat_sessions
  for select to authenticated using (public.is_admin());
create policy "admin delete" on public.chat_sessions
  for delete to authenticated using (public.is_admin());
create policy "admin read" on public.chat_messages
  for select to authenticated using (public.is_admin());
create policy "admin delete" on public.chat_messages
  for delete to authenticated using (public.is_admin());

-- Leads saved by Mistri go into the same list as website enquiries. A chat lead
-- may have no email, and every lead records where it came from.
alter table public.contact_submissions alter column email drop not null;
alter table public.contact_submissions
  add column if not exists source text not null default 'website' check (source in ('website', 'chat'));

-- Starter knowledge, taken from the website. REVIEW IT in /admin → Mistri knowledge:
-- Mistri will only state facts that appear here.
insert into public.chat_knowledge (topic, content, "order")
select * from (values
  ($k$About OneBuildSolution$k$, $k$OneBuildSolution is a design-build company in Pune that handles construction, interior design and renovation under one contract. Most projects are handed between a builder and a designer, and the seams always show. OneBuildSolution was founded to close that gap — structural construction and interior design under one roof, one contract, one accountable team. We're builders who care about how a room feels, and designers who understand how a wall stands up. That combination lets us make decisions early — where the light lands, how the joinery meets the floor — that a handoff would leave to chance.$k$, 1),
  ($k$How a project works (our 4 steps)$k$, $k$1. Consult & Blueprint: We listen, survey the site, and turn your brief into a costed, buildable plan before a single wall moves.
2. Design & Specify: Structure and interiors are designed together, so every finish, fixture and load path is resolved on paper first.
3. Build & Craft: One accountable crew builds it, self-performing the structural work and the finish carpentry that defines the space.
4. Finish & Handover: We snag, clean and walk you through every detail, then stand behind the work after the keys change hands.$k$, 2),
  ($k$Service: Construction$k$, $k$Building is where our name comes from. We self-perform the structural work that most firms subcontract, which means one accountable team from the first survey stake to the certificate of occupancy.
What is included:
- Site preparation, excavation & foundations
- Structural framing — RCC, steel & masonry
- Envelope, roofing & waterproofing
- Mechanical, electrical & plumbing coordination
- Code compliance, inspections & sign-off
The outcome: A structure that passes every inspection and still feels right ten years on.$k$, 3),
  ($k$Service: Interior design$k$, $k$Our design studio works in the same building as our carpenters. That closeness is deliberate — it means what we specify is what gets built, down to the reveal on a cabinet edge.
What is included:
- Space planning & spatial concept
- Material, finish & lighting schemes
- Bespoke joinery & millwork
- Furniture, fixtures & equipment (FF&E)
- Styling & final handover
The outcome: Rooms that photograph beautifully and live even better.$k$, 4),
  ($k$Service: Renovation$k$, $k$Renovation is equal parts detective work and craft. We open the walls, understand the building, and rebuild with modern performance while protecting the character that made it worth saving.
What is included:
- Structural assessment & feasibility
- Selective demolition & make-safe
- Layout reconfiguration & extensions
- Systems upgrades — insulation, HVAC, electrical
- Finish carpentry & restoration
The outcome: The home you already love, working the way it always should have.$k$, 5),
  ($k$FAQ: Do you handle both the build and the interior design?$k$, $k$Yes — that's the whole point of OneBuildSolution. Structural construction and interior design sit under one roof, one contract and one project manager, so nothing gets lost in the handoff between trades.$k$, 6),
  ($k$FAQ: How do you price a project?$k$, $k$After an initial consultation and site visit we prepare a detailed, itemised estimate — no vague ballparks. You'll see where every rupee goes before any work begins, and we flag anything that could move the number.$k$, 7),
  ($k$FAQ: What areas do you serve?$k$, $k$We're based in Pune and work throughout Pune and the wider Pune Metropolitan Region. For larger builds we travel further — tell us where your project is and we'll let you know honestly whether we're the right fit.$k$, 8),
  ($k$FAQ: How long does a typical project take?$k$, $k$It depends on scope: a focused interior or kitchen renovation can run 6–12 weeks, while a ground-up build spans several months. We give you a realistic schedule up front and keep you updated at every milestone.$k$, 9),
  ($k$FAQ: Are you licensed and insured?$k$, $k$Fully. We carry general liability cover and workmen's compensation insurance for every site, and every build is delivered to code and independently inspected. Documentation is available on request.$k$, 10),
  ($k$FAQ: Can you work with my architect or existing drawings?$k$, $k$Absolutely. We're happy to build to another firm's drawings, or to take a project from a blank page. Either way, our design and build teams work together so buildability is considered from day one.$k$, 11),
  ($k$How estimates and quotes work$k$, $k$Visitors can get an instant ballpark range on the website: the calculator on the home page, or the full quote tool at /estimate (size, areas and finish level). Mistri can also give a ballpark by asking size and finish. These are planning ranges only. The final quote is confirmed after a free site visit, because it depends on the plot or flat, the design and the materials.$k$, 12),
  ($k$Areas we serve$k$, $k$OneBuildSolution works in Pune. Projects shown on the website are in Baner, Kharadi, Koregaon Park, Hinjewadi, Kothrud, Kalyani Nagar, Bavdhan and Viman Nagar. For other areas in or around Pune, ask the visitor to share the location and say the team will confirm.$k$, 13),
  ($k$How to reach the team$k$, $k$Visitors can call or WhatsApp using the number in the site details, send an enquiry on the Contact page, or leave their name and phone number here so the team can call back. The team replies within one business day.$k$, 14),
  ($k$What Mistri cannot do$k$, $k$Mistri cannot give exact quotes, structural or engineering advice, legal advice, or promise dates, discounts or visit slots. For those, the team confirms after a site visit.$k$, 15)
) as seed (topic, content, "order")
where not exists (select 1 from public.chat_knowledge);
