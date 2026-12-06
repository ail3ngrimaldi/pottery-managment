"use server";

import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { clearData, loadDemo } from "@/lib/demo";

export type DemoState = { ok?: boolean; error?: string; message?: string; at?: number };

function codeMatches(given: string): boolean {
  const expected = process.env.SETUP_CODE ?? "";
  const x = Buffer.from(given);
  const y = Buffer.from(expected);
  return expected.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

export async function demoAction(_p: DemoState, form: FormData): Promise<DemoState> {
  const me = await requireAdmin();
  if (process.env.DISABLE_DEMO === "1") return { error: "Los datos de demostración están desactivados." };
  if (!codeMatches(String(form.get("code") ?? ""))) return { error: "El código no es correcto (es el SETUP_CODE de Vercel)." };
  const mode = form.get("mode");
  try {
    if (mode === "cargar") {
      const r = await sql.begin((tx) => loadDemo(tx as never, { keepAccountId: me.id }));
      revalidatePath("/", "layout");
      return { ok: true, message: `Listo: ${r.students} alumnas, ${r.slots} turnos y ${r.payments} pagos de prueba.`, at: Date.now() };
    }
    if (mode === "vaciar") {
      await sql.begin((tx) => clearData(tx as never, { keepAccountId: me.id }));
      revalidatePath("/", "layout");
      return { ok: true, message: "Listo: se borraron alumnas, turnos, pagos, clases y los datos de prueba. Las administradoras siguen.", at: Date.now() };
    }
    return { error: "Acción inválida." };
  } catch (e) {
    console.error(e);
    return { error: "No se pudo completar. Probá de nuevo." };
  }
}
