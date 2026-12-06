"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { DEMO_BLOCKED, isPublicDemo } from "@/lib/demo-mode";
import { requireAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isLate } from "@/lib/fees";
import { currentMonthKey, monthKeyToPeriod, shiftMonth, todayAR } from "@/lib/dates";

export type InformState = { ok?: boolean; error?: string };

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];

/** La alumna informa una transferencia subiendo el comprobante. */
export async function informTransfer(_p: InformState, form: FormData): Promise<InformState> {
  const acc = await requireAccount();
  if (isPublicDemo()) return { error: DEMO_BLOCKED };
  const studentId = String(form.get("studentId") ?? "");
  const monthKey = String(form.get("month") ?? "");
  const amount = Math.round(Number(String(form.get("amount") ?? "").replace(/[.\s$]/g, "")));
  const note = String(form.get("note") ?? "").trim().slice(0, 300) || null;
  const file = form.get("receipt");

  const period = monthKeyToPeriod(monthKey);
  const cur = currentMonthKey();
  if (!period || (monthKey !== cur && monthKey !== shiftMonth(cur, 1) && monthKey !== shiftMonth(cur, -1)))
    return { error: "Mes inválido." };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Escribí el monto que transferiste." };
  if (!(file instanceof File) || file.size === 0) return { error: "Adjuntá la captura o el PDF del comprobante." };
  if (file.size > MAX_BYTES) return { error: "El archivo es muy pesado (máximo 3 MB). Probá con una captura de pantalla." };
  if (!ALLOWED.includes(file.type)) return { error: "Formato no admitido. Subí una imagen (JPG/PNG) o un PDF." };

  const own = await sql`select 1 from students where id = ${studentId} and account_id = ${acc.id}`;
  if (!own.length) return { error: "No encontramos a esa alumna en tu cuenta." };

  const s = await getSettings();
  const paidOn = todayAR();
  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    await sql`insert into payments (student_id, kind, period, amount, method, status, paid_on, late_fee, receipt, receipt_mime, note, created_by)
              values (${studentId}, 'cuota', ${period}, ${amount}, 'transferencia', 'informado', ${paidOn},
                      ${isLate(monthKey, s.vencimientoDia, paidOn)}, ${bytes}, ${file.type}, ${note}, ${acc.id})`;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { error: "Ya hay un pago cargado para ese mes." };
    throw e;
  }
  revalidatePath("/");
  revalidatePath("/admin", "layout");
  return { ok: true };
}
