-- ROYAL GAME KURDISTAN: online multiplayer foundation
-- Run this file once in the Supabase SQL Editor for the dedicated game project.

create extension if not exists pgcrypto;

create table if not exists public.game_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (room_code ~ '^[A-Z0-9]{6}$'),
  game_type text not null check (game_type in ('chess','konkan','dominos','dama')),
  game_variant text,
  host_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  state jsonb not null default '{}'::jsonb,
  current_turn uuid references auth.users(id) on delete set null,
  max_players smallint not null default 2 check (max_players between 2 and 4),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.game_room_players (
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'Guest' check (char_length(display_name) between 1 and 24),
  seat smallint not null check (seat between 1 and 4),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id),
  unique (room_id, seat)
);

create table if not exists public.game_room_events (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  event_no bigint not null,
  event_data jsonb not null,
  created_at timestamptz not null default now(),
  unique (room_id, event_no)
);

create index if not exists game_rooms_status_created_idx on public.game_rooms(status, created_at desc);
create index if not exists game_room_players_user_idx on public.game_room_players(user_id);
create index if not exists game_room_events_room_idx on public.game_room_events(room_id, event_no);

create or replace function public.royal_game_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists royal_game_rooms_touch on public.game_rooms;
create trigger royal_game_rooms_touch
before update on public.game_rooms
for each row execute function public.royal_game_touch_updated_at();

-- SECURITY DEFINER helper avoids recursive RLS checks between room and player tables.
create or replace function public.royal_game_is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $
  select exists (
    select 1 from public.game_room_players p
    where p.room_id = p_room_id and p.user_id = auth.uid()
  );
$;

revoke all on function public.royal_game_is_room_member(uuid) from public;
grant execute on function public.royal_game_is_room_member(uuid) to authenticated;

alter table public.game_rooms enable row level security;
alter table public.game_room_players enable row level security;
alter table public.game_room_events enable row level security;

-- A signed-in player can see rooms they participate in, plus open waiting rooms.
drop policy if exists "royal rooms readable" on public.game_rooms;
create policy "royal rooms readable" on public.game_rooms
for select to authenticated
using (
  status = 'waiting'
  or public.royal_game_is_room_member(game_rooms.id)
);

drop policy if exists "royal room host creates" on public.game_rooms;
create policy "royal room host creates" on public.game_rooms
for insert to authenticated
with check (host_id = auth.uid());

drop policy if exists "royal room participants update" on public.game_rooms;
create policy "royal room participants update" on public.game_rooms
for update to authenticated
using (
  exists (
    select 1 from public.game_room_players p
    where p.room_id = game_rooms.id and p.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.game_room_players p
    where p.room_id = game_rooms.id and p.user_id = auth.uid()
  )
);

drop policy if exists "royal room players readable" on public.game_room_players;
create policy "royal room players readable" on public.game_room_players
for select to authenticated
using (
  public.royal_game_is_room_member(game_room_players.room_id)
  or exists (
    select 1 from public.game_rooms r
    where r.id = game_room_players.room_id and r.status = 'waiting'
  )
);

drop policy if exists "royal player joins as self" on public.game_room_players;
create policy "royal player joins as self" on public.game_room_players
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "royal player leaves self" on public.game_room_players;
create policy "royal player leaves self" on public.game_room_players
for delete to authenticated
using (user_id = auth.uid());

drop policy if exists "royal events readable by players" on public.game_room_events;
create policy "royal events readable by players" on public.game_room_events
for select to authenticated
using (
  public.royal_game_is_room_member(game_room_events.room_id)
);

drop policy if exists "royal players append events" on public.game_room_events;
create policy "royal players append events" on public.game_room_events
for insert to authenticated
with check (
  player_id = auth.uid()
  and exists (
    select 1 from public.game_room_players p
    where p.room_id = game_room_events.room_id and p.user_id = auth.uid()
  )
);

-- Enable Realtime notifications for room state and player/event changes.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'game_rooms'
  ) then
    alter publication supabase_realtime add table public.game_rooms;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'game_room_players'
  ) then
    alter publication supabase_realtime add table public.game_room_players;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'game_room_events'
  ) then
    alter publication supabase_realtime add table public.game_room_events;
  end if;
end $$;

-- Important: this is the multiplayer data foundation. Game-specific legal-move
-- validation and anti-cheat must be added before public competitive launch.
