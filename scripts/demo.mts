// Carga datos ficticios para probar la app. ¡No usar en producción! Uso: npm run db:demo
import postgres from "postgres";
import { hashPassword } from "../src/lib/password.ts";
import { todayAR, shiftMonth } from "../src/lib/dates.ts";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, onnotice: () => {} });

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];

const nombres = ["Sofía", "Valentina", "Martina", "Lucía", "Camila", "Julieta", "Florencia", "Agustina", "Carolina", "Paula", "Victoria", "Micaela", "Rocío", "Belén", "Natalia", "Mariana", "Laura", "Gabriela", "Sol", "Milagros", "Romina", "Carla", "Daniela", "Andrea", "Silvia", "Graciela", "Inés", "Clara", "Delfina", "Josefina", "Lola", "Emma", "Mía", "Catalina", "Olivia", "Juana", "Pilar", "Bruno", "Tomás", "Mateo", "Joaquín", "Facundo", "Martín", "Lautaro", "Benjamín", "Santiago"];
const apellidos = ["García", "Fernández", "González", "Rodríguez", "López", "Martínez", "Pérez", "Romero", "Sosa", "Álvarez", "Torres", "Ruiz", "Ramírez", "Flores", "Acosta", "Benítez", "Medina", "Herrera", "Suárez", "Aguirre", "Giménez", "Gutiérrez", "Pereyra", "Molina", "Castro", "Ortiz", "Silva", "Núñez", "Luna", "Ríos"];

await sql`truncate accounts, plans, students, slots, enrollments, payments, sessions, access_links, login_attempts cascade`;

const pass = await hashPassword("kirkira123");
await sql`insert into accounts (role, name, phone, email, password_hash)
          values ('admin', 'Dueña Demo', '5491111111111', 'admin@demo.com', ${pass})`;

const [pAd] = await sql`insert into plans (name, category, classes_per_week, price) values ('Adultos · 1 vez por semana', 'adultos', 1, 96000) returning id`;
const [pAd2] = await sql`insert into plans (name, category, classes_per_week, price) values ('Adultos · 2 veces por semana', 'adultos', 2, 180000) returning id`;
const [pTe] = await sql`insert into plans (name, category, classes_per_week, price) values ('Adolescentes · 1 vez por semana', 'adolescentes', 1, 96000) returning id`;
const [pNi] = await sql`insert into plans (name, category, classes_per_week, price) values ('Niños · 1 vez por semana', 'ninos', 1, 84000) returning id`;

const slotDefs: [string, number, string, string, number][] = [
  ["adultos", 1, "18:00", "20:00", 10], ["adultos", 2, "10:00", "12:00", 10], ["adultos", 2, "18:30", "20:30", 10],
  ["adultos", 3, "18:00", "20:00", 10], ["adultos", 4, "10:00", "12:00", 10], ["adultos", 4, "18:30", "20:30", 10],
  ["adultos", 5, "18:00", "20:00", 10], ["adultos", 6, "10:30", "12:30", 10],
  ["ninos", 1, "17:00", "18:15", 8], ["ninos", 2, "17:00", "18:15", 8], ["ninos", 3, "17:00", "18:15", 8],
  ["ninos", 4, "17:00", "18:15", 8], ["ninos", 5, "17:00", "18:15", 8], ["ninos", 6, "09:30", "10:45", 8],
  ["ninos", 6, "14:00", "15:15", 8], ["ninos", 3, "15:30", "16:45", 8],
  ["adolescentes", 5, "16:00", "18:00", 10],
];
const slots: { id: string; category: string; capacity: number; n: number }[] = [];
for (const [category, weekday, s, e, capacity] of slotDefs) {
  const [row] = await sql`insert into slots (category, weekday, start_time, end_time, capacity)
                          values (${category}, ${weekday}, ${s}, ${e}, ${capacity}) returning id`;
  slots.push({ id: row.id, category, capacity, n: 0 });
}

const today = todayAR();
const thisMonth = today.slice(0, 7);
const usedPhones = new Set<string>();
function phone() {
  let p: string;
  do p = "54911" + String(Math.floor(30000000 + rand() * 69999999));
  while (usedPhones.has(p));
  usedPhones.add(p);
  return p;
}

async function addStudent(category: string, opts: { accountId?: string; name?: string; twice?: boolean } = {}) {
  const name = opts.name ?? `${pick(nombres)} ${pick(apellidos)}`;
  let accountId = opts.accountId;
  if (!accountId) {
    const activated = rand() < 0.7;
    const [acc] = await sql`insert into accounts (role, name, phone, password_hash)
      values ('alumna', ${category === "ninos" ? `Familia ${name.split(" ")[1]}` : name}, ${phone()}, ${activated ? pass : null}) returning id`;
    accountId = acc.id;
  }
  const plan = category === "adultos" ? (opts.twice ? pAd2 : pAd) : category === "ninos" ? pNi : pTe;
  const joined = rand() < 0.1 ? `${thisMonth}-02` : "2026-03-01";
  const [st] = await sql`insert into students (account_id, name, category, plan_id, joined_on)
                         values (${accountId!}, ${name}, ${category}, ${plan.id}, ${joined}) returning id`;
  const options = slots.filter((s) => s.category === category && s.n < s.capacity);
  const chosen = [pick(options)];
  if (opts.twice) {
    const other = options.filter((o) => o !== chosen[0]);
    if (other.length) chosen.push(pick(other));
  }
  for (const sl of chosen) {
    sl.n++;
    await sql`insert into enrollments (student_id, slot_id) values (${st.id}, ${sl.id})`;
  }
  return st.id as string;
}

// Cuentas fijas para probar el portal de alumnas
const [demoAcc] = await sql`insert into accounts (role, name, phone, email, password_hash)
  values ('alumna', 'Ana Demo', '5491122222222', 'ana@demo.com', ${pass}) returning id`;
const ana = await addStudent("adultos", { accountId: demoAcc.id, name: "Ana Demo" });
const [famAcc] = await sql`insert into accounts (role, name, phone, password_hash)
  values ('alumna', 'Familia Demo', '5491133333333', ${pass}) returning id`;
const kids = [
  await addStudent("ninos", { accountId: famAcc.id, name: "Lola Demo" }),
  await addStudent("ninos", { accountId: famAcc.id, name: "Bruno Demo" }),
];

const ids: { id: string; price: number }[] = [];
for (let i = 0; i < 71; i++) await addStudent("adultos", { twice: rand() < 0.08 });
for (let i = 0; i < 50; i++) await addStudent("ninos");
for (let i = 0; i < 6; i++) await addStudent("adolescentes");
for (const r of await sql`select s.id, p.price from students s join plans p on p.id = s.plan_id`)
  ids.push({ id: r.id, price: r.price });

// Pagos: últimos 6 meses casi todos pagos; el mes actual, a medio cobrar.
for (let back = 6; back >= 0; back--) {
  const month = shiftMonth(thisMonth, -back);
  for (const { id, price } of ids) {
    const isCurrent = back === 0;
    if (id === ana && isCurrent) continue; // Ana todavía no pagó este mes
    if (kids.includes(id) && isCurrent) continue;
    const r = rand();
    if (isCurrent ? r < 0.42 : r < 0.03) continue; // no pagó
    const method = rand() < (0.55 + (6 - back) * 0.03) ? "transferencia" : "efectivo";
    const late = !isCurrent && rand() < 0.12;
    const day = late ? 11 + Math.floor(rand() * 10) : 1 + Math.floor(rand() * 9);
    const paidOn = isCurrent ? `${month}-0${1 + Math.floor(rand() * Math.min(9, Number(today.slice(8)) ))}` : `${month}-${String(day).padStart(2, "0")}`;
    const status = isCurrent && method === "transferencia" && rand() < 0.3 ? "informado" : "confirmado";
    const amount = late ? Math.round(price * 1.1) : price;
    await sql`insert into payments (student_id, kind, period, amount, method, status, paid_on, late_fee, receipt, receipt_mime)
      values (${id}, 'cuota', ${month + "-01"}, ${amount}, ${method}, ${status}, ${paidOn}, ${late},
              ${method === "transferencia" ? Buffer.from(DEMO_RECEIPT_SVG(amount)) : null},
              ${method === "transferencia" ? "image/svg+xml" : null})`;
  }
  // clases sueltas
  for (let k = 0; k < 3 + Math.floor(rand() * 4); k++) {
    const d = 1 + Math.floor(rand() * (back === 0 ? Math.max(1, Number(today.slice(8)) - 1) : 27));
    await sql`insert into payments (payer_name, kind, amount, method, status, paid_on)
      values (${`${pick(nombres)} ${pick(apellidos)}`}, 'clase_suelta', 30000, ${rand() < 0.5 ? "efectivo" : "transferencia"}, 'confirmado', ${`${month}-${String(d).padStart(2, "0")}`})`;
  }
}

await sql`update settings set value = 'kirkira.ceramica' where key = 'transferencia_alias'`;
await sql`update settings set value = '0000003100012345678901' where key = 'transferencia_cbu'`;
await sql`update settings set value = 'Kirkira Cerámica' where key = 'transferencia_titular'`;
await sql`update settings set value = '30000' where key = 'precio_clase_suelta_adultos'`;
await sql`update settings set value = '5491144444444' where key = 'whatsapp_taller'`;

console.log(`Demo cargada: ${ids.length} alumnas, ${slots.length} turnos.`);
console.log("Dueña:  tel 11 1111 1111  ·  contraseña kirkira123");
console.log("Alumna: tel 11 2222 2222  ·  contraseña kirkira123");
console.log("Familia (2 niños): tel 11 3333 3333  ·  contraseña kirkira123");
await sql.end();

function DEMO_RECEIPT_SVG(amount: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480"><rect width="100%" height="100%" fill="#fff"/><text x="30" y="60" font-family="sans-serif" font-size="20">Comprobante de transferencia</text><text x="30" y="120" font-family="sans-serif" font-size="36">$ ${amount.toLocaleString("es-AR")}</text><text x="30" y="170" font-family="sans-serif" font-size="14" fill="#666">Destino: kirkira.ceramica</text><text x="30" y="200" font-family="sans-serif" font-size="14" fill="#666">(comprobante de demo)</text></svg>`;
}
