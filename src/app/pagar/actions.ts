"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { cuotaAmount, isLate } from "@/lib/fees";
import { currentMonthKey, monthKeyToPeriod, shiftMonth, todayAR } from "@/lib/dates";

export type QuickPayResult = { ok?: boolean; error?: string };

/**
 * "Ya pagué" en un toque (desde el sticker NFC o el QR del taller).
 * Queda como pago informado, sin comprobante: la dueña lo confirma cuando ve la plata.
 */
export async function quickPay(
  studentId: string,
  monthKey: string,
  method: "transferencia" | "efectivo",
): Promise<QuickPayResult> {
  const acc = await requireAccount();
  const cur = currentMonthKey();
  const period = monthKeyToPeriod(monthKey);
  if (!period || ![cur, shiftMonth(cur, -1), shiftMonth(cur, 1)].includes(monthKey)) return { error: "Mes inválido." };
  if (method !== "transferencia" && method !== "efectivo") return { error: "Medio de pago inválido." };
  const [st] = await sql<{ price: number | null }[]>`
    select p.price from students s left join plans p on p.id = s.plan_id
    where s.id = ${studentId} and s.account_id = ${acc.id} and s.active`;
  if (!st) return { error: "No encontramos a esa alumna en tu cuenta." };
  const s = await getSettings();
  const today = todayAR();
  const late = isLate(monthKey, s.vencimientoDia, today);
  const amount = cuotaAmount(st.price ?? 0, late, s.recargoPorcentaje);
  try {
    await sql`insert into payments (student_id, kind, period, amount, method, status, paid_on, late_fee, note, created_by)
              values (${studentId}, 'cuota', ${period}, ${amount}, ${method}, 'informado', ${today}, ${late},
                      'Informado con el sticker / QR del taller', ${acc.id})`;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { error: "Ese mes ya tiene un pago cargado." };
    throw e;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
