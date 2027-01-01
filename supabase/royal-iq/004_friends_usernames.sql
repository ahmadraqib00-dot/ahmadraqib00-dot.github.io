-- ROYALCHESS friends and usernames
create table if not exists public.royal_player_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 username text not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint royal_username_format check (username ~ '^[A-Za-z0-9_]{3,20}$')
);
create unique index if not exists royal_player_username_lower_idx on public.royal_player_profiles (lower(username));
alter table public.royal_player_profiles enable row level security;
revoke all on public.royal_player_profiles from anon, authenticated;
grant all on public.royal_player_profiles to service_role;

create table if not exists public.royal_friendships (
 id uuid primary key default gen_random_uuid(),
 requester_id uuid not null references auth.users(id) on delete cascade,
 addressee_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'pending' check (status in ('pending','accepted')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint royal_friend_not_self check (requester_id <> addressee_id),
 constraint royal_friend_pair_unique unique (requester_id, addressee_id)
);
create index if not exists royal_friendships_addressee_idx on public.royal_friendships(addressee_id,status);
alter table public.royal_friendships enable row level security;
revoke all on public.royal_friendships from anon, authenticated;
grant all on public.royal_friendships to service_role;

create table if not exists public.royal_chess_invites (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.royal_chess_rooms(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'pending' check (status in ('pending','accepted','declined')),
 created_at timestamptz not null default now()
);
create index if not exists royal_chess_invites_recipient_idx on public.royal_chess_invites(recipient_id,status,created_at desc);
alter table public.royal_chess_invites enable row level security;
revoke all on public.royal_chess_invites from anon, authenticated;
grant all on public.royal_chess_invites to service_role;
