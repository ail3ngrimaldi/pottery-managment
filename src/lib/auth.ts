import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { sql } from "./db";

const COOKIE = "kirkira_sesion";
const SESSION_DAYS = 365;

export type Account = {
  id: string;
  role: "admin" | "alumna";
  name: string;
  phone: string | null;
  email: string | null;
};

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function createSession(accountId: string) {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await sql`insert into sessions (token_hash, account_id, expires_at)
            values (${hashToken(token)}, ${accountId}, ${expires})`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await sql`delete from sessions where token_hash = ${hashToken(token)}`;
  jar.delete(COOKIE);
}

/** Cuenta logueada o null. Se memoiza por request. */
export const getAccount = cache(async (): Promise<Account | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const rows = await sql<Account[]>`
    select a.id, a.role, a.name, a.phone, a.email
    from sessions s join accounts a on a.id = s.account_id
    where s.token_hash = ${hashToken(token)} and s.expires_at > now()`;
  return rows[0] ?? null;
});

export async function requireAccount(): Promise<Account> {
  const acc = await getAccount();
  if (!acc) redirect("/ingresar");
  return acc;
}

export async function requireAdmin(): Promise<Account> {
  const acc = await requireAccount();
  if (acc.role !== "admin") redirect("/");
  return acc;
}

/** Crea un link de un solo uso (activar cuenta / nueva contraseña). Devuelve el token en claro. */
export async function createAccessLink(accountId: string, days = 14): Promise<string> {
  const token = newToken();
  const expires = new Date(Date.now() + days * 86400_000);
  await sql`delete from access_links where account_id = ${accountId} and used_at is null`;
  await sql`insert into access_links (token_hash, account_id, expires_at)
            values (${hashToken(token)}, ${accountId}, ${expires})`;
  return token;
}

export async function appUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const { headers } = await import("next/headers");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
