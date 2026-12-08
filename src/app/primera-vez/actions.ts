"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { normalizePhone } from "@/lib/phone";
import { getSettings } from "@/lib/settings";

export type FirstTimeState = { error?: string; ident?: string; alreadyActive?: boolean };

const WRONG_CODE = "primera:codigo-equivocado";

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "");

function sameCode(a: string, b: string) {
  const x = Buffer.from(norm(a));
  const y = Buffer.from(norm(b));
  return y.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Primera vez: la alumna crea su contraseña sola con su teléfono (o email) y el código del taller.
 * Solo sirve para cuentas cargadas por el taller que todavía no tienen contraseña.
 */
export async function firstTime(_p: FirstTimeState, form: FormData): Promise<FirstTimeState> {
  const raw = String(form.get("ident") ?? "").trim();
  const code = String(form.get("code") ?? "");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (!raw) return { error: "Escribí tu teléfono o email.", ident: raw };
  const isEmail = raw.includes("@");
  const ident = isEmail ? raw.toLowerCase() : normalizePhone(raw);
  if (!ident) return { error: "Revisá el teléfono: escribilo con la característica, ej. 11 2345 6789.", ident: raw };

  const key = "primera:" + ident;
  const [{ n }] = await sql<{ n: number }[]>`
    select count(*)::int as n from login_attempts where identifier = ${key} and created_at > now() - interval '15 minutes'`;
  if (n >= 6) return { error: "Demasiados intentos. Esperá unos minutos y probá de nuevo.", ident: raw };

  // Límite general de códigos equivocados (todas las alumnas juntas): frena a quien prueba
  // códigos al azar repartiendo los intentos entre muchos teléfonos o direcciones.
  const [{ hora, dia }] = await sql<{ hora: number; dia: number }[]>`
    select count(*) filter (where created_at > now() - interval '1 hour')::int as hora, count(*)::int as dia
    from login_attempts where identifier = ${WRONG_CODE} and created_at > now() - interval '1 day'`;
  if (hora >= 20 || dia >= 60)
    return { error: "Hubo demasiados intentos con códigos equivocados. Probá más tarde o pedile al taller tu link de acceso.", ident: raw };

  const s = await getSettings();
  if (!s.codigoTaller) return { error: "Por ahora el taller te tiene que mandar tu link de acceso.", ident: raw };
  if (!sameCode(code, s.codigoTaller)) {
    await sql`insert into login_attempts (identifier) values (${key}), (${WRONG_CODE})`;
    return { error: "El código del taller no es correcto. Lo encontrás en el mensaje del taller.", ident: raw };
  }
  if (password.length < 6) return { error: "La contraseña tiene que tener al menos 6 caracteres.", ident: raw };
  if (password !== confirm) return { error: "Las contraseñas no coinciden.", ident: raw };

  const rows = isEmail
    ? await sql<{ id: string; role: string; active: boolean }[]>`select id, role, (password_hash is not null) as active from accounts where email = ${ident}`
    : await sql<{ id: string; role: string; active: boolean }[]>`select id, role, (password_hash is not null) as active from accounts where phone = ${ident}`;
  const acc = rows[0];
  if (!acc || acc.role !== "alumna") {
    await sql`insert into login_attempts (identifier) values (${key})`;
    return {
      error: `No encontramos ${isEmail ? "ese email" : "ese teléfono"} entre las alumnas. Fijate si es el que le diste al taller, o escribiles para que te agreguen.`,
      ident: raw,
    };
  }
  if (acc.active) return { alreadyActive: true, ident: raw };

  // Solo la primera vez: si en el medio otra persona la activó, no se pisa
  const updated = await sql`
    update accounts set password_hash = ${await hashPassword(password)} where id = ${acc.id} and password_hash is null returning id`;
  if (!updated.length) return { alreadyActive: true, ident: raw };
  await sql`delete from access_links where account_id = ${acc.id}`;
  await sql`delete from login_attempts where identifier = ${key}`;
  await createSession(acc.id);
  redirect("/");
}
