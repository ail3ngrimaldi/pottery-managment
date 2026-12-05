-- Planes iniciales con los precios del taller (solo si todavía no hay ninguno cargado)
insert into plans (name, category, classes_per_week, price)
select v.name, v.category, v.cpw, v.price
from (values
  ('Adultos · 1 vez por semana', 'adultos', 1, 96000),
  ('Adolescentes · 1 vez por semana', 'adolescentes', 1, 96000),
  ('Niños · 1 vez por semana', 'ninos', 1, 84000)
) as v(name, category, cpw, price)
where not exists (select 1 from plans);
