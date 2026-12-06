"use server";

import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { normalizePhone } from "@/lib/phone";
import { DEMO_PHONES, isPublicDemo } from "@/lib/demo-mode";

export type LoginState = { error?: string; ident?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const raw = String(form.get("ident") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!raw || !password) return { error: "Completá tu teléfono o email y la contraseña.", ident: raw };

  const isEmail = raw.includes("@");
  const ident = isEmail ? raw.toLowerCase() : normalizePhone(raw);
  if (!ident) return { error: "Revisá el teléfono: escribilo con la característica, ej. 11 2345 6789.", ident: raw };

  const [{ n }] = await sql<{ n: number }[]>`
    select count(*)::int as n from login_attempts
    where identifier = ${ident} and created_at > now() - interval '15 minutes'`;
  if (n >= 8) return { error: "Demasiados intentos. Esperá unos minutos y probá de nuevo.", ident: raw };

  const rows = isEmail
    ? await sql`select id, password_hash from accounts where email = ${ident}`
    : await sql`select id, password_hash from accounts where phone = ${ident}`;
  const acc = rows[0];
  if (acc && !acc.password_hash) {
    return { error: "Tu cuenta todavía no está activada. Pedile al taller el link de activación.", ident: raw };
  }
  if (!acc || !(await verifyPassword(password, acc.password_hash))) {
    await sql`insert into login_attempts (identifier) values (${ident})`;
    return { error: "Los datos no coinciden. Revisá e intentá de nuevo.", ident: raw };
  }
  await sql`delete from login_attempts where identifier = ${ident}`;
  await createSession(acc.id);
  const next = String(form.get("next") ?? "");
  // Solo rutas internas (evita redirigir a otro sitio)
  redirect(/^\/[a-z]/.test(next) ? next : "/");
}

export async function logout() {
  await destroySession();
  redirect("/ingresar");
}

/** Demo pública: entra directo como la dueña o la alumna de prueba. */
export async function demoLogin(form: FormData) {
  if (!isPublicDemo()) redirect("/ingresar");
  const as = form.get("as") === "admin" ? "admin" : "alumna";
  const [acc] = await sql<{ id: string }[]>`select id from accounts where phone = ${DEMO_PHONES[as]}`;
  if (!acc) redirect("/ingresar?demo=vacia");
  await createSession(acc.id);
  redirect(as === "admin" ? "/admin" : "/");
}
