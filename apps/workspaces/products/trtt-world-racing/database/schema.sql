-- TRTT World Racing SaaS schema v0.1.0
-- Apply with a privileged database migration role. Never expose the service-role key to browsers.

create extension if not exists pgcrypto;

do $ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $;

create table if not exists public.racing_profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  display_name varchar(20) not null check (char_length(display_name) between 2 and 20),
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.racing_saves (
  user_id uuid primary key references public.racing_profiles(id) on delete cascade,
  save_data jsonb not null check (jsonb_typeof(save_data) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists public.racing_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.racing_profiles(id) on delete cascade,
  display_name varchar(20) not null,
  track_id text not null check (track_id in ('sardinia','midnight','highland')),
  car_id text not null check (car_id in ('apex','vortex','solstice')),
  score integer not null check (score between 0 and 100000),
  distance_m integer not null check (distance_m between 0 and 100000),
  duration_ms integer not null check (duration_ms between 10000 and 3600000),
  created_at timestamptz not null default now()
);

create index if not exists racing_scores_rank_idx on public.racing_scores(score desc, created_at asc);
create index if not exists racing_scores_user_idx on public.racing_scores(user_id, created_at desc);

-- The browser receives no direct table grants. Only the server-side service role
-- may access these tables; it is referenced by environment variable name only.
alter table public.racing_profiles enable row level security;
alter table public.racing_saves enable row level security;
alter table public.racing_scores enable row level security;
revoke all on public.racing_profiles, public.racing_saves, public.racing_scores from anon, authenticated;
grant select, insert, update on public.racing_profiles, public.racing_saves, public.racing_scores to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Explicit service-role policies keep this schema usable on PostgREST installations
-- where service_role does not have BYPASSRLS. Browser roles receive no policies.
drop policy if exists racing_profiles_server_access on public.racing_profiles;
create policy racing_profiles_server_access on public.racing_profiles for all to service_role using (true) with check (true);
drop policy if exists racing_saves_server_access on public.racing_saves;
create policy racing_saves_server_access on public.racing_saves for all to service_role using (true) with check (true);
drop policy if exists racing_scores_server_access on public.racing_scores;
create policy racing_scores_server_access on public.racing_scores for all to service_role using (true) with check (true);
