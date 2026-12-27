-- Säkra konton och matcher inför återöppning av Fotbollsappen.
-- Se HANDOVER.md för konsekvenser och återställning.
--
-- * Konton hanteras av Supabase Auth. public.profiles ersätter public.users.
-- * Klienten kan aldrig läsa matchlösenord eller välja en annan spelares id.
-- * Skapa och gå med sker i funktioner som kontrollerar inloggning och platser.
-- Tabellerna var tomma när migreringen skrevs. Den stoppar om det har ändrats.
set local lock_timeout = '3s';

do $$ begin
  if exists (select 1 from public.users) or exists (select 1 from public.matches) then
    raise exception 'Tabellerna är inte tomma. Planera en datamigrering först.';
  end if;
end $$;

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Profiler ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username = btrim(username) and char_length(username) between 2 and 30),
  role text not null default 'user' check (role in ('user','admin')),
  home_city text check (home_city is null or char_length(btrim(home_city)) between 1 and 50),
  adult_confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index profiles_username_lower_idx on public.profiles (lower(username));
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (home_city) on public.profiles to authenticated;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

create policy "Läs egen profil, admin läser alla" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select private.is_admin()));
create policy "Ändra egen profil" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Rollen tas aldrig från användarens metadata. Konton utan användarnamn
-- (till exempel aktivitetskontot för keep-alive) får ingen profil.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if btrim(coalesce(new.raw_user_meta_data->>'username','')) <> '' then
    if new.raw_user_meta_data->>'adult_confirmed' is distinct from 'true' then
      raise exception 'adult_confirmation_required';
    end if;
    insert into public.profiles (id, username)
    values (new.id, btrim(new.raw_user_meta_data->>'username'));
  end if;
  return new;
end $$;
revoke all on function private.handle_new_user() from public;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function public.username_available(p_username text) returns boolean
language sql stable security definer set search_path = '' as $$
  select char_length(btrim(coalesce(p_username,''))) between 2 and 30
    and not exists (select 1 from public.profiles where lower(username) = lower(btrim(p_username)));
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Matcher ----------------------------------------------------------------
drop policy if exists "Enable delete for all users" on public.matches;
drop policy if exists "Enable insert for all users" on public.matches;
drop policy if exists "Enable read access for all users" on public.matches;
drop policy if exists "Enable update for all users" on public.matches;
drop policy if exists "Public insert matches" on public.matches;
drop policy if exists "Public read matches" on public.matches;

alter table public.matches add column if not exists age_group text;
alter table public.matches drop column private_password;
alter table public.matches drop column players;
alter table public.matches alter column created_by type uuid using created_by::uuid;
alter table public.matches alter column created_by set not null;
alter table public.matches add constraint matches_created_by_fkey
  foreign key (created_by) references public.profiles(id) on delete cascade;
create index if not exists matches_city_key_idx on public.matches (city_key);
create index if not exists matches_created_by_idx on public.matches (created_by);

create table private.match_passwords (
  match_id uuid primary key references public.matches(id) on delete cascade,
  password_hash text not null
);
alter table private.match_passwords enable row level security;
revoke all on private.match_passwords from public, anon, authenticated;

alter table public.matches enable row level security;
revoke all on public.matches from public, anon, authenticated;
grant select, delete on public.matches to authenticated;
create policy "Inloggade läser matcher" on public.matches
  for select to authenticated using (true);
create policy "Arrangör eller admin raderar" on public.matches
  for delete to authenticated using (created_by = (select auth.uid()) or (select private.is_admin()));

-- Deltagare --------------------------------------------------------------
drop policy if exists "Users can insert themselves as match player" on public.match_players;
drop policy if exists "Users can read own match participations" on public.match_players;
drop policy if exists "Users can remove themselves from match" on public.match_players;
alter table public.match_players alter column match_id set not null;
alter table public.match_players alter column player_id set not null;
alter table public.match_players add constraint match_players_player_id_fkey
  foreign key (player_id) references public.profiles(id) on delete cascade;
alter table public.match_players add constraint match_players_once unique (match_id, player_id);
create index if not exists match_players_player_id_idx on public.match_players (player_id);
alter table public.match_players enable row level security;
revoke all on public.match_players from public, anon, authenticated;
grant select, delete on public.match_players to authenticated;
create policy "Inloggade läser deltagare" on public.match_players
  for select to authenticated using (true);
create policy "Lämna själv" on public.match_players
  for delete to authenticated using (player_id = (select auth.uid()));

-- Funktioner -------------------------------------------------------------
create function public.create_match(p_match jsonb, p_password text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles;
  new_id uuid;
  wants_private boolean := coalesce((p_match->>'is_private')::boolean, false);
  max_p integer := (p_match->>'max_players')::integer;
begin
  select * into me from public.profiles where id = auth.uid();
  if not found then raise exception 'not_authenticated'; end if;
  if coalesce(char_length(btrim(p_match->>'title')),0) not between 1 and 100
    or coalesce(char_length(btrim(p_match->>'area')),0) not between 1 and 50
    or coalesce(char_length(btrim(p_match->>'city_key')),0) not between 1 and 50
    or coalesce(char_length(p_match->>'description'),0) > 1000
    or coalesce(max_p,0) not between 2 and 50
    or coalesce(p_match->>'surface','') not in ('Grus','Konstgräs','Naturgräs','Asfalt')
    or coalesce(p_match->>'play_style','match') not in ('spontanspel','träning','match')
    or coalesce(p_match->>'age_group','all') not in ('18_plus','all')
    or coalesce((p_match->>'latitude')::numeric,0) not between -90 and 90
    or coalesce((p_match->>'longitude')::numeric,0) not between -180 and 180
    or (p_match->>'latitude' is null) <> (p_match->>'longitude' is null)
    or coalesce(p_match->>'referee_status','none') not in ('none','needed','contacted','confirmed')
  then raise exception 'invalid_match'; end if;
  -- Ogiltiga datum och tider ger fel i omvandlingen.
  perform (p_match->>'date')::date, (p_match->>'time')::time;
  if p_match->>'date' is null or p_match->>'time' is null or (p_match->>'date')::date < current_date - 1
  then raise exception 'invalid_match'; end if;
  if wants_private and char_length(coalesce(p_password,'')) not between 4 and 72
  then raise exception 'password_required'; end if;

  insert into public.matches (id, title, description, date, time, max_players, surface, has_ball,
    requires_football_shoes, play_style, age_group, referee_status, area, city, city_key,
    latitude, longitude, is_private, created_by, creator_name, created_at)
  values (gen_random_uuid(), btrim(p_match->>'title'), nullif(btrim(p_match->>'description'),''),
    to_char((p_match->>'date')::date,'YYYY-MM-DD'), to_char((p_match->>'time')::time,'HH24:MI'), max_p, p_match->>'surface',
    coalesce((p_match->>'has_ball')::boolean,false), coalesce((p_match->>'requires_football_shoes')::boolean,false),
    p_match->>'play_style', p_match->>'age_group', p_match->>'referee_status',
    btrim(p_match->>'area'), btrim(p_match->>'area'), btrim(p_match->>'city_key'),
    (p_match->>'latitude')::numeric, (p_match->>'longitude')::numeric, wants_private, me.id, me.username, now())
  returning id into new_id;
  if wants_private then
    insert into private.match_passwords values (new_id, extensions.crypt(p_password, extensions.gen_salt('bf')));
  end if;
  insert into public.match_players (match_id, player_id, player_name) values (new_id, me.id, me.username);
  return new_id;
end $$;

drop function public.join_match_secure(uuid, text, text);
create function public.join_match_secure(p_match_id uuid, p_password text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles;
  m public.matches;
begin
  select * into me from public.profiles where id = auth.uid();
  if not found then raise exception 'not_authenticated'; end if;
  -- Radlåset gör att två spelare inte kan ta samma sista plats.
  select * into m from public.matches where id = p_match_id for update;
  if not found then raise exception 'match_not_found'; end if;
  if exists (select 1 from public.match_players where match_id = m.id and player_id = me.id) then return; end if;
  if (m.date::date + m.time::time) < (now() at time zone 'Europe/Stockholm') - interval '2 hours'
  then raise exception 'match_finished'; end if;
  if coalesce(m.is_private,false) and m.created_by <> me.id and not exists (
    select 1 from private.match_passwords p
    where p.match_id = m.id and p.password_hash = extensions.crypt(coalesce(p_password,''), p.password_hash)
  ) then raise exception 'invalid_password'; end if;
  if (select count(*) from public.match_players where match_id = m.id) >= m.max_players
  then raise exception 'match_full'; end if;
  insert into public.match_players (match_id, player_id, player_name) values (m.id, me.id, me.username);
end $$;

create function public.admin_delete_user(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_user_id = auth.uid() then raise exception 'cannot_delete_self'; end if;
  delete from auth.users where id = p_user_id;
end $$;

-- Raderar kontot, profilen, anmälningarna och de matcher som användaren ordnar.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.create_match(jsonb,text), public.join_match_secure(uuid,text), public.admin_delete_user(uuid), public.delete_my_account() from public, anon;
grant execute on function public.create_match(jsonb,text), public.join_match_secure(uuid,text), public.admin_delete_user(uuid), public.delete_my_account() to authenticated;

-- public.users (gamla lösenordsdata) lämnas låst och tom. Ta bort den senare.
