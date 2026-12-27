-- Efterliknar produktionens schema 2026-12-27 för lokala tester.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema extensions; grant usage on schema extensions to public;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
-- Samma förvalda rättigheter som Supabase ger nya objekt i public.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table public.users (id uuid primary key default gen_random_uuid(), username text unique, password_hash text, created_at timestamptz, role text);
create table public.matches (id uuid primary key default gen_random_uuid(), city text, title text, date text, time text, max_players int, play_style text, creator_name text, created_at timestamp, area text, latitude numeric, longitude numeric, requires_football_shoes boolean, players jsonb, created_by text, description text, surface text, has_ball boolean, is_private boolean, private_password text, city_key text, referee_status text);
create table public.match_players (id uuid primary key default gen_random_uuid(), match_id uuid references public.matches(id) on delete cascade, player_name text, created_at timestamptz default now(), player_id uuid);
create function public.join_match_secure(p_match_id uuid, p_player_name text, p_password text) returns void language sql as 'select null::void';
alter table public.users enable row level security; alter table public.matches enable row level security; alter table public.match_players enable row level security;
revoke all on public.users, public.matches, public.match_players from public, anon, authenticated;
create policy "Enable delete for all users" on public.matches for delete using (true);
create policy "Enable insert for all users" on public.matches for insert with check (true);
create policy "Enable read access for all users" on public.matches for select using (true);
create policy "Enable update for all users" on public.matches for update using (true);
create policy "Public insert matches" on public.matches for insert with check (true);
create policy "Public read matches" on public.matches for select using (true);
create policy "Users can read own match participations" on public.match_players for select to authenticated using (player_id = auth.uid());
create policy "Users can insert themselves as match player" on public.match_players for select to authenticated using (player_id = auth.uid());
create policy "Users can remove themselves from match" on public.match_players for delete to authenticated using (player_id = auth.uid());
