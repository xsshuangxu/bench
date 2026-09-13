-- Bench schema draft (Product Bible §12)
-- Not applied yet. Milestone 1+ will run via Supabase migrations.
-- Rules: UUID PKs, UTC timestamps, RLS on every client-facing table,
-- no child identity columns, no exact peer coordinates shared to clients.

create extension if not exists "pgcrypto";
create extension if not exists "postgis";

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  headline text not null default '',
  bio text not null default '',
  avatar_path text,
  topics text[] not null default '{}',
  languages text[] not null default '{}',
  age_confirmed_at timestamptz,
  rules_accepted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create type public.venue_type as enum (
  'public_playground',
  'indoor_play_center',
  'trampoline_park',
  'family_entertainment',
  'other'
);

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  name text not null,
  venue_type public.venue_type not null default 'public_playground',
  area_label text not null,
  -- server-only geometry for nearby lookup; never returned as precise peer pins
  location geography(point, 4326) not null,
  checkin_radius_m integer not null default 250,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create index venues_location_idx on public.venues using gist (location);

create table public.presence_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  venue_id uuid not null references public.venues (id),
  available_until timestamptz not null,
  ended_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint one_active_presence_per_user unique (user_id) deferrable initially immediate
);

create type public.connection_request_status as enum (
  'pending',
  'accepted',
  'declined',
  'cancelled',
  'expired'
);

create table public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id),
  from_user_id uuid not null references public.profiles (id) on delete cascade,
  to_user_id uuid not null references public.profiles (id) on delete cascade,
  topic text not null,
  note text,
  status public.connection_request_status not null default 'pending',
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  responded_at timestamptz
);

create table public.meet_sessions (
  id uuid primary key default gen_random_uuid(),
  connection_request_id uuid not null references public.connection_requests (id) on delete cascade,
  venue_id uuid not null references public.venues (id),
  started_at timestamptz not null default timezone('utc', now()),
  ended_at timestamptz,
  safe_meet_prompt text not null default 'Meet near the main seating area'
);

create table public.coordination_messages (
  id uuid primary key default gen_random_uuid(),
  meet_session_id uuid not null references public.meet_sessions (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  meet_session_id uuid not null references public.meet_sessions (id) on delete cascade,
  from_user_id uuid not null references public.profiles (id) on delete cascade,
  to_user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (meet_session_id, from_user_id)
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  check (user_a <> user_b),
  unique (user_a, user_b)
);

create table public.session_feedback (
  id uuid primary key default gen_random_uuid(),
  meet_session_id uuid not null references public.meet_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  did_meet boolean,
  was_useful boolean,
  rating smallint check (rating between 1 and 5),
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  unique (meet_session_id, user_id)
);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  check (blocker_id <> blocked_id),
  unique (blocker_id, blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_id uuid not null references public.profiles (id) on delete cascade,
  meet_session_id uuid references public.meet_sessions (id),
  reason text not null,
  details text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.feature_flags (
  key text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.device_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  token text not null,
  platform text not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, token)
);

-- RLS placeholders (policies added in Milestone 1)
alter table public.profiles enable row level security;
alter table public.venues enable row level security;
alter table public.presence_sessions enable row level security;
alter table public.connection_requests enable row level security;
alter table public.meet_sessions enable row level security;
alter table public.coordination_messages enable row level security;
alter table public.contact_requests enable row level security;
alter table public.contacts enable row level security;
alter table public.session_feedback enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.feature_flags enable row level security;
alter table public.device_push_tokens enable row level security;
