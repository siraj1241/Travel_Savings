-- ─────────────────────────────────────────────────────────────────────────────
-- TravelSaver — Supabase inventory cache
--
-- Run this ONCE in the Supabase dashboard → SQL Editor.
--
-- The application talks to Supabase with the PUBLISHABLE (anon) key only and
-- uses this table as a shared cache for the open-data travel inventory
-- (real trains/airports/flight-routes fetched from open datasets). With the
-- cache in place, every Vercel instance serves the same synced inventory
-- and the heavy source fetch happens at most once per 12 hours.
--
-- ⚠ Demo-grade RLS: anon users can read AND write this cache. The payload is
-- public travel inventory (nothing personal), so this is acceptable for the
-- demo. For a hardened deployment, revoke the write policies and refresh the
-- cache with the service-role key from a scheduled job instead.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.inventory_cache (
  key        text primary key,
  payload    jsonb not null,
  source     text not null,
  synced_at  timestamptz not null default now()
);

alter table public.inventory_cache enable row level security;

drop policy if exists "inventory cache read" on public.inventory_cache;
create policy "inventory cache read"
  on public.inventory_cache for select
  to anon, authenticated
  using (true);

drop policy if exists "inventory cache write" on public.inventory_cache;
create policy "inventory cache write"
  on public.inventory_cache for all
  to anon, authenticated
  using (true)
  with check (true);

-- Optional helper index (tiny table, but keeps the payload readable quickly)
alter table public.inventory_cache
  alter column payload set storage extended;
