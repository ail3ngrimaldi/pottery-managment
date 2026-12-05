-- Kirkira · esquema inicial (Etapa 1)

-- Cuentas de acceso: dueñas (admin) y alumnas / familias.
-- Una cuenta puede tener varias alumnas (ej.: mamá con dos hijos en el taller de niños).
create table accounts (
  id            uuid primary key default gen_random_uuid(),
  role          text not null check (role in ('admin', 'alumna')),
  name          text not null,
  phone         text unique,            -- solo dígitos, formato 549XXXXXXXXXX
  email         text unique,            -- en minúsculas
  password_hash text,                   -- null hasta que activa la cuenta
  created_at    timestamptz not null default now(),
  check (phone is not null or email is not null)
);

create table plans (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  category         text not null check (category in ('adultos', 'adolescentes', 'ninos')),
  classes_per_week smallint not null default 1,
  price            integer not null check (price >= 0),   -- pesos
  active           boolean not null default true,
  created_at       timestamptz not null default now()
);

create table students (
  id          uuid primary key default gen_random_uuid(),
  account_id  uuid references accounts(id) on delete set null,
  name        text not null,
  category    text not null check (category in ('adultos', 'adolescentes', 'ninos')),
  plan_id     uuid references plans(id),
  notes       text,
  active      boolean not null default true,
  joined_on   date not null default current_date,
  created_at  timestamptz not null default now()
);
create index students_account_idx on students(account_id);

-- Turnos fijos semanales
create table slots (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('adultos', 'adolescentes', 'ninos')),
  weekday     smallint not null check (weekday between 1 and 7),  -- 1 = lunes
  start_time  time not null,
  end_time    time not null,
  capacity    smallint not null check (capacity > 0),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  check (end_time > start_time)
);

-- Alumna X va siempre al turno Y
create table enrollments (
  student_id  uuid not null references students(id) on delete cascade,
  slot_id     uuid not null references slots(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (student_id, slot_id)
);

create table payments (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid references students(id) on delete set null,
  payer_name    text,                    -- para clases sueltas de gente sin cuenta
  kind          text not null check (kind in ('cuota', 'clase_suelta', 'otro')),
  period        date,                    -- primer día del mes (solo cuotas)
  amount        integer not null check (amount >= 0),
  method        text not null check (method in ('transferencia', 'efectivo')),
  status        text not null check (status in ('informado', 'confirmado', 'rechazado')),
  paid_on       date not null default current_date,
  late_fee      boolean not null default false,
  receipt       bytea,
  receipt_mime  text,
  note          text,
  reject_reason text,
  created_by    uuid references accounts(id) on delete set null,
  reviewed_by   uuid references accounts(id) on delete set null,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now(),
  check (kind <> 'cuota' or (period is not null and student_id is not null)),
  check (student_id is not null or payer_name is not null)
);
-- Una sola cuota válida (informada o confirmada) por alumna y mes
create unique index payments_one_cuota_idx on payments(student_id, period)
  where kind = 'cuota' and status <> 'rechazado';
create index payments_period_idx on payments(period);
create index payments_paid_on_idx on payments(paid_on);

create table sessions (
  token_hash  text primary key,
  account_id  uuid not null references accounts(id) on delete cascade,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now()
);

-- Links de un solo uso para activar la cuenta o cambiar la contraseña
create table access_links (
  token_hash  text primary key,
  account_id  uuid not null references accounts(id) on delete cascade,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

create table login_attempts (
  id          bigserial primary key,
  identifier  text not null,
  created_at  timestamptz not null default now()
);
create index login_attempts_idx on login_attempts(identifier, created_at);

create table settings (
  key    text primary key,
  value  text not null
);

insert into settings (key, value) values
  ('vencimiento_dia', '10'),
  ('recargo_porcentaje', '10'),
  ('precio_clase_suelta', '0'),
  ('transferencia_alias', ''),
  ('transferencia_cbu', ''),
  ('transferencia_titular', ''),
  ('whatsapp_taller', '');
