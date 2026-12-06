import "server-only";
import type postgres from "postgres";
import { sql } from "./db";
import type { Category } from "./format";
import { addDays, classStartsAt, hoursUntil, isoWeekday, todayAR } from "./dates";
import type { Settings } from "./settings";

type Db = postgres.Sql | postgres.TransactionSql;

/** Una clase concreta (turno + fecha) con su ocupación real. */
export type ClassOcc = {
  slot_id: string;
  date: string;
  category: Category;
  weekday: number;
  start_time: string;
  end_time: string;
  capacity: number;
  /** alumnas con ese turno fijo */
  fixed: number;
  /** de esas, las que avisaron que no van */
  absent: number;
  /** las que vienen a recuperar */
  makeups: number;
  /** motivo si el taller está cerrado ese día/turno */
  closed: string | null;
  taken: number;
  free: number;
};

/** Clases (turno × fecha) entre dos fechas, con lugares libres. */
export async function getClasses(
  from: string,
  to: string,
  opts: { category?: Category; slotId?: string; db?: Db } = {},
): Promise<ClassOcc[]> {
  const db = opts.db ?? sql;
  const rows = await db<Omit<ClassOcc, "taken" | "free">[]>`
    with d as (
      select gs::date as date from generate_series(${from}::date, ${to}::date, interval '1 day') gs
    )
    select sl.id as slot_id, to_char(d.date, 'YYYY-MM-DD') as date, sl.category, sl.weekday,
           sl.start_time, sl.end_time, sl.capacity,
           (select count(*)::int from enrollments e join students s on s.id = e.student_id
             where e.slot_id = sl.id and s.active and s.joined_on <= d.date) as fixed,
           (select count(*)::int from absences a
              join enrollments e on e.student_id = a.student_id and e.slot_id = a.slot_id
              join students s on s.id = a.student_id
             where a.slot_id = sl.id and a.date = d.date and s.active and s.joined_on <= d.date) as absent,
           (select count(*)::int from makeups m join students s on s.id = m.student_id
             where m.slot_id = sl.id and m.date = d.date and s.active) as makeups,
           (select c.reason from closures c
             where c.date = d.date and (c.slot_id is null or c.slot_id = sl.id)
             order by c.slot_id nulls first limit 1) as closed
    from d join slots sl on sl.weekday = extract(isodow from d.date) and sl.active
    where true
      ${opts.category ? db`and sl.category = ${opts.category}` : db``}
      ${opts.slotId ? db`and sl.id = ${opts.slotId}` : db``}
    order by d.date, sl.start_time, sl.category`;
  return rows.map((r) => {
    const taken = r.fixed - r.absent + r.makeups;
    return { ...r, taken, free: r.closed ? 0 : r.capacity - taken };
  });
}

export async function getClass(slotId: string, date: string, db?: Db): Promise<ClassOcc | null> {
  const [c] = await getClasses(date, date, { slotId, db });
  return c ?? null;
}

export type Credit = {
  id: string;
  student_id: string;
  /** fecha de la clase perdida */
  date: string;
  source: "aviso" | "taller" | "cierre";
  /** último día en que se puede recuperar */
  expires: string;
};

/** Créditos sin usar y vigentes, el que vence primero arriba. */
export async function getCredits(studentIds: string[], s: Settings, db: Db = sql): Promise<Credit[]> {
  if (!studentIds.length) return [];
  return db<Credit[]>`
    select a.id, a.student_id, to_char(a.date, 'YYYY-MM-DD') as date, a.source,
           to_char(a.date + ${s.creditoDias}::int, 'YYYY-MM-DD') as expires
    from absences a
    where a.student_id in ${db(studentIds)} and a.earns_credit
      and not exists (select 1 from makeups m where m.absence_id = a.id)
      and a.date + ${s.creditoDias}::int >= ${todayAR()}::date
    order by a.date + ${s.creditoDias}::int, a.created_at`;
}

/** Cantidad de recuperaciones de una alumna en el mes de una fecha */
export async function makeupsInMonth(studentId: string, date: string, db: Db = sql): Promise<number> {
  const [r] = await db<{ n: number }[]>`
    select count(*)::int as n from makeups
    where student_id = ${studentId} and date_trunc('month', date) = date_trunc('month', ${date}::date)`;
  return r.n;
}

export type AgendaItem = {
  key: string;
  student_id: string;
  kind: "fija" | "recupera";
  slot_id: string;
  date: string;
  start_time: string;
  end_time: string;
  closed: string | null;
  /** solo clases fijas: la falta avisada, si hay */
  absence_id: string | null;
  absence_source: "aviso" | "taller" | "cierre" | null;
  absence_credit: boolean | null;
  /** el crédito de esa falta ya se usó en una recuperación */
  absence_used: boolean | null;
  /** solo recuperaciones */
  makeup_id: string | null;
};

/** Próximas clases de cada alumna: sus turnos fijos + las recuperaciones anotadas. */
export async function getAgenda(studentIds: string[], from: string, to: string): Promise<AgendaItem[]> {
  if (!studentIds.length) return [];
  const rows = await sql<AgendaItem[]>`
    with d as (
      select gs::date as date from generate_series(${from}::date, ${to}::date, interval '1 day') gs
    )
    select s.id::text || sl.id::text || d.date::text as key, s.id as student_id, 'fija' as kind, sl.id as slot_id,
           to_char(d.date, 'YYYY-MM-DD') as date, sl.start_time, sl.end_time,
           (select c.reason from closures c where c.date = d.date and (c.slot_id is null or c.slot_id = sl.id)
             order by c.slot_id nulls first limit 1) as closed,
           a.id as absence_id, a.source as absence_source, a.earns_credit as absence_credit,
           (a.id is not null and exists (select 1 from makeups m where m.absence_id = a.id)) as absence_used,
           null::uuid as makeup_id
    from students s
    join enrollments e on e.student_id = s.id
    join slots sl on sl.id = e.slot_id and sl.active
    join d on extract(isodow from d.date) = sl.weekday and d.date >= s.joined_on
    left join absences a on a.student_id = s.id and a.slot_id = sl.id and a.date = d.date
    where s.id in ${sql(studentIds)}
    union all
    select m.id::text, m.student_id, 'recupera', sl.id, to_char(m.date, 'YYYY-MM-DD'), sl.start_time, sl.end_time,
           (select c.reason from closures c where c.date = m.date and (c.slot_id is null or c.slot_id = sl.id)
             order by c.slot_id nulls first limit 1),
           null, null, null, null, m.id
    from makeups m join slots sl on sl.id = m.slot_id
    where m.student_id in ${sql(studentIds)} and m.date between ${from} and ${to}
    order by date, start_time`;
  return rows;
}

/** Error con un mensaje para mostrarle a la persona */
export class UserError extends Error {}

/** Serializa los cambios de una misma clase para que dos personas no tomen el último lugar a la vez */
async function lockClass(tx: Db, slotId: string, date: string) {
  await tx`select pg_advisory_xact_lock(hashtext(${slotId + date}))`;
}

type SlotRow = { id: string; category: Category; weekday: number; start_time: string; active: boolean };

async function loadSlot(tx: Db, slotId: string): Promise<SlotRow> {
  const [sl] = await tx<SlotRow[]>`select id, category, weekday, start_time, active from slots where id = ${slotId}`;
  if (!sl || !sl.active) throw new UserError("Ese turno ya no existe.");
  return sl;
}

function checkDateMatches(sl: SlotRow, date: string) {
  if (isoWeekday(date) !== sl.weekday) throw new UserError("La fecha no coincide con el día del turno.");
}

async function isClosed(tx: Db, slotId: string, date: string): Promise<boolean> {
  const [r] = await tx`select 1 from closures where date = ${date} and (slot_id is null or slot_id = ${slotId}) limit 1`;
  return !!r;
}

type StudentRow = { id: string; category: Category; joined_on: string; active: boolean; account_id: string | null };

export async function loadStudent(tx: Db, studentId: string): Promise<StudentRow> {
  const [st] = await tx<StudentRow[]>`
    select id, category, to_char(joined_on, 'YYYY-MM-DD') as joined_on, active, account_id from students where id = ${studentId}`;
  if (!st) throw new UserError("No encontramos a la alumna.");
  return st;
}

/**
 * Avisa una falta. Da crédito si se avisa con la anticipación configurada
 * (o si `credit` lo fuerza, cuando lo carga el taller).
 */
export async function createAbsence(
  tx: Db,
  p: { studentId: string; slotId: string; date: string; s: Settings; by: string; source: "aviso" | "taller"; credit?: boolean },
): Promise<{ id: string; earnsCredit: boolean }> {
  const st = await loadStudent(tx, p.studentId);
  const sl = await loadSlot(tx, p.slotId);
  checkDateMatches(sl, p.date);
  const [enr] = await tx`select 1 from enrollments where student_id = ${p.studentId} and slot_id = ${p.slotId}`;
  if (!enr) throw new UserError("Ese no es su turno fijo.");
  if (p.date < st.joined_on) throw new UserError("Esa clase es anterior a su ingreso.");
  if (await isClosed(tx, p.slotId, p.date)) throw new UserError("Ese día el taller está cerrado.");
  const hours = hoursUntil(p.date, sl.start_time);
  if (p.source === "aviso" && hours <= 0) throw new UserError("Esa clase ya empezó.");
  const earnsCredit = p.credit ?? hours >= p.s.avisoHoras;
  const [row] = await tx<{ id: string; earns_credit: boolean }[]>`
    insert into absences (student_id, slot_id, date, source, earns_credit, created_by)
    values (${p.studentId}, ${p.slotId}, ${p.date}, ${p.source}, ${earnsCredit}, ${p.by})
    on conflict (student_id, slot_id, date) do update set student_id = excluded.student_id
    returning id, earns_credit`;
  return { id: row.id, earnsCredit: row.earns_credit };
}

/** "Al final voy": borra la falta si el lugar sigue libre y el crédito no se usó. */
export async function undoAbsence(tx: Db, absenceId: string, opts: { asAdmin: boolean }) {
  const [a] = await tx<{ id: string; slot_id: string; date: string; source: string; used: boolean; start_time: string }[]>`
    select a.id, a.slot_id, to_char(a.date, 'YYYY-MM-DD') as date, a.source, sl.start_time,
           exists (select 1 from makeups m where m.absence_id = a.id) as used
    from absences a join slots sl on sl.id = a.slot_id where a.id = ${absenceId}`;
  if (!a) throw new UserError("No encontramos ese aviso.");
  if (!opts.asAdmin) {
    if (a.source !== "aviso") throw new UserError("Esa falta la cargó el taller.");
    if (hoursUntil(a.date, a.start_time) <= 0) throw new UserError("Esa clase ya empezó.");
    if (a.used) throw new UserError("Ya usaste ese crédito en una recuperación. Cancelala primero.");
  }
  await lockClass(tx, a.slot_id, a.date);
  const c = await getClass(a.slot_id, a.date, tx);
  if (!opts.asAdmin && c && c.free < 1) throw new UserError("Tu lugar ya lo tomó otra persona. Elegí otro día para recuperar.");
  await tx`delete from absences where id = ${absenceId}`;
}

/**
 * Anota a una alumna para recuperar en otra clase de su grupo.
 * La alumna necesita un crédito vigente y no pasar el máximo del mes; el taller puede saltear límites.
 */
export async function createMakeup(
  tx: Db,
  p: {
    studentId: string;
    slotId: string;
    date: string;
    s: Settings;
    by: string;
    asAdmin?: boolean;
    /** el taller puede anotar sin crédito (clase extra) */
    useCredit?: boolean;
    /** el taller puede pasarse del cupo */
    force?: boolean;
    /** "cambiar de día": avisa la falta de esta clase y usa ese crédito */
    moveFrom?: { slotId: string; date: string };
  },
): Promise<{ id: string; usedCredit: boolean }> {
  const st = await loadStudent(tx, p.studentId);
  if (!st.active) throw new UserError("La alumna no está activa.");
  const sl = await loadSlot(tx, p.slotId);
  checkDateMatches(sl, p.date);
  if (sl.category !== st.category) throw new UserError("Solo se puede recuperar en turnos del mismo grupo.");
  const [own] = await tx`select 1 from enrollments where student_id = ${p.studentId} and slot_id = ${p.slotId}`;
  if (own) throw new UserError("Ese ya es su turno fijo.");
  if (await isClosed(tx, p.slotId, p.date)) throw new UserError("Ese día el taller está cerrado.");
  const today = todayAR();
  if (!p.asAdmin) {
    if (hoursUntil(p.date, sl.start_time) <= 0) throw new UserError("Esa clase ya empezó.");
    if (p.date > addDays(today, p.s.semanasReserva * 7)) throw new UserError("Todavía no se puede reservar para esa fecha.");
  }
  const [dup] = await tx`select 1 from makeups where student_id = ${p.studentId} and slot_id = ${p.slotId} and date = ${p.date}`;
  if (dup) throw new UserError("Ya está anotada en esa clase.");

  await lockClass(tx, p.slotId, p.date);

  if (p.moveFrom) {
    const abs = await createAbsence(tx, {
      studentId: p.studentId, slotId: p.moveFrom.slotId, date: p.moveFrom.date, s: p.s, by: p.by,
      source: p.asAdmin ? "taller" : "aviso",
    });
    if (!abs.earnsCredit)
      throw new UserError(`Para cambiar de día hay que avisar con al menos ${p.s.avisoHoras} h de anticipación.`);
  }

  if (!p.asAdmin) {
    const n = await makeupsInMonth(p.studentId, p.date, tx);
    if (n >= p.s.maxRecuperacionesMes)
      throw new UserError(
        `Ya tenés ${n} recuperacion${n === 1 ? "" : "es"} ese mes (el máximo es ${p.s.maxRecuperacionesMes}).`,
      );
  }

  let absenceId: string | null = null;
  if (p.useCredit ?? true) {
    const credits = await getCredits([p.studentId], p.s, tx);
    const fit = credits.find((c) => c.expires >= p.date);
    if (fit) absenceId = fit.id;
    else if (!p.asAdmin)
      throw new UserError(
        credits.length
          ? `Tu crédito vence el ${credits[0].expires.split("-").reverse().slice(0, 2).join("/")}: elegí una clase antes de esa fecha.`
          : "No tenés clases para recuperar. Primero avisá una falta.",
      );
  }

  const c = await getClass(p.slotId, p.date, tx);
  if (!c || c.free < 1) {
    if (!(p.asAdmin && p.force)) throw new UserError("Esa clase ya está completa. Probá con otra.");
  }

  const [row] = await tx<{ id: string }[]>`
    insert into makeups (student_id, slot_id, date, absence_id, created_by)
    values (${p.studentId}, ${p.slotId}, ${p.date}, ${absenceId}, ${p.by}) returning id`;
  return { id: row.id, usedCredit: !!absenceId };
}

/**
 * Cancela una recuperación. Con aviso a tiempo el crédito vuelve;
 * si es tarde, el lugar se libera igual pero el crédito se pierde.
 */
export async function cancelMakeup(
  tx: Db,
  makeupId: string,
  s: Settings,
  opts: { asAdmin: boolean },
): Promise<{ creditBack: boolean }> {
  const [m] = await tx<{ id: string; absence_id: string | null; date: string; start_time: string }[]>`
    select m.id, m.absence_id, to_char(m.date, 'YYYY-MM-DD') as date, sl.start_time
    from makeups m join slots sl on sl.id = m.slot_id where m.id = ${makeupId}`;
  if (!m) throw new UserError("No encontramos esa recuperación.");
  const hours = hoursUntil(m.date, m.start_time);
  if (!opts.asAdmin && hours <= 0) throw new UserError("Esa clase ya empezó.");
  const late = !opts.asAdmin && hours < s.avisoHoras;
  if (late && m.absence_id) await tx`update absences set earns_credit = false where id = ${m.absence_id}`;
  await tx`delete from makeups where id = ${makeupId}`;
  return { creditBack: !!m.absence_id && !late };
}

/** Clases disponibles para recuperar (mismo grupo, con lugar, sin las propias) */
export async function getMakeupOptions(
  studentId: string,
  category: Category,
  s: Settings,
): Promise<(ClassOcc & { mine: boolean })[]> {
  const today = todayAR();
  const [classes, own, booked] = await Promise.all([
    getClasses(today, addDays(today, s.semanasReserva * 7), { category }),
    sql<{ slot_id: string }[]>`select slot_id from enrollments where student_id = ${studentId}`,
    sql<{ slot_id: string; date: string }[]>`
      select slot_id, to_char(date, 'YYYY-MM-DD') as date from makeups where student_id = ${studentId} and date >= ${today}`,
  ]);
  const ownIds = new Set(own.map((o) => o.slot_id));
  const now = new Date();
  return classes
    .filter((c) => !ownIds.has(c.slot_id) && !c.closed && classStartsAt(c.date, c.start_time) > now)
    .map((c) => ({ ...c, mine: booked.some((b) => b.slot_id === c.slot_id && b.date === c.date) }));
}

/** Crea un cierre y genera las faltas (con o sin crédito) para las alumnas afectadas. */
export async function createClosure(
  tx: Db,
  p: { date: string; slotId: string | null; reason: string; givesCredit: boolean; by: string },
): Promise<{ affected: number; cancelledMakeups: number }> {
  const [dup] = await tx`
    select 1 from closures where date = ${p.date} and (slot_id is null or ${p.slotId}::uuid is null or slot_id = ${p.slotId})`;
  if (dup) throw new UserError("Ya hay un cierre cargado para ese día.");
  const [cl] = await tx<{ id: string }[]>`
    insert into closures (date, slot_id, reason, gives_credit, created_by)
    values (${p.date}, ${p.slotId}, ${p.reason}, ${p.givesCredit}, ${p.by}) returning id`;
  const slotFilter = p.slotId ? tx`and sl.id = ${p.slotId}` : tx``;
  const affected = await tx`
    insert into absences (student_id, slot_id, date, source, earns_credit, closure_id, created_by)
    select s.id, sl.id, ${p.date}, 'cierre', ${p.givesCredit}, ${cl.id}, ${p.by}
    from slots sl join enrollments e on e.slot_id = sl.id join students s on s.id = e.student_id
    where sl.weekday = ${isoWeekday(p.date)} and sl.active and s.active and s.joined_on <= ${p.date} ${slotFilter}
    on conflict (student_id, slot_id, date)
      do update set earns_credit = absences.earns_credit or excluded.earns_credit
    returning id`;
  const cancelled = await tx`
    delete from makeups m using slots sl
    where m.slot_id = sl.id and m.date = ${p.date} ${slotFilter}
    returning m.id`;
  return { affected: affected.length, cancelledMakeups: cancelled.length };
}

export type Closure = {
  id: string;
  date: string;
  slot_id: string | null;
  reason: string;
  gives_credit: boolean;
  weekday: number | null;
  start_time: string | null;
  end_time: string | null;
  category: Category | null;
};

export async function getClosures(from: string): Promise<Closure[]> {
  return sql<Closure[]>`
    select c.id, to_char(c.date, 'YYYY-MM-DD') as date, c.slot_id, c.reason, c.gives_credit,
           sl.weekday, sl.start_time, sl.end_time, sl.category
    from closures c left join slots sl on sl.id = c.slot_id
    where c.date >= ${from}
    order by c.date, sl.start_time nulls first`;
}

export function deadlineText(hours: number): string {
  return hours === 1 ? "1 hora" : `${hours} horas`;
}
