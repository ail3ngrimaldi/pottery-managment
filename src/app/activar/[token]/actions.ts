"use server";

import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { createSession, hashToken } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

export type ActivateState = { error?: string };

export async function activate(_prev: ActivateState, form: FormData): Promise<ActivateState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 6) return { error: "La contraseña tiene que tener al menos 6 caracteres." };
  if (password !== confirm) return { error: "Las contraseñas no coinciden." };

  const hash = await hashPassword(password);
  const rows = await sql<{ account_id: string }[]>`
    update access_links set used_at = now()
    where token_hash = ${hashToken(token)} and used_at is null and expires_at > now()
    returning account_id`;
  if (!rows.length) return { error: "El link venció o ya se usó. Pedile uno nuevo al taller." };

  const accountId = rows[0].account_id;
  await sql`update accounts set password_hash = ${hash} where id = ${accountId}`;
  await sql`delete from sessions where account_id = ${accountId}`;
  await createSession(accountId);
  redirect("/");
}
