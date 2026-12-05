// Crea (o actualiza) una cuenta de dueña.
// Uso: npm run crear-admin -- "Nombre" <telefono-o-email> <contraseña>
import postgres from "postgres";
import { hashPassword } from "../src/lib/password.ts";
import { normalizePhone } from "../src/lib/phone.ts";

const [name, ident, password] = process.argv.slice(2);
if (!name || !ident || !password) {
  console.error('Uso: npm run crear-admin -- "Nombre" <telefono-o-email> <contraseña>');
  process.exit(1);
}
if (password.length < 8) {
  console.error("La contraseña tiene que tener al menos 8 caracteres.");
  process.exit(1);
}
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const isEmail = ident.includes("@");
const phone = isEmail ? null : normalizePhone(ident);
const email = isEmail ? ident.trim().toLowerCase() : null;
if (!isEmail && !phone) {
  console.error("Teléfono inválido. Escribilo con característica, ej: 11 2345 6789");
  process.exit(1);
}
const hash = await hashPassword(password);
const existing = await sql`select id from accounts where phone = ${phone} or email = ${email}`;
if (existing.length) {
  await sql`update accounts set role = 'admin', name = ${name}, password_hash = ${hash} where id = ${existing[0].id}`;
  console.log(`Cuenta actualizada como dueña: ${name}`);
} else {
  await sql`insert into accounts (role, name, phone, email, password_hash)
            values ('admin', ${name}, ${phone}, ${email}, ${hash})`;
  console.log(`Cuenta de dueña creada: ${name}`);
}
await sql.end();
