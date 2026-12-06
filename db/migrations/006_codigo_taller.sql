-- Código del taller: con su teléfono (o email) y este código, una alumna crea su contraseña sola la primera vez.
insert into settings (key, value)
values ('codigo_taller', 'barro' || lpad((floor(random() * 10000))::int::text, 4, '0'))
on conflict (key) do nothing;
