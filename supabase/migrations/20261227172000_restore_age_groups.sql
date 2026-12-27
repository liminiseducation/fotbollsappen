-- Öppnar appens ursprungliga åldersgrupper igen i create_match.
do $$
declare
  body text := pg_get_functiondef('public.create_match(jsonb,text)'::regprocedure);
  old_list text := $q$not in ('18_plus','all')$q$;
begin
  if position(old_list in body) = 0 then raise exception 'create_match har ändrats'; end if;
  execute replace(body, old_list, $q$not in ('6_9','10_12','13_15','16_18','18_plus','all')$q$);
end $$;
