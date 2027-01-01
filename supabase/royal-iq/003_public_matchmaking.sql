-- Atomic public random matchmaking for ROYALCHESS.
create table if not exists public.royal_chess_queue (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null check (status in ('waiting','matched')),
  room_id uuid references public.royal_chess_rooms(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint royal_chess_queue_state check (
    (status='waiting' and room_id is null) or
    (status='matched' and room_id is not null)
  )
);
create index if not exists royal_chess_queue_waiting_idx
  on public.royal_chess_queue(created_at) where status='waiting';
alter table public.royal_chess_queue enable row level security;
revoke all on public.royal_chess_queue from anon, authenticated;
grant all on public.royal_chess_queue to service_role;

create or replace function public.royal_matchmake_chess(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  q public.royal_chess_queue%rowtype;
  opponent public.royal_chess_queue%rowtype;
  existing_status text;
  new_room public.royal_chess_rooms%rowtype;
  new_code text;
begin
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  perform pg_advisory_xact_lock(hashtextextended('royal_chess_public_queue', 0));

  select * into q from public.royal_chess_queue where user_id=p_user_id for update;
  if found and q.status='matched' then
    select status into existing_status from public.royal_chess_rooms where id=q.room_id;
    if existing_status in ('waiting','active') then
      return jsonb_build_object('status','matched','room_id',q.room_id);
    end if;
    delete from public.royal_chess_queue where user_id=p_user_id;
  end if;

  insert into public.royal_chess_queue(user_id,status,room_id,created_at,updated_at)
  values(p_user_id,'waiting',null,now(),now())
  on conflict(user_id) do update set status='waiting',room_id=null,created_at=now(),updated_at=now();

  select * into opponent
  from public.royal_chess_queue
  where status='waiting' and user_id<>p_user_id
  order by created_at
  limit 1
  for update;

  if not found then
    return jsonb_build_object('status','waiting');
  end if;

  new_code := upper(substr(md5(gen_random_uuid()::text),1,6));
  insert into public.royal_chess_rooms(code,white_player,black_player,status)
  values(new_code,opponent.user_id,p_user_id,'active')
  returning * into new_room;

  update public.royal_chess_queue
    set status='matched',room_id=new_room.id,updated_at=now()
    where user_id in (opponent.user_id,p_user_id);

  return jsonb_build_object('status','matched','room_id',new_room.id);
end;
$$;
revoke all on function public.royal_matchmake_chess(uuid) from public, anon, authenticated;
grant execute on function public.royal_matchmake_chess(uuid) to service_role;

create or replace function public.royal_cancel_chess_matchmaking(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  perform pg_advisory_xact_lock(hashtextextended('royal_chess_public_queue', 0));
  delete from public.royal_chess_queue where user_id=p_user_id and status='waiting';
  return found;
end;
$$;
revoke all on function public.royal_cancel_chess_matchmaking(uuid) from public, anon, authenticated;
grant execute on function public.royal_cancel_chess_matchmaking(uuid) to service_role;
