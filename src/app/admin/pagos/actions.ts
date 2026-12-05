"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isLate } from "@/lib/fees";
import { monthKeyToPeriod, todayAR } from "@/lib/dates";

export type ActionResult = { ok?: boolean; error?: string; at?: number };

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/");
}

function parseAmount(v: FormDataEntryValue | null): number | null {
  const n = Number(String(v ?? "").replace(/[.\s$]/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

function parseDate(v: FormDataEntryValue | null): string {
  const s = String(v ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : todayAR();
}

/** La dueña registra una cuota (efectivo o transferencia). Queda confirmada. */
export async function registerCuota(_p: ActionResult, form: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const studentId = String(form.get("studentId") ?? "");
  const monthKey = String(form.get("month") ?? "");
  const period = monthKeyToPeriod(monthKey);
  const method = String(form.get("method") ?? "");
  const amount = parseAmount(form.get("amount"));
  const paidOn = parseDate(form.get("paidOn"));
  const note = String(form.get("note") ?? "").trim() || null;
  if (!period || !studentId) return { error: "Faltan datos." };
  if (method !== "efectivo" && method !== "transferencia") return { error: "Elegí el medio de pago." };
  if (amount === null || amount === 0) return { error: "Revisá el monto." };

  const s = await getSettings();
  const late = isLate(monthKey, s.vencimientoDia, paidOn);
  try {
    await sql`insert into payments (student_id, kind, period, amount, method, status, paid_on, late_fee, note,
                                    created_by, reviewed_by, reviewed_at)
              values (${studentId}, 'cuota', ${period}, ${amount}, ${method}, 'confirmado', ${paidOn}, ${late}, ${note},
                      ${admin.id}, ${admin.id}, now())`;
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      return { error: "Esta alumna ya tiene un pago cargado para ese mes. Recargá la página." };
    throw e;
  }
  refresh();
  return { ok: true, at: Date.now() };
}

export async function confirmPayment(_p: ActionResult, form: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const amount = parseAmount(form.get("amount"));
  if (amount === null) return { error: "Revisá el monto." };
  await sql`update payments set status = 'confirmado', amount = ${amount}, reviewed_by = ${admin.id}, reviewed_at = now()
            where id = ${id} and status = 'informado'`;
  refresh();
  return { ok: true, at: Date.now() };
}

export async function rejectPayment(_p: ActionResult, form: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const reason = String(form.get("reason") ?? "").trim() || null;
  await sql`update payments set status = 'rechazado', reject_reason = ${reason}, reviewed_by = ${admin.id}, reviewed_at = now()
            where id = ${id} and status = 'informado'`;
  refresh();
  return { ok: true, at: Date.now() };
}

/** Anula un pago cargado por error. */
export async function deletePayment(_p: ActionResult, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  await sql`delete from payments where id = ${id}`;
  refresh();
  return { ok: true, at: Date.now() };
}

/** Clase suelta u otro cobro. */
export async function registerOther(_p: ActionResult, form: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const kind = String(form.get("kind") ?? "clase_suelta");
  const payer = String(form.get("payer") ?? "").trim();
  const method = String(form.get("method") ?? "");
  const amount = parseAmount(form.get("amount"));
  const paidOn = parseDate(form.get("paidOn"));
  const group = String(form.get("group") ?? "");
  const rawNote = String(form.get("note") ?? "").trim();
  const groupLabel = kind === "clase_suelta" ? (group === "ninos" ? "Niños" : "Adultos") : "";
  const note = [groupLabel, rawNote].filter(Boolean).join(" · ") || null;
  if (!payer) return { error: "Escribí quién pagó." };
  if (kind !== "clase_suelta" && kind !== "otro") return { error: "Tipo inválido." };
  if (method !== "efectivo" && method !== "transferencia") return { error: "Elegí el medio de pago." };
  if (!amount) return { error: "Revisá el monto." };
  await sql`insert into payments (payer_name, kind, amount, method, status, paid_on, note, created_by, reviewed_by, reviewed_at)
            values (${payer}, ${kind}, ${amount}, ${method}, 'confirmado', ${paidOn}, ${note}, ${admin.id}, ${admin.id}, now())`;
  refresh();
  return { ok: true, at: Date.now() };
}
