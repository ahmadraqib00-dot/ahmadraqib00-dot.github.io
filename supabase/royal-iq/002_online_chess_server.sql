-- ROYALCHESS authoritative online rooms and ROYAL IQ match settlement
create table if not exists public.royal_chess_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  white_player uuid not null references auth.users(id) on delete cascade,
  black_player uuid references auth.users(id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting','active','finished')),
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  pgn text not null default '',
  version integer not null default 0,
  winner_id uuid references auth.users(id) on delete set null,
  result text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint royal_chess_room_players_distinct check (black_player is null or black_player <> white_player)
);
create index if not exists royal_chess_rooms_code_idx on public.royal_chess_rooms(code);
create index if not exists royal_chess_rooms_players_idx on public.royal_chess_rooms(white_player,black_player);
alter table public.royal_chess_rooms enable row level security;
revoke all on public.royal_chess_rooms from anon, authenticated;
grant all on public.royal_chess_rooms to service_role;

create table if not exists public.royal_chess_matches (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null unique references public.royal_chess_rooms(id) on delete cascade,
  white_player uuid not null references auth.users(id) on delete cascade,
  black_player uuid not null references auth.users(id) on delete cascade,
  winner_id uuid references auth.users(id) on delete set null,
  result text not null check (result in ('white_win','black_win','draw')),
  pgn text not null default '',
  white_rating_before integer not null,
  black_rating_before integer not null,
  white_rating_after integer not null,
  black_rating_after integer not null,
  created_at timestamptz not null default now()
);
alter table public.royal_chess_matches enable row level security;
revoke all on public.royal_chess_matches from anon, authenticated;
grant all on public.royal_chess_matches to service_role;

create or replace function public.royal_finalize_chess_match(
  p_room_id uuid,
  p_expected_version integer,
  p_winner_user_id uuid,
  p_result text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.royal_chess_rooms%rowtype;
  wr public.royal_chess_ratings%rowtype;
  br public.royal_chess_ratings%rowtype;
  expected_white double precision;
  expected_black double precision;
  delta_white integer;
  delta_black integer;
  score_white double precision;
  white_after integer;
  black_after integer;
begin
  select * into r from public.royal_chess_rooms where id = p_room_id for update;
  if not found then raise exception 'ROOM_NOT_FOUND'; end if;
  if r.status = 'finished' then return jsonb_build_object('already_finished', true); end if;
  if r.status <> 'active' or r.version <> p_expected_version or r.black_player is null then
    raise exception 'MATCH_STATE_CONFLICT';
  end if;
  if p_result not in ('white_win','black_win','draw') then raise exception 'INVALID_RESULT'; end if;
  if (p_result = 'white_win' and p_winner_user_id is distinct from r.white_player)
     or (p_result = 'black_win' and p_winner_user_id is distinct from r.black_player)
     or (p_result = 'draw' and p_winner_user_id is not null) then
    raise exception 'INVALID_WINNER';
  end if;

  insert into public.royal_chess_ratings(user_id,display_name)
  values(r.white_player,'ROYAL Player'),(r.black_player,'ROYAL Player')
  on conflict(user_id) do nothing;
  select * into wr from public.royal_chess_ratings where user_id = r.white_player for update;
  select * into br from public.royal_chess_ratings where user_id = r.black_player for update;

  expected_white := 1.0 / (1.0 + power(10.0, (br.rating - wr.rating)::double precision / 400.0));
  expected_black := 1.0 - expected_white;
  score_white := case p_result when 'white_win' then 1.0 when 'draw' then 0.5 else 0.0 end;
  delta_white := round(32.0 * (score_white - expected_white))::integer;
  delta_black := round(32.0 * ((1.0-score_white) - expected_black))::integer;
  white_after := greatest(0, wr.rating + delta_white);
  black_after := greatest(0, br.rating + delta_black);

  update public.royal_chess_ratings set
    rating = white_after, games_played = games_played + 1,
    wins = wins + case when p_result='white_win' then 1 else 0 end,
    draws = draws + case when p_result='draw' then 1 else 0 end,
    losses = losses + case when p_result='black_win' then 1 else 0 end,
    updated_at = now()
  where user_id = r.white_player;
  update public.royal_chess_ratings set
    rating = black_after, games_played = games_played + 1,
    wins = wins + case when p_result='black_win' then 1 else 0 end,
    draws = draws + case when p_result='draw' then 1 else 0 end,
    losses = losses + case when p_result='white_win' then 1 else 0 end,
    updated_at = now()
  where user_id = r.black_player;

  insert into public.royal_chess_matches(
    room_id,white_player,black_player,winner_id,result,pgn,
    white_rating_before,black_rating_before,white_rating_after,black_rating_after
  ) values (
    r.id,r.white_player,r.black_player,p_winner_user_id,p_result,r.pgn,
    wr.rating,br.rating,white_after,black_after
  );
  update public.royal_chess_rooms set status='finished',winner_id=p_winner_user_id,result=p_result,updated_at=now()
  where id=r.id;
  return jsonb_build_object('white_rating',white_after,'black_rating',black_after,'result',p_result);
end;
$$;
revoke all on function public.royal_finalize_chess_match(uuid,integer,uuid,text) from public, anon, authenticated;
grant execute on function public.royal_finalize_chess_match(uuid,integer,uuid,text) to service_role;
