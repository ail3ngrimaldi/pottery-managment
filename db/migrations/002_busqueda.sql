-- Búsqueda sin tildes ni mayúsculas (sin depender de la extensión unaccent)
create or replace function unaccent_lower(text) returns text
language sql immutable parallel safe as $$
  select translate(lower($1), 'áéíóúüñàèìòùâêîôûäëïö', 'aeiouunaeiouaeiouaeio')
$$;
