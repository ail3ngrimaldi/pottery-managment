// Datos ficticios para mostrar la app. Lo usan el botón de Ajustes y `npm run db:demo`.
// Sin imports con alias: este archivo también lo usan los scripts de /scripts.
import { randomUUID } from "node:crypto";
import type postgres from "postgres";
import { hashPassword } from "./password.ts";
import { addDays, isoWeekday, shiftMonth, todayAR } from "./dates.ts";
import { DEMO_PASSWORD, DEMO_PHONES } from "./demo-mode.ts";

const ADULT_NAMES = [
  "Sofía", "Valentina", "Martina", "Lucía", "Camila", "Julieta", "Florencia", "Agustina", "Carolina", "Paula",
  "Victoria", "Micaela", "Rocío", "Belén", "Natalia", "Mariana", "Laura", "Gabriela", "Sol", "Milagros",
  "Romina", "Carla", "Daniela", "Andrea", "Silvia", "Graciela", "Inés", "Clara", "Delfina", "Josefina",
  "Verónica", "Lorena", "Cecilia", "Soledad", "Marcela", "Patricia", "Mónica", "Alejandra", "Eugenia", "Guadalupe",
  "Ximena", "Vanina", "Luciana", "Bárbara", "Antonella", "Melina", "Jimena", "Lourdes", "Rosario", "Pilar",
  "Teresa", "Beatriz", "Susana", "Norma", "Liliana", "Claudia", "Adriana", "Viviana", "Fernanda", "Ivana",
  "Malena", "Abril", "Candela", "Tamara", "Yanina", "Noelia", "Celeste", "Ayelén", "Brenda", "Daiana",
  "Elena", "Irene", "Magdalena", "Mercedes", "Amparo", "Constanza", "Dolores", "Estefanía", "Ludmila", "Paloma",
  "Renata", "Selva", "Virginia", "Agostina", "Gisela", "Lucrecia", "Marina", "Nadia", "Olga", "Rita",
  "Sabrina", "Silvina", "Trinidad", "Valeria", "Zulema", "Ana Laura", "María José", "Ana Clara", "Luz", "Carmen",
];
const KID_NAMES = [
  "Aitana", "Mía", "Olivia", "Isabella", "Catalina", "Juana", "Alma", "Emilia", "Zoe", "Alfonsina",
  "Brisa", "Celina", "Ámbar", "Francesca", "Isabel", "Julia", "Lara", "Lupe", "Maite", "Dalia",
  "Morena", "Nina", "Paz", "Pía", "Regina", "Sara", "Simona", "Uma", "Eloísa", "Vera",
  "Ana Paula", "Bianca", "Chiara", "Clementina", "Fiorella", "Felicitas", "Guillermina", "Helena", "Jazmín", "Iara",
  "Lía", "Luna", "Margarita", "Mora", "Ofelia", "Rufina", "Antonia", "Matilda", "Juliana", "Lucila",
  "Ema", "Faustina", "Indiana", "Joaquina", "Mila", "Manuela", "Malvina", "Aurora", "Tiziana", "Violeta",
];
const SURNAMES = [
  "García", "Fernández", "González", "Rodríguez", "López", "Martínez", "Pérez", "Romero", "Sosa", "Álvarez",
  "Torres", "Ruiz", "Ramírez", "Flores", "Acosta", "Benítez", "Medina", "Herrera", "Suárez", "Aguirre",
  "Giménez", "Gutiérrez", "Pereyra", "Molina", "Castro", "Ortiz", "Silva", "Núñez", "Luna", "Ríos",
  "Cabrera", "Domínguez", "Vázquez", "Ferreyra", "Moreno", "Rojas", "Correa", "Ledesma", "Quiroga", "Figueroa",
  "Bustos", "Ojeda", "Méndez", "Paz", "Vera", "Ibarra", "Godoy", "Cáceres", "Villalba", "Arias",
  "Peralta", "Mansilla", "Ponce", "Carrizo", "Navarro", "Bianchi", "Rossi", "Ferrari", "Russo", "Costa",
  "Lombardi", "Iglesias", "Campos", "Vega", "Sánchez", "Blanco", "Mendoza", "Herrero", "Prieto", "Rivas",
  "Toledo", "Salinas", "Ávila", "Bravo", "Lagos", "Ocampo", "Echeverría", "Larrea", "Urquiza", "Zabala",
];

type Sql = postgres.Sql;
const uid = (): string => randomUUID();

export type DemoSummary = { students: number; slots: number; payments: number };

/** Datos de transferencia de la demo: claramente falsos, para que nadie transfiera a una cuenta real ajena. */
const DEMO_SETTINGS: Record<string, string> = {
  transferencia_alias: "alias.de.prueba",
  transferencia_cbu: "0000000000000000000000",
  transferencia_titular: "Datos de prueba",
  whatsapp_taller: "5491100000000",
};
/** Valores que usaba la primera versión de la demo */
const LEGACY_DEMO_SETTINGS: [string, string][] = [
  ["transferencia_alias", "kirkira.ceramica"],
  ["transferencia_cbu", "0000003100012345678901"],
  ["transferencia_titular", "Kirkira Cerámica"],
  ["whatsapp_taller", "5491144444444"],
];
const DEMO_ADMIN_PHONE = DEMO_PHONES.admin;

/**
 * Borra alumnas, turnos, pagos y clases. Conserva las cuentas de administradoras,
 * salvo la "Dueña Demo" (contraseña conocida), que se borra si no es la que está usando la app.
 * También borra los datos de transferencia de prueba.
 */
export async function clearData(sql: Sql, opts: { keepAccountId?: string } = {}) {
  await sql`truncate plans, students, slots, enrollments, payments, access_links, login_attempts,
                     closures, absences, makeups cascade`;
  // Vuelven los planes con los precios del taller
  await sql`insert into plans (name, category, classes_per_week, price) values
    ('Adultos · 1 vez por semana', 'adultos', 1, 96000),
    ('Adolescentes · 1 vez por semana', 'adolescentes', 1, 96000),
    ('Niños · 1 vez por semana', 'ninos', 1, 84000)`;
  await sql`delete from accounts where role <> 'admin'`;
  await sql`delete from accounts where role = 'admin' and (phone = ${DEMO_ADMIN_PHONE} or email = 'admin@demo.com')
            and id <> ${opts.keepAccountId ?? "00000000-0000-0000-0000-000000000000"}`;
  for (const [key, value] of [...Object.entries(DEMO_SETTINGS), ...LEGACY_DEMO_SETTINGS])
    await sql`update settings set value = '' where key = ${key} and value = ${value}`;
}

export async function loadDemo(sql: Sql, opts: { keepAccountId?: string } = {}): Promise<DemoSummary> {
  // Generador pseudoaleatorio reproducible (mulberry32)
  let seed = 20261;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];
  const shuffled = <T,>(xs: T[]): T[] => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // Nombres sin repetir: se recorre cada lista mezclada
  const deck = (xs: string[]) => {
    let pool: string[] = [];
    return () => {
      if (!pool.length) pool = shuffled(xs);
      return pool.pop()!;
    };
  };
  const adultName = deck(ADULT_NAMES);
  const kidName = deck(KID_NAMES);
  const surname = deck(SURNAMES);

  await clearData(sql, { keepAccountId: opts.keepAccountId });
  await sql`delete from plans`; // la demo usa sus propios planes

  const pass = await hashPassword(DEMO_PASSWORD);
  await sql`insert into accounts (role, name, phone, email, password_hash)
            values ('admin', 'Dueña Demo', ${DEMO_ADMIN_PHONE}, 'admin@demo.com', ${pass})
            on conflict do nothing`;
  // Si ya existía (por ejemplo, la demo pública), vuelve a la contraseña conocida
  await sql`update accounts set password_hash = ${pass} where role = 'admin' and phone = ${DEMO_ADMIN_PHONE}`;

  const plan = (name: string, category: string, cpw: number, price: number) => ({
    id: uid(), name, category, classes_per_week: cpw, price,
  });
  const pAd = plan("Adultos · 1 vez por semana", "adultos", 1, 96000);
  const pAd2 = plan("Adultos · 2 veces por semana", "adultos", 2, 180000);
  const pTe = plan("Adolescentes · 1 vez por semana", "adolescentes", 1, 96000);
  const pNi = plan("Niños · 1 vez por semana", "ninos", 1, 84000);
  await sql`insert into plans ${sql([pAd, pAd2, pTe, pNi])}`;

  const slotDefs: [string, number, string, string, number][] = [
    ["adultos", 1, "18:00", "20:00", 10], ["adultos", 2, "10:00", "12:00", 10], ["adultos", 2, "18:30", "20:30", 10],
    ["adultos", 3, "18:00", "20:00", 10], ["adultos", 4, "10:00", "12:00", 10], ["adultos", 4, "18:30", "20:30", 10],
    ["adultos", 5, "18:00", "20:00", 10], ["adultos", 6, "10:30", "12:30", 10],
    ["ninos", 1, "17:00", "18:15", 8], ["ninos", 2, "17:00", "18:15", 8], ["ninos", 3, "17:00", "18:15", 8],
    ["ninos", 4, "17:00", "18:15", 8], ["ninos", 5, "17:00", "18:15", 8], ["ninos", 6, "09:30", "10:45", 8],
    ["ninos", 6, "14:00", "15:15", 8], ["ninos", 3, "15:30", "16:45", 8],
    ["adolescentes", 5, "16:00", "18:00", 10],
  ];
  const slots = slotDefs.map(([category, weekday, start_time, end_time, capacity]) => ({
    id: uid(), category, weekday, start_time, end_time, capacity,
  }));
  await sql`insert into slots ${sql(slots)}`;
  const enrolledIn = new Map<string, number>(slots.map((s) => [s.id, 0]));

  const today = todayAR();
  const thisMonth = today.slice(0, 7);
  const usedPhones = new Set<string>();
  const phone = () => {
    let p: string;
    do p = "54911" + String(Math.floor(30000000 + rand() * 69999999));
    while (usedPhones.has(p));
    usedPhones.add(p);
    return p;
  };

  type Acc = { id: string; role: string; name: string; phone: string; email: string | null; password_hash: string | null };
  type Stu = { id: string; account_id: string; name: string; category: string; plan_id: string; joined_on: string; price: number };
  const accounts: Acc[] = [];
  const students: Stu[] = [];
  const enrollments: { student_id: string; slot_id: string }[] = [];
  const studentSlots = new Map<string, string[]>();

  function addStudent(category: string, opts: { accountId?: string; name?: string; twice?: boolean } = {}) {
    const last = surname();
    const name = opts.name ?? `${category === "ninos" ? kidName() : adultName()} ${last}`;
    let accountId = opts.accountId;
    if (!accountId) {
      accountId = uid();
      accounts.push({
        id: accountId, role: "alumna",
        name: category === "ninos" ? `Familia ${last}` : name,
        phone: phone(), email: null, password_hash: rand() < 0.7 ? pass : null,
      });
    }
    const p = category === "adultos" ? (opts.twice ? pAd2 : pAd) : category === "ninos" ? pNi : pTe;
    const id = uid();
    students.push({
      id, account_id: accountId, name, category, plan_id: p.id, price: p.price,
      joined_on: rand() < 0.1 ? `${thisMonth}-02` : "2026-03-01",
    });
    const options = slots.filter((s) => s.category === category && enrolledIn.get(s.id)! < s.capacity);
    const chosen = [pick(options)];
    if (opts.twice) {
      const other = options.filter((o) => o !== chosen[0]);
      if (other.length) chosen.push(pick(other));
    }
    for (const sl of chosen) {
      enrolledIn.set(sl.id, enrolledIn.get(sl.id)! + 1);
      enrollments.push({ student_id: id, slot_id: sl.id });
    }
    studentSlots.set(id, chosen.map((c) => c.id));
    return id;
  }

  // Cuentas fijas para probar el portal de alumnas
  const anaAcc = uid();
  accounts.push({ id: anaAcc, role: "alumna", name: "Ana Demo", phone: DEMO_PHONES.alumna, email: "ana@demo.com", password_hash: pass });
  const ana = addStudent("adultos", { accountId: anaAcc, name: "Ana Demo" });
  const famAcc = uid();
  accounts.push({ id: famAcc, role: "alumna", name: "Familia Demo", phone: DEMO_PHONES.familia, email: null, password_hash: pass });
  const kids = [
    addStudent("ninos", { accountId: famAcc, name: "Lola Demo" }),
    addStudent("ninos", { accountId: famAcc, name: "Emma Demo" }),
  ];
  for (const s of students) s.joined_on = "2026-03-01";
  for (let i = 0; i < 71; i++) addStudent("adultos", { twice: rand() < 0.08 });
  for (let i = 0; i < 50; i++) addStudent("ninos");
  for (let i = 0; i < 6; i++) addStudent("adolescentes");

  // Algunos hermanos comparten la cuenta familiar
  for (let i = 0; i < 4; i++) {
    const kid = students.filter((s) => s.category === "ninos" && !kids.includes(s.id))[i * 5 + 2];
    const sibling = students.filter((s) => s.category === "ninos" && !kids.includes(s.id))[i * 5 + 3];
    if (!kid || !sibling) continue;
    const dropped = sibling.account_id;
    sibling.account_id = kid.account_id;
    sibling.name = `${sibling.name.split(" ")[0]} ${kid.name.split(" ").slice(1).join(" ")}`;
    const idx = accounts.findIndex((a) => a.id === dropped);
    if (idx >= 0) accounts.splice(idx, 1);
  }

  await sql`insert into accounts ${sql(accounts)}`;
  await sql`insert into students ${sql(students.map((s) => ({ id: s.id, account_id: s.account_id, name: s.name, category: s.category, plan_id: s.plan_id, joined_on: s.joined_on })))}`;
  await sql`insert into enrollments ${sql(enrollments)}`;

  // Pagos: últimos 6 meses casi todos pagos; el mes actual, a medio cobrar.
  const receipt = (amount: number) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480"><rect width="100%" height="100%" fill="#fff"/><text x="30" y="60" font-family="sans-serif" font-size="20">Comprobante de transferencia</text><text x="30" y="120" font-family="sans-serif" font-size="36">$ ${amount.toLocaleString("es-AR")}</text><text x="30" y="170" font-family="sans-serif" font-size="14" fill="#666">Destino: kirkira.ceramica</text><text x="30" y="200" font-family="sans-serif" font-size="14" fill="#666">(comprobante de demo)</text></svg>`,
    );
  const dayOfMonth = Number(today.slice(8));
  const payments: Record<string, unknown>[] = [];
  for (let back = 6; back >= 0; back--) {
    const month = shiftMonth(thisMonth, -back);
    const isCurrent = back === 0;
    for (const st of students) {
      if (isCurrent && (st.id === ana || kids.includes(st.id))) continue; // todavía no pagaron este mes
      if (st.joined_on > `${month}-28`) continue;
      const r = rand();
      if (isCurrent ? r < 0.42 : r < 0.03) continue; // no pagó
      const method = rand() < 0.55 + (6 - back) * 0.03 ? "transferencia" : "efectivo";
      const late = !isCurrent && rand() < 0.12;
      const day = isCurrent
        ? 1 + Math.floor(rand() * Math.min(9, Math.max(1, dayOfMonth)))
        : late ? 11 + Math.floor(rand() * 10) : 1 + Math.floor(rand() * 9);
      const amount = late ? Math.round(st.price * 1.1) : st.price;
      const transfer = method === "transferencia";
      payments.push({
        id: uid(), student_id: st.id, payer_name: null, kind: "cuota", period: `${month}-01`, amount, method,
        status: isCurrent && transfer && rand() < 0.3 ? "informado" : "confirmado",
        paid_on: `${month}-${String(day).padStart(2, "0")}`, late_fee: late, note: null,
        receipt: transfer ? receipt(amount) : null, receipt_mime: transfer ? "image/svg+xml" : null,
      });
    }
    // clases sueltas
    for (let k = 0; k < 3 + Math.floor(rand() * 4); k++) {
      const d = 1 + Math.floor(rand() * (isCurrent ? Math.max(1, dayOfMonth - 1) : 27));
      const ninos = rand() < 0.3;
      payments.push({
        id: uid(), student_id: null, payer_name: `${ninos ? kidName() : adultName()} ${surname()}`,
        kind: "clase_suelta", period: null, amount: ninos ? 24000 : 30000,
        method: rand() < 0.5 ? "efectivo" : "transferencia", status: "confirmado",
        paid_on: `${month}-${String(d).padStart(2, "0")}`, late_fee: false,
        note: ninos ? "Niños" : "Adultos", receipt: null, receipt_mime: null,
      });
    }
  }
  for (let i = 0; i < payments.length; i += 400) await sql`insert into payments ${sql(payments.slice(i, i + 400))}`;

  // ---- Faltas, recuperaciones y un cierre ----
  const slotById = new Map(slots.map((s) => [s.id, s]));
  const nextDate = (weekday: number, from: string) => addDays(from, (weekday - isoWeekday(from) + 7) % 7);
  const now = Date.now();
  const startsAt = (date: string, t: string) => new Date(`${date}T${t}:00-03:00`).getTime();
  const taken = new Map<string, number>(); // "slot|fecha" -> ocupación
  const occ = (slotId: string, date: string) => taken.get(`${slotId}|${date}`) ?? enrolledIn.get(slotId)!;
  const bump = (slotId: string, date: string, d: number) => taken.set(`${slotId}|${date}`, occ(slotId, date) + d);

  // Cierre de todo un día, la semana que viene
  const closureDate = addDays(addDays(today, 1 - isoWeekday(today)), 9); // miércoles de la semana próxima
  const closureId = uid();
  await sql`insert into closures (id, date, slot_id, reason, gives_credit)
            values (${closureId}, ${closureDate}, null, 'Mantenimiento del horno', true)`;
  const absences: Record<string, unknown>[] = [];
  const makeups: Record<string, unknown>[] = [];
  for (const e of enrollments) {
    const sl = slotById.get(e.slot_id)!;
    if (sl.weekday === isoWeekday(closureDate))
      absences.push({
        id: uid(), student_id: e.student_id, slot_id: e.slot_id, date: closureDate, source: "cierre",
        earns_credit: true, closure_id: closureId,
      });
  }

  // Faltas avisadas: unas ya pasadas (la semana anterior) y otras de los próximos días
  const regulars = students.filter((s) => s.id !== ana && !kids.includes(s.id));
  const credits: { absenceId: string; studentId: string; category: string; date: string }[] = [];
  for (const st of shuffled(regulars).slice(0, 34)) {
    const slotId = studentSlots.get(st.id)![0];
    const sl = slotById.get(slotId)!;
    const past = rand() < 0.35;
    let date = nextDate(sl.weekday, past ? addDays(today, -7) : today);
    if (!past && startsAt(date, sl.start_time) < now + 3 * 3600_000) date = addDays(date, 7);
    if (rand() < 0.3 && !past) date = addDays(date, 7);
    if (date === closureDate || date < st.joined_on) continue;
    const id = uid();
    const credit = rand() < 0.88;
    absences.push({ id, student_id: st.id, slot_id: slotId, date, source: rand() < 0.8 ? "aviso" : "taller", earns_credit: credit, closure_id: null });
    if (date >= today) bump(slotId, date, -1);
    if (credit) credits.push({ absenceId: id, studentId: st.id, category: st.category, date });
  }
  // Ana tiene una clase para recuperar (faltó la semana pasada)
  {
    const slotId = studentSlots.get(ana)![0];
    const date = nextDate(slotById.get(slotId)!.weekday, addDays(today, -7));
    absences.push({ id: uid(), student_id: ana, slot_id: slotId, date, source: "aviso", earns_credit: true, closure_id: null });
  }
  await sql`insert into absences ${sql(absences)}`;

  // Casi dos tercios de los créditos ya se usaron para recuperar en otro turno con lugar
  for (const c of credits) {
    if (rand() < 0.38) continue;
    const own = studentSlots.get(c.studentId)!;
    const options: { slotId: string; date: string }[] = [];
    for (const sl of slots) {
      if (sl.category !== c.category || own.includes(sl.id)) continue;
      for (const wk of [0, 7]) {
        const date = addDays(nextDate(sl.weekday, today), wk);
        if (date === closureDate || startsAt(date, sl.start_time) < now + 3 * 3600_000) continue;
        if (occ(sl.id, date) < sl.capacity) options.push({ slotId: sl.id, date });
      }
    }
    if (!options.length) continue;
    const o = pick(options);
    if (makeups.some((m) => m.student_id === c.studentId && m.date === o.date)) continue;
    makeups.push({ id: uid(), student_id: c.studentId, slot_id: o.slotId, date: o.date, absence_id: c.absenceId });
    bump(o.slotId, o.date, 1);
  }
  if (makeups.length) await sql`insert into makeups ${sql(makeups)}`;

  // Datos de transferencia de ejemplo, solo si todavía no se cargaron los reales
  const setIfEmpty = (key: string, value: string) =>
    sql`insert into settings (key, value) values (${key}, ${value})
        on conflict (key) do update set value = excluded.value where settings.value = ''`;
  for (const [key, value] of Object.entries(DEMO_SETTINGS)) await setIfEmpty(key, value);

  return { students: students.length, slots: slots.length, payments: payments.length };
}
