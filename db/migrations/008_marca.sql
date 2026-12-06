-- Marca configurable de cada taller (nombre, logo, color).
-- Si la base ya tenía una dueña, es la instalación original de Kirkira: se cargan sus datos.
-- En una instalación nueva quedan vacíos y se completan en la bienvenida / Ajustes.
create table if not exists assets (
  key         text primary key,
  data        bytea not null,
  mime        text not null,
  updated_at  timestamptz not null default now()
);
alter table assets enable row level security;

insert into settings (key, value)
select k, case when exists (select 1 from accounts where role = 'admin') then kirkira else nuevo end
from (values
  ('taller_nombre',    'Kirkira',                          ''),
  ('marca_texto',      'kirkira.',                         ''),
  ('marca_sobretexto', 'taller',                           ''),
  ('taller_bajada',    'clases de cerámica · san isidro',  'clases de cerámica'),
  ('color_marca',      '#161616',                          '#161616')
) as v(k, kirkira, nuevo)
on conflict (key) do nothing;
