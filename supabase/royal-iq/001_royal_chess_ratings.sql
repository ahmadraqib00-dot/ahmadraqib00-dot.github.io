-- ROYAL IQ: secure rating storage (stage 1)
-- Run this file in Supabase SQL Editor.
create table if not exists public.royal_chess_ratings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rating integer not null default 1000 check (rating >= 0),
  games_played integer not null default 0 check (games_played >= 0),
  wins integer not null default 0 check (wins >= 0),
  draws integer not null default 0 check (draws >= 0),
  losses integer not null default 0 check (losses >= 0),
  display_name text not null default 'ROYAL Player',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint royal_chess_rating_stats_check check (games_played = wins + draws + losses)
);

create index if not exists royal_chess_ratings_leaderboard_idx
  on public.royal_chess_ratings (rating desc, games_played desc);

alter table public.royal_chess_ratings enable row level security;

drop policy if exists "ROYAL IQ ratings are visible to everyone" on public.royal_chess_ratings;
create policy "ROYAL IQ ratings are visible to everyone"
  on public.royal_chess_ratings for select
  to anon, authenticated
  using (true);

-- Clients cannot create, edit, or delete ratings. Only trusted server-side code
-- will be allowed to update these rows after online match verification.
revoke insert, update, delete on public.royal_chess_ratings from anon, authenticated;
grant select on public.royal_chess_ratings to anon, authenticated;

create or replace function public.royal_create_chess_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.royal_chess_ratings (user_id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), nullif(new.raw_user_meta_data ->> 'full_name', ''), 'ROYAL Player')
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists royal_create_chess_rating_on_signup on auth.users;
create trigger royal_create_chess_rating_on_signup
  after insert on auth.users
  for each row execute function public.royal_create_chess_rating();

-- Backfill existing accounts without changing any existing rating.
insert into public.royal_chess_ratings (user_id, display_name)
select
  u.id,
  coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), nullif(u.raw_user_meta_data ->> 'full_name', ''), 'ROYAL Player')
from auth.users u
on conflict (user_id) do nothing;

-- Public leaderboard view. Rating changes are intentionally not exposed to clients.
create or replace view public.royal_chess_leaderboard
with (security_invoker = true)
as
select
  user_id,
  display_name,
  rating,
  games_played,
  wins,
  draws,
  losses,
  updated_at
from public.royal_chess_ratings
order by rating desc, games_played desc
limit 100;

grant select on public.royal_chess_leaderboard to anon, authenticated;

-- Keep leaderboard names aligned with the account's public display name.
create or replace function public.royal_sync_chess_rating_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.royal_chess_ratings
  set display_name = coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    display_name
  ),
  updated_at = now()
  where user_id = new.id;
  return new;
end;
$$;

drop trigger if exists royal_sync_chess_rating_name_on_profile_update on auth.users;
create trigger royal_sync_chess_rating_name_on_profile_update
  after update of raw_user_meta_data on auth.users
  for each row execute function public.royal_sync_chess_rating_name();
