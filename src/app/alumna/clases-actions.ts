"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isIsoDate, shortDate } from "@/lib/dates";
import { UserError, cancelMakeup, createAbsence, createMakeup, undoAbsence } from "@/lib/classes";

export type ClassResult = { ok?: boolean; error?: string; message?: string };

const UUID = /^[0-9a-f-]{36}$/i;

async function ownStudent(accountId: string, studentId: string) {
  if (!UUID.test(studentId)) throw new UserError("Alumna inválida.");
  const [r] = await sql`select 1 from students where id = ${studentId} and account_id = ${accountId} and active`;
  if (!r) throw new UserError("No encontramos a esa alumna en tu cuenta.");
}

async function run(fn: () => Promise<string>): Promise<ClassResult> {
  try {
    const message = await fn();
    revalidatePath("/", "layout");
    return { ok: true, message };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error(e);
    return { error: "Algo salió mal. Probá de nuevo en un rato." };
  }
}

/** "No puedo ir": avisa la falta de una clase fija. */
export async function notifyAbsence(studentId: string, slotId: string, date: string): Promise<ClassResult> {
  const acc = await requireAccount();
  return run(async () => {
    await ownStudent(acc.id, studentId);
    if (!UUID.test(slotId) || !isIsoDate(date)) throw new UserError("Clase inválida.");
    const s = await getSettings();
    const r = await sql.begin((tx) =>
      createAbsence(tx, { studentId, slotId, date, s, by: acc.id, source: "aviso" }),
    );
    return r.earnsCredit
      ? "Listo, avisaste tu falta. Ya tenés una clase para recuperar."
      : "Listo, avisaste tu falta y tu lugar quedó libre. Como faltaba poco para la clase, esta vez no suma crédito.";
  });
}

/** "Al final voy": deshace el aviso. */
export async function cancelAbsence(absenceId: string): Promise<ClassResult> {
  const acc = await requireAccount();
  return run(async () => {
    if (!UUID.test(absenceId)) throw new UserError("Aviso inválido.");
    const [a] = await sql<{ student_id: string }[]>`select student_id from absences where id = ${absenceId}`;
    if (!a) throw new UserError("No encontramos ese aviso.");
    await ownStudent(acc.id, a.student_id);
    await sql.begin((tx) => undoAbsence(tx, absenceId, { asAdmin: false }));
    return "¡Genial! Te esperamos en tu clase.";
  });
}

/** Se anota para recuperar (o mueve una clase a otro día, si viene `moveFrom`). */
export async function bookMakeup(
  studentId: string,
  slotId: string,
  date: string,
  moveFrom?: { slotId: string; date: string },
): Promise<ClassResult> {
  const acc = await requireAccount();
  return run(async () => {
    await ownStudent(acc.id, studentId);
    if (!UUID.test(slotId) || !isIsoDate(date)) throw new UserError("Clase inválida.");
    if (moveFrom && (!UUID.test(moveFrom.slotId) || !isIsoDate(moveFrom.date))) throw new UserError("Clase inválida.");
    const s = await getSettings();
    await sql.begin((tx) => createMakeup(tx, { studentId, slotId, date, s, by: acc.id, moveFrom }));
    return moveFrom
      ? `Listo: cambiaste tu clase del ${shortDate(moveFrom.date)} al ${shortDate(date)}.`
      : `Listo, te anotaste para el ${shortDate(date)}.`;
  });
}

/** Cancela una recuperación anotada. */
export async function cancelBooking(makeupId: string): Promise<ClassResult> {
  const acc = await requireAccount();
  return run(async () => {
    if (!UUID.test(makeupId)) throw new UserError("Reserva inválida.");
    const [m] = await sql<{ student_id: string }[]>`select student_id from makeups where id = ${makeupId}`;
    if (!m) throw new UserError("No encontramos esa recuperación.");
    await ownStudent(acc.id, m.student_id);
    const s = await getSettings();
    const r = await sql.begin((tx) => cancelMakeup(tx, makeupId, s, { asAdmin: false }));
    return r.creditBack
      ? "Cancelaste la recuperación. El crédito volvió a tu cuenta."
      : "Cancelaste la recuperación y el lugar quedó libre.";
  });
}
