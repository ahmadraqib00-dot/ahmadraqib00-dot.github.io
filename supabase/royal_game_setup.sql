-- ROYAL GAME KURDISTAN — complete Supabase setup
-- Paste this entire file into Supabase SQL Editor and click Run.
-- Includes multiplayer foundation, wallets, coin packages and secure order functions.
-- Run only in the dedicated ROYAL GAME project.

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
as $$
  select exists (
    select 1 from public.game_room_players p
    where p.room_id = p_room_id and p.user_id = auth.uid()
  );
$$;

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


-- ROYAL GAME KURDISTAN — secure coins, orders and store
-- Run AFTER supabase/schema.sql in the dedicated ROYAL GAME Supabase project.
-- Never expose service_role keys in the browser.

create table if not exists public.royal_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.royal_coin_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta bigint not null check (delta <> 0),
  balance_after bigint not null check (balance_after >= 0),
  reason text not null check (reason in ('purchase','payment','refund','admin_adjustment')),
  reference_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists royal_coin_ledger_user_created_idx
  on public.royal_coin_ledger(user_id, created_at desc);

create table if not exists public.royal_coin_packages (
  id text primary key,
  title text not null,
  coins integer not null check (coins > 0),
  price_iqd integer not null check (price_iqd > 0),
  active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.royal_coin_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_id text not null references public.royal_coin_packages(id),
  coins integer not null check (coins > 0),
  amount_iqd integer not null check (amount_iqd > 0),
  provider text not null check (provider in ('fastpay','qicard','zaincash','other')),
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled','refunded')),
  provider_transaction_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists royal_coin_orders_user_created_idx
  on public.royal_coin_orders(user_id, created_at desc);

create table if not exists public.royal_store_items (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  item_type text not null check (item_type in ('board','pieces','theme','avatar')),
  price_coins integer not null check (price_coins > 0),
  preview_key text not null,
  active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.royal_store_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null references public.royal_store_items(id),
  price_paid integer not null check (price_paid > 0),
  purchased_at timestamptz not null default now(),
  unique(user_id, item_id)
);

-- Seed prices are in IQD for coin packages; adjust them before going live.
insert into public.royal_coin_packages(id,title,coins,price_iqd,sort_order) values
 ('starter','Starter',500,1000,1),
 ('royal','Royal',1200,2000,2),
 ('legend','Legend',3000,4500,3)
on conflict (id) do nothing;

insert into public.royal_store_items(id,title,subtitle,item_type,price_coins,preview_key,sort_order) values
 ('golden-board','تەختەی زێڕین','Golden Board','board',800,'golden',1),
 ('emerald-board','تەختەی زەمرەدی','Emerald Board','board',1000,'emerald',2),
 ('royal-pieces','مۆرەی پاشایان','Royal Pieces','pieces',1500,'royal-pieces',3)
on conflict (id) do nothing;

-- Automatically create a zero-balance wallet for new accounts.
create or replace function public.royal_create_wallet_for_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.royal_wallets(user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists royal_auth_user_wallet on auth.users;
create trigger royal_auth_user_wallet after insert on auth.users
for each row execute function public.royal_create_wallet_for_user();

-- Backfill wallets for accounts that already exist.
insert into public.royal_wallets(user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- Spend coins atomically. The item can only be bought once per account.
create or replace function public.royal_buy_store_item(p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_item public.royal_store_items%rowtype;
  v_balance bigint;
  v_purchase_id uuid;
begin
  if v_user is null then
    raise exception 'Sign in required';
  end if;

  select * into v_item
  from public.royal_store_items
  where id = p_item_id and active = true;

  if not found then raise exception 'Item unavailable'; end if;

  insert into public.royal_wallets(user_id) values (v_user)
  on conflict (user_id) do nothing;

  select balance into v_balance
  from public.royal_wallets
  where user_id = v_user
  for update;

  if exists (
    select 1 from public.royal_store_purchases
    where user_id = v_user and item_id = p_item_id
  ) then
    raise exception 'Item already owned';
  end if;

  if v_balance < v_item.price_coins then
    raise exception 'Not enough coins';
  end if;

  update public.royal_wallets
  set balance = balance - v_item.price_coins, updated_at = now()
  where user_id = v_user
  returning balance into v_balance;

  insert into public.royal_store_purchases(user_id,item_id,price_paid)
  values (v_user,p_item_id,v_item.price_coins)
  returning id into v_purchase_id;

  insert into public.royal_coin_ledger(user_id,delta,balance_after,reason,reference_id)
  values (v_user,-v_item.price_coins,v_balance,'purchase',v_purchase_id);

  return jsonb_build_object('success',true,'purchase_id',v_purchase_id,
    'item_id',p_item_id,'balance',v_balance);
end;
$$;

revoke all on function public.royal_buy_store_item(text) from public, anon;
grant execute on function public.royal_buy_store_item(text) to authenticated;

-- This finalizer is callable only by trusted server code (Edge Function/webhook).
-- It is idempotent: a repeated provider notification cannot credit coins twice.
create or replace function public.royal_finalize_coin_order(
  p_order_id uuid,
  p_provider_transaction_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.royal_coin_orders%rowtype;
  v_balance bigint;
begin
  select * into v_order from public.royal_coin_orders
  where id = p_order_id for update;

  if not found then raise exception 'Order not found'; end if;
  if v_order.status = 'paid' then
    return jsonb_build_object('success',true,'already_paid',true);
  end if;
  if v_order.status <> 'pending' then raise exception 'Order is not payable'; end if;

  insert into public.royal_wallets(user_id) values (v_order.user_id)
  on conflict (user_id) do nothing;

  update public.royal_wallets
  set balance = balance + v_order.coins, updated_at = now()
  where user_id = v_order.user_id
  returning balance into v_balance;

  update public.royal_coin_orders
  set status='paid', provider_transaction_id=p_provider_transaction_id, paid_at=now()
  where id=p_order_id;

  insert into public.royal_coin_ledger(user_id,delta,balance_after,reason,reference_id)
  values (v_order.user_id,v_order.coins,v_balance,'payment',p_order_id);

  return jsonb_build_object('success',true,'balance',v_balance,'coins',v_order.coins);
end;
$$;

revoke all on function public.royal_finalize_coin_order(uuid,text) from public, anon, authenticated;
grant execute on function public.royal_finalize_coin_order(uuid,text) to service_role;

alter table public.royal_wallets enable row level security;
alter table public.royal_coin_ledger enable row level security;
alter table public.royal_coin_packages enable row level security;
alter table public.royal_coin_orders enable row level security;
alter table public.royal_store_items enable row level security;
alter table public.royal_store_purchases enable row level security;

drop policy if exists "royal wallet owner reads" on public.royal_wallets;
create policy "royal wallet owner reads" on public.royal_wallets
for select to authenticated using (user_id = auth.uid());

drop policy if exists "royal ledger owner reads" on public.royal_coin_ledger;
create policy "royal ledger owner reads" on public.royal_coin_ledger
for select to authenticated using (user_id = auth.uid());

drop policy if exists "royal packages visible" on public.royal_coin_packages;
create policy "royal packages visible" on public.royal_coin_packages
for select to anon, authenticated using (active = true);

drop policy if exists "royal orders owner reads" on public.royal_coin_orders;
create policy "royal orders owner reads" on public.royal_coin_orders
for select to authenticated using (user_id = auth.uid());

drop policy if exists "royal items visible" on public.royal_store_items;
create policy "royal items visible" on public.royal_store_items
for select to anon, authenticated using (active = true);

drop policy if exists "royal purchases owner reads" on public.royal_store_purchases;
create policy "royal purchases owner reads" on public.royal_store_purchases
for select to authenticated using (user_id = auth.uid());

-- No client-side INSERT/UPDATE/DELETE policies are intentionally created for
-- wallets, ledger, orders, packages, catalog, or purchases. Trusted backend only.

 
-- Create a pending QiCard order using server-owned package prices.
-- The browser supplies only the package ID; coins and IQD are read from the
-- active package row so clients cannot alter the amount or coin credit.
create or replace function public.royal_create_coin_order(p_package_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_package public.royal_coin_packages%rowtype;
  v_order public.royal_coin_orders%rowtype;
begin
  if v_user is null then raise exception 'Sign in required'; end if;

  select * into v_package
  from public.royal_coin_packages
  where id = p_package_id and active = true;

  if not found then raise exception 'Package unavailable'; end if;

  insert into public.royal_coin_orders
    (user_id, package_id, coins, amount_iqd, provider, status)
  values
    (v_user, v_package.id, v_package.coins, v_package.price_iqd, 'qicard', 'pending')
  returning * into v_order;

  return jsonb_build_object(
    'order_id', v_order.id,
    'package_id', v_order.package_id,
    'coins', v_order.coins,
    'amount_iqd', v_order.amount_iqd,
    'currency', 'IQD',
    'status', v_order.status
  );
end;
$$;

revoke all on function public.royal_create_coin_order(text) from public, anon;
grant execute on function public.royal_create_coin_order(text) to authenticated;
