"use server";

import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { normalizePhone } from "@/lib/phone";

export type SetupState = { error?: string };

function sameCode(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Crea la primera cuenta de dueña. Solo funciona mientras no exista ninguna. */
export async function setupFirstAdmin(_p: SetupState, form: FormData): Promise<SetupState> {
  const expected = process.env.SETUP_CODE ?? "";
  if (expected.length < 8) return { error: "Falta configurar SETUP_CODE (mínimo 8 caracteres) en Vercel." };
  if (!sameCode(String(form.get("code") ?? ""), expected)) return { error: "El código de configuración no es correcto." };

  const taller = String(form.get("taller") ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40);
  const name = String(form.get("name") ?? "").trim();
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const email = String(form.get("email") ?? "").trim().toLowerCase() || null;
  const password = String(form.get("password") ?? "");
  if (!taller) return { error: "Falta el nombre del taller." };
  if (!name) return { error: "Falta tu nombre." };
  if (!phone) return { error: "Revisá el teléfono (con característica, ej. 11 2345 6789)." };
  if (password.length < 8) return { error: "La contraseña tiene que tener al menos 8 caracteres." };

  const hash = await hashPassword(password);
  const id = await sql.begin(async (tx) => {
    await tx`lock table accounts in exclusive mode`;
    const [{ n }] = await tx<{ n: number }[]>`select count(*)::int as n from accounts where role = 'admin'`;
    if (n > 0) return null;
    const [row] = await tx<{ id: string }[]>`
      insert into accounts (role, name, phone, email, password_hash) values ('admin', ${name}, ${phone}, ${email}, ${hash})
      returning id`;
    await tx`
      insert into settings (key, value) values ('taller_nombre', ${taller})
      on conflict (key) do update set value = excluded.value`;
    return row.id;
  });
  if (!id) redirect("/ingresar");
  await createSession(id);
  redirect("/admin/ajustes#marca");
}
