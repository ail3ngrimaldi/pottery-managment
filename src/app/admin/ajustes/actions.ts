"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { DEMO_BLOCKED, isPublicDemo } from "@/lib/demo-mode";
import { appUrl, createAccessLink, requireAdmin } from "@/lib/auth";
import { saveSetting } from "@/lib/settings";
import { hashPassword, verifyPassword } from "@/lib/password";
import { normalizePhone } from "@/lib/phone";
import { CATEGORIES } from "@/lib/format";

export type FormState = { ok?: boolean; error?: string; url?: string; at?: number };

const done = (): FormState => {
  revalidatePath("/", "layout");
  return { ok: true, at: Date.now() };
};

export async function saveCobro(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const dia = Number(form.get("vencimiento_dia"));
  const recargo = Number(form.get("recargo_porcentaje"));
  const sueltaAd = Number(String(form.get("precio_clase_suelta_adultos") ?? "").replace(/\D/g, "") || 0);
  const sueltaNi = Number(String(form.get("precio_clase_suelta_ninos") ?? "").replace(/\D/g, "") || 0);
  if (!(dia >= 1 && dia <= 28)) return { error: "El día de vencimiento tiene que ser entre 1 y 28." };
  if (!(recargo >= 0 && recargo <= 100)) return { error: "El recargo tiene que ser entre 0 y 100%." };
  await saveSetting("vencimiento_dia", String(dia));
  await saveSetting("recargo_porcentaje", String(recargo));
  await saveSetting("precio_clase_suelta_adultos", String(sueltaAd));
  await saveSetting("precio_clase_suelta_ninos", String(sueltaNi));
  return done();
}

export async function saveReglas(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const aviso = Number(form.get("aviso_horas"));
  const max = Number(form.get("max_recuperaciones_mes"));
  const dias = Number(form.get("credito_dias"));
  const semanas = Number(form.get("semanas_reserva"));
  if (!(Number.isInteger(aviso) && aviso >= 0 && aviso <= 72)) return { error: "Las horas de aviso tienen que ser entre 0 y 72." };
  if (!(Number.isInteger(max) && max >= 0 && max <= 10)) return { error: "El máximo por mes tiene que ser entre 0 y 10." };
  if (!(Number.isInteger(dias) && dias >= 1 && dias <= 120)) return { error: "La validez tiene que ser entre 1 y 120 días." };
  if (!(Number.isInteger(semanas) && semanas >= 1 && semanas <= 8)) return { error: "Las semanas tienen que ser entre 1 y 8." };
  await saveSetting("aviso_horas", String(aviso));
  await saveSetting("max_recuperaciones_mes", String(max));
  await saveSetting("credito_dias", String(dias));
  await saveSetting("semanas_reserva", String(semanas));
  return done();
}

export async function saveCodigo(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (isPublicDemo()) return { error: DEMO_BLOCKED };
  const code = String(form.get("codigo_taller") ?? "").trim().toLowerCase().replace(/\s+/g, "");
  if (code && code.length < 6) return { error: "Usá al menos 6 letras o números (o dejalo vacío para desactivarlo)." };
  await saveSetting("codigo_taller", code);
  return done();
}

export async function saveDatos(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (isPublicDemo()) return { error: DEMO_BLOCKED };
  const wa = String(form.get("whatsapp_taller") ?? "").trim();
  const waNorm = wa ? normalizePhone(wa) : "";
  if (wa && !waNorm) return { error: "El WhatsApp del taller no parece válido." };
  await saveSetting("transferencia_alias", String(form.get("transferencia_alias") ?? "").trim());
  await saveSetting("transferencia_cbu", String(form.get("transferencia_cbu") ?? "").replace(/\s/g, ""));
  await saveSetting("transferencia_titular", String(form.get("transferencia_titular") ?? "").trim());
  await saveSetting("whatsapp_taller", waNorm ?? "");
  return done();
}

export async function savePlan(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "") || null;
  const name = String(form.get("name") ?? "").trim();
  const category = String(form.get("category") ?? "");
  const times = Number(form.get("classes_per_week") ?? 1);
  const price = Number(String(form.get("price") ?? "").replace(/\D/g, ""));
  const active = form.get("active") === null ? true : form.get("active") === "on";
  if (!name) return { error: "Poné un nombre al plan." };
  if (!CATEGORIES.includes(category as never)) return { error: "Elegí el grupo." };
  if (!(times >= 1 && times <= 7)) return { error: "Clases por semana inválidas." };
  if (!(price > 0)) return { error: "Poné el precio." };
  if (id)
    await sql`update plans set name = ${name}, category = ${category}, classes_per_week = ${times}, price = ${price}, active = ${active}
              where id = ${id}`;
  else
    await sql`insert into plans (name, category, classes_per_week, price) values (${name}, ${category}, ${times}, ${price})`;
  return done();
}

export async function changePassword(_p: FormState, form: FormData): Promise<FormState> {
  if (isPublicDemo()) return { error: DEMO_BLOCKED };
  const me = await requireAdmin();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 8) return { error: "La contraseña nueva tiene que tener al menos 8 caracteres." };
  const [row] = await sql`select password_hash from accounts where id = ${me.id}`;
  if (!(await verifyPassword(current, row?.password_hash ?? null))) return { error: "La contraseña actual no es correcta." };
  await sql`update accounts set password_hash = ${await hashPassword(next)} where id = ${me.id}`;
  return { ok: true, at: Date.now() };
}

export async function addAdmin(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (isPublicDemo()) return { error: DEMO_BLOCKED };
  const name = String(form.get("name") ?? "").trim();
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  if (!name || !phone) return { error: "Completá nombre y un teléfono válido." };
  const existing = await sql<{ id: string; role: string }[]>`select id, role from accounts where phone = ${phone}`;
  let id: string;
  if (existing[0]) {
    const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from students where account_id = ${existing[0].id}`;
    if (existing[0].role !== "admin" && n > 0) return { error: "Ese teléfono ya es de una alumna." };
    id = existing[0].id;
    await sql`update accounts set role = 'admin', name = ${name} where id = ${id}`;
  } else {
    [{ id }] = await sql<{ id: string }[]>`insert into accounts (role, name, phone) values ('admin', ${name}, ${phone}) returning id`;
  }
  const token = await createAccessLink(id, 3);
  revalidatePath("/admin/ajustes");
  return { ok: true, url: `${await appUrl()}/activar/${token}`, at: Date.now() };
}
