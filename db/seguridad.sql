-- Se ejecuta después de cada migración (idempotente).
-- La app se conecta solo desde el servidor, con el usuario dueño de las tablas.
-- En Supabase, esto bloquea la API pública automática (roles anon/authenticated):
-- nadie puede leer ni escribir datos con la "anon key", aunque la consiga.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all tables in schema public from anon, authenticated';
    execute 'revoke all on all sequences in schema public from anon, authenticated';
    execute 'revoke execute on all functions in schema public from anon, authenticated, public';
    execute 'alter default privileges in schema public revoke all on tables from anon, authenticated';
    execute 'alter default privileges in schema public revoke all on sequences from anon, authenticated';
    execute 'alter default privileges in schema public revoke execute on functions from anon, authenticated, public';
  end if;
end $$;
