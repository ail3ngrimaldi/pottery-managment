"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { CATEGORIES } from "@/lib/format";

export type SlotFormState = { error?: string };

export async function saveSlot(_p: SlotFormState, form: FormData): Promise<SlotFormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "") || null;
  const category = String(form.get("category") ?? "");
  const weekday = Number(form.get("weekday"));
  const start = String(form.get("start") ?? "");
  const end = String(form.get("end") ?? "");
  const capacity = Number(form.get("capacity"));
  const active = form.get("active") === null ? true : form.get("active") === "on";

  if (!CATEGORIES.includes(category as never)) return { error: "Elegí el grupo." };
  if (!(weekday >= 1 && weekday <= 7)) return { error: "Elegí el día." };
  if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end) || end <= start)
    return { error: "Revisá el horario (la hora de fin tiene que ser posterior al inicio)." };
  if (!(capacity >= 1 && capacity <= 50)) return { error: "El cupo tiene que ser entre 1 y 50." };

  if (id) {
    const [{ n }] = await sql<{ n: number }[]>`
      select count(*)::int as n from enrollments e join students s on s.id = e.student_id
      where e.slot_id = ${id} and s.active`;
    if (capacity < n) return { error: `Hay ${n} alumnas en este turno: el cupo no puede ser menor.` };
    const [cur] = await sql`select category from slots where id = ${id}`;
    if (cur && cur.category !== category && n > 0)
      return { error: "No se puede cambiar el grupo de un turno con alumnas anotadas." };
    await sql`update slots set category = ${category}, weekday = ${weekday}, start_time = ${start}, end_time = ${end},
                capacity = ${capacity}, active = ${active} where id = ${id}`;
  } else {
    await sql`insert into slots (category, weekday, start_time, end_time, capacity)
              values (${category}, ${weekday}, ${start}, ${end}, ${capacity})`;
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/turnos/horarios");
}
