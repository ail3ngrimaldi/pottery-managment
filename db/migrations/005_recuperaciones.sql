-- Etapa 2 · faltas, recuperaciones, feriados y cierres

-- Días o clases en que el taller no abre (feriados, vacaciones, horneadas, etc.)
create table closures (
  id            uuid primary key default gen_random_uuid(),
  date          date not null,
  slot_id       uuid references slots(id) on delete cascade,   -- null = todo el día
  reason        text not null,
  gives_credit  boolean not null default true,                 -- las alumnas afectadas pueden recuperar
  created_by    uuid references accounts(id) on delete set null,
  created_at    timestamptz not null default now()
);
create unique index closures_day_idx on closures(date) where slot_id is null;
create unique index closures_slot_idx on closures(date, slot_id) where slot_id is not null;

-- "No voy a la clase del martes 9": libera el lugar y, si se avisó a tiempo, da un crédito para recuperar.
create table absences (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references students(id) on delete cascade,
  slot_id      uuid not null references slots(id) on delete cascade,
  date         date not null,
  source       text not null check (source in ('aviso', 'taller', 'cierre')),
  earns_credit boolean not null,
  closure_id   uuid references closures(id) on delete cascade,
  created_by   uuid references accounts(id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (student_id, slot_id, date)
);
create index absences_class_idx on absences(slot_id, date);

-- "Voy a recuperar el jueves 11 a las 18": ocupa un lugar libre de otro turno del mismo grupo.
create table makeups (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references students(id) on delete cascade,
  slot_id     uuid not null references slots(id) on delete cascade,
  date        date not null,
  absence_id  uuid unique references absences(id) on delete set null,  -- el crédito que usó (null = la agregó el taller sin crédito)
  created_by  uuid references accounts(id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (student_id, slot_id, date)
);
create index makeups_class_idx on makeups(slot_id, date);

insert into settings (key, value) values
  ('aviso_horas', '2'),
  ('max_recuperaciones_mes', '2'),
  ('credito_dias', '30'),
  ('semanas_reserva', '3')
on conflict (key) do nothing;
