"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isIsoDate, todayAR } from "@/lib/dates";
import { UserError, cancelMakeup, createAbsence, createClosure, createMakeup, undoAbsence } from "@/lib/classes";

export type AdminResult = { ok?: boolean; error?: string; message?: string; at?: number };

const UUID = /^[0-9a-f-]{36}$/i;
const uuid = (v: unknown) => {
  const s = String(v ?? "");
  if (!UUID.test(s)) throw new UserError("Dato inválido.");
  return s;
};
const date = (v: unknown) => {
  const s = String(v ?? "");
  if (!isIsoDate(s)) throw new UserError("Fecha inválida.");
  return s;
};

async function run(fn: () => Promise<string | void>): Promise<AdminResult> {
  try {
    const message = (await fn()) ?? undefined;
    revalidatePath("/", "layout");
    return { ok: true, message, at: Date.now() };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message, at: Date.now() };
    console.error(e);
    return { error: "Algo salió mal. Probá de nuevo.", at: Date.now() };
  }
}

/** El taller marca que una alumna no viene (por ej. avisó por WhatsApp). */
export async function adminAbsence(studentId: string, slotId: string, day: string, credit: boolean) {
  const acc = await requireAdmin();
  return run(async () => {
    const s = await getSettings();
    await sql.begin((tx) =>
      createAbsence(tx, { studentId: uuid(studentId), slotId: uuid(slotId), date: date(day), s, by: acc.id, source: "taller", credit }),
    );
  });
}

export async function adminUndoAbsence(absenceId: string) {
  await requireAdmin();
  return run(async () => {
    await sql.begin((tx) => undoAbsence(tx, uuid(absenceId), { asAdmin: true }));
  });
}

export async function adminAddMakeup(_p: AdminResult, form: FormData): Promise<AdminResult> {
  const acc = await requireAdmin();
  return run(async () => {
    const s = await getSettings();
    const studentId = uuid(form.get("student"));
    const r = await sql.begin((tx) =>
      createMakeup(tx, {
        studentId,
        slotId: uuid(form.get("slot")),
        date: date(form.get("date")),
        s,
        by: acc.id,
        asAdmin: true,
        useCredit: form.get("credit") === "on",
        force: form.get("force") === "on",
      }),
    );
    return r.usedCredit ? "Anotada. Usó un crédito." : "Anotada sin usar crédito.";
  });
}

export async function adminCancelMakeup(makeupId: string) {
  await requireAdmin();
  return run(async () => {
    const s = await getSettings();
    const r = await sql.begin((tx) => cancelMakeup(tx, uuid(makeupId), s, { asAdmin: true }));
    return r.creditBack ? "Recuperación cancelada; el crédito volvió." : "Recuperación cancelada.";
  });
}

export async function addClosure(_p: AdminResult, form: FormData): Promise<AdminResult> {
  const acc = await requireAdmin();
  return run(async () => {
    const d = date(form.get("date"));
    if (d < todayAR()) throw new UserError("La fecha ya pasó.");
    const slotRaw = String(form.get("slot") ?? "");
    const slotId = slotRaw ? uuid(slotRaw) : null;
    const reason = String(form.get("reason") ?? "").trim().slice(0, 80);
    if (!reason) throw new UserError("Escribí el motivo (por ejemplo: Feriado).");
    const r = await sql.begin((tx) =>
      createClosure(tx, { date: d, slotId, reason, givesCredit: form.get("credit") === "on", by: acc.id }),
    );
    const parts = [`${r.affected} alumna${r.affected === 1 ? "" : "s"} afectada${r.affected === 1 ? "" : "s"}`];
    if (r.cancelledMakeups) parts.push(`se cancelaron ${r.cancelledMakeups} recuperaciones`);
    return `Cierre cargado: ${parts.join(", ")}.`;
  });
}

export async function deleteClosure(id: string) {
  await requireAdmin();
  return run(async () => {
    await sql`delete from closures where id = ${uuid(id)}`;
    return "Cierre eliminado.";
  });
}
