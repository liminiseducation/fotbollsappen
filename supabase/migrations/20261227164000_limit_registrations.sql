-- Begränsar nya konton: högst 10 per timme från samma uppkoppling och 500 per dygn totalt.
-- Anropas bara av funktionen register med serverns nyckel.
create table private.registrations (
  id bigint generated always as identity primary key,
  source text not null,
  created_at timestamptz not null default now()
);
create index registrations_source_idx on private.registrations (source, created_at);
alter table private.registrations enable row level security;
revoke all on private.registrations from public, anon, authenticated;

create function public.allow_registration(p_source text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('fotbollsappen_registration'));
  delete from private.registrations where created_at < now() - interval '1 day';
  if (select count(*) from private.registrations) >= 500
    or (select count(*) from private.registrations where source = p_source and created_at > now() - interval '1 hour') >= 10
  then return false; end if;
  insert into private.registrations (source) values (p_source);
  return true;
end $$;
revoke all on function public.allow_registration(text) from public, anon, authenticated;
grant execute on function public.allow_registration(text) to service_role;
