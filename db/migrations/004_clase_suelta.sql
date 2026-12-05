-- Precio de la clase suelta por grupo (adolescentes pagan como adultos)
insert into settings (key, value)
select 'precio_clase_suelta_adultos',
       coalesce(nullif((select value from settings where key = 'precio_clase_suelta'), '0'), '30000')
on conflict (key) do nothing;
insert into settings (key, value) values ('precio_clase_suelta_ninos', '24000') on conflict (key) do nothing;
delete from settings where key = 'precio_clase_suelta';
