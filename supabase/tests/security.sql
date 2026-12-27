-- Varje rad måste ge ok. Kör: supabase/tests/run.sh
\set ON_ERROR_STOP on
create function pg_temp.as_user(u text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', u, false); end $$;
create function pg_temp.fails(q text, expected text, label text) returns text language plpgsql as $$ begin
  begin execute q; exception when others then
    if sqlerrm ilike '%'||expected||'%' then return 'ok   '||label; end if;
    raise exception 'FEL: % gav "%"', label, sqlerrm; end;
  raise exception 'FEL: % borde ha nekats', label; end $$;
create function pg_temp.is(a anyelement, b anyelement, label text) returns text language plpgsql as $$ begin
  if a is not distinct from b then return 'ok   '||label; end if;
  raise exception 'FEL: % (fick %, väntade %)', label, a, b; end $$;
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','a@x','{"adult_confirmed":true,"username":"Anna","role":"admin"}'),
 ('00000000-0000-0000-0000-00000000000b','b@x','{"adult_confirmed":true,"username":"Bo"}'),
 ('00000000-0000-0000-0000-00000000000c','c@x','{"adult_confirmed":true,"username":"Cia"}'),
 ('00000000-0000-0000-0000-00000000000d','d@x','{"adult_confirmed":true,"username":"Admin"}'),
 ('00000000-0000-0000-0000-00000000000e','cron@x','{}');
update public.profiles set role='admin' where username='Admin';
select pg_temp.is((select role from public.profiles where username='Anna'),'user','roll i metadata ignoreras');
select pg_temp.is((select count(*) from public.profiles),4::bigint,'cron-konto får ingen profil');
select pg_temp.fails($$insert into auth.users(email,raw_user_meta_data) values('z@x','{"adult_confirmed":true,"username":"anna"}')$$,'duplicate','samma användarnamn nekas oavsett versaler');
select pg_temp.fails($$insert into auth.users(email,raw_user_meta_data) values('y@x','{"username":"Ung"}')$$,'adult_confirmation_required','konto kräver intygad ålder');

set role anon; select pg_temp.as_user('');
select pg_temp.fails('select * from public.matches','permission denied','utloggad läser inte matcher');
select pg_temp.fails('select * from public.match_players','permission denied','utloggad läser inte deltagare');
select pg_temp.fails('select * from public.profiles','permission denied','utloggad läser inte profiler');
select pg_temp.fails('select public.delete_my_account()','permission denied','utloggad raderar inget konto');
select pg_temp.fails($$select public.allow_registration('x')$$,'permission denied','utloggad når inte kontospärren');
select pg_temp.fails('select * from public.users','permission denied','utloggad läser inte gamla lösenord');
select pg_temp.fails($$select public.create_match('{}')$$,'permission denied','utloggad skapar inte match');
select pg_temp.is(public.username_available('ANNA'),false,'upptaget namn');
select pg_temp.is(public.username_available('Ny'),true,'ledigt namn');

set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.is((select count(*) from public.profiles),1::bigint,'användare ser bara sin profil');
update public.profiles set home_city='Lerum';
select pg_temp.fails($$update public.profiles set role='admin'$$,'permission denied','kan inte göra sig till admin');
select pg_temp.fails($$insert into public.matches(title) values('x')$$,'permission denied','kan inte kringgå create_match');
select pg_temp.fails($$update public.matches set title='x'$$,'permission denied','kan inte ändra matcher direkt');
select pg_temp.fails('select * from private.match_passwords','permission denied','matchlösenord kan inte läsas');
create temp table ids(k text, id uuid); grant all on ids to public;
insert into ids select 'open', public.create_match(jsonb_build_object('title','Öppen','area','Lerum','city_key','lerum','date',current_date+1,'time','18:00','max_players',2,'surface','Grus','age_group','10_12','created_by','00000000-0000-0000-0000-00000000000b'));
insert into ids select 'priv', public.create_match(jsonb_build_object('title','Privat','area','Lerum','city_key','lerum','date',current_date+1,'time','18:00','max_players',4,'surface','Grus','is_private',true),'hemligt');
select pg_temp.is((select created_by::text from public.matches where title='Öppen'),'00000000-0000-0000-0000-00000000000a','arrangör tas från inloggningen');
select pg_temp.is((select count(*) from public.match_players),2::bigint,'arrangören är anmäld');
select pg_temp.fails($$select public.create_match('{"title":"P","area":"L","city_key":"l","date":"2099-01-01","time":"18:00","max_players":4,"surface":"Grus","is_private":true}')$$,'password_required','privat match kräver lösenord');
select pg_temp.fails($$select public.create_match('{"title":"P","area":"L","city_key":"l","date":"2099-01-01","time":"18:00","max_players":500,"surface":"Grus"}')$$,'invalid_match','orimligt antal nekas');

select pg_temp.fails($$select public.create_match('{"title":"P","area":"L","city_key":"l","date":"2099-01-01","time":"18:00","max_players":10,"surface":"Grus","age_group":"0_5"}')$$,'invalid_match','okänd åldersgrupp nekas');
select pg_temp.fails($$select public.create_match('{"title":"P","area":"L","city_key":"l","date":"2099-01-01","time":"18:00","max_players":10,"surface":"Grus","latitude":59}')$$,'invalid_match','halv kartposition nekas');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.fails(format('select public.join_match_secure(%L)',(select id from ids where k='priv')),'invalid_password','privat utan lösenord');
select pg_temp.fails(format('select public.join_match_secure(%L,%L)',(select id from ids where k='priv'),'fel'),'invalid_password','privat med fel lösenord');
select public.join_match_secure((select id from ids where k='priv'),'hemligt');
select public.join_match_secure((select id from ids where k='open'));
select public.join_match_secure((select id from ids where k='open'));
select pg_temp.is((select count(*) from public.match_players where player_name='Bo'),2::bigint,'dubbel anmälan ger en plats');
delete from public.matches; select pg_temp.is((select count(*) from public.matches),2::bigint,'kan inte radera andras matcher');
select pg_temp.fails($$select public.admin_delete_user('00000000-0000-0000-0000-00000000000a')$$,'not_authorized','vanlig användare raderar inte konton');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.fails(format('select public.join_match_secure(%L)',(select id from ids where k='open')),'match_full','full match nekas');
delete from public.match_players; select pg_temp.is((select count(*) from public.match_players),4::bigint,'kan inte avanmäla andra');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
delete from public.match_players where match_id=(select id from ids where k='open');
select pg_temp.is((select count(*) from public.match_players),3::bigint,'kan lämna själv');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
select pg_temp.fails(format('select public.join_match_secure(%L)',(select id from ids where k='open')),'not_authenticated','konto utan profil kan inte gå med');
select pg_temp.is((select count(*) from public.matches),2::bigint,'keep-alive kan läsa matcher');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select pg_temp.is((select count(*) from public.profiles),4::bigint,'admin ser alla profiler');
select public.admin_delete_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.is((select count(*) from public.matches),0::bigint,'raderat konto tar med sig sina matcher');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b'); select public.delete_my_account();
reset role;
select pg_temp.is((select count(*) from auth.users where email='b@x'),0::bigint,'eget konto raderas');
select pg_temp.is((select count(*) from auth.users),3::bigint,'andra konton är kvar');
set role service_role;
select pg_temp.is((select count(*) from generate_series(1,12) where public.allow_registration('samma')),10::bigint,'högst 10 konton per timme och uppkoppling');
select pg_temp.is(public.allow_registration('annan'),true,'andra uppkopplingar påverkas inte');
reset role;
