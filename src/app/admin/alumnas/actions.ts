"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { appUrl, createAccessLink, requireAdmin } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { CATEGORIES, type Category } from "@/lib/format";

export type StudentFormState = { error?: string };

export async function saveStudent(_p: StudentFormState, form: FormData): Promise<StudentFormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "") || null;
  const name = String(form.get("name") ?? "").trim();
  const category = String(form.get("category") ?? "") as Category;
  const planId = String(form.get("planId") ?? "") || null;
  const contactName = String(form.get("contactName") ?? "").trim();
  const phoneRaw = String(form.get("phone") ?? "").trim();
  const emailRaw = String(form.get("email") ?? "").trim().toLowerCase();
  const notes = String(form.get("notes") ?? "").trim() || null;
  const joinedOn = String(form.get("joinedOn") ?? "");
  const active = form.get("active") === null ? true : form.get("active") === "on";
  const slotIds = form.getAll("slots").map(String).filter(Boolean);

  if (!name) return { error: "Falta el nombre." };
  if (!CATEGORIES.includes(category)) return { error: "Elegí el grupo." };
  const phone = phoneRaw ? normalizePhone(phoneRaw) : null;
  if (phoneRaw && !phone) return { error: "El teléfono no parece válido. Escribilo con característica, ej. 11 2345 6789." };
  const email = emailRaw || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "El email no parece válido." };
  if (!phone && !email) return { error: "Poné al menos un teléfono o un email para que pueda entrar a la app." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(joinedOn)) return { error: "Revisá la fecha de alta." };

  // Validar cupos de los turnos elegidos
  if (slotIds.length) {
    const full = await sql<{ label: string }[]>`
      select sl.weekday || ' ' || to_char(sl.start_time, 'HH24:MI') as label
      from slots sl
      where sl.id in ${sql(slotIds)}
        and sl.capacity <= (select count(*) from enrollments e join students s on s.id = e.student_id
                            where e.slot_id = sl.id and s.active and s.id is distinct from ${id})`;
    if (full.length) return { error: "Uno de los turnos elegidos ya está completo." };
    const wrong = await sql`select 1 from slots where id in ${sql(slotIds)} and category <> ${category}`;
    if (wrong.length) return { error: "Los turnos tienen que ser del mismo grupo que la alumna." };
  }

  let studentId = id;
  try {
    studentId = await sql.begin(async (tx) => {
      // Cuenta de acceso: se reutiliza si el teléfono o el email ya existen (ej. hermanos)
      const matches = await tx<{ id: string; role: string; phone: string | null; email: string | null }[]>`
        select id, role, phone, email from accounts
        where (${phone}::text is not null and phone = ${phone}) or (${email}::text is not null and email = ${email})`;
      if (matches.length > 1) throw new UserError("El teléfono y el email pertenecen a cuentas distintas.");
      if (matches[0]?.role === "admin") throw new UserError("Ese teléfono/email es de una cuenta de dueña.");

      let current: { account_id: string | null } | undefined;
      if (id) [current] = await tx<{ account_id: string | null }[]>`select account_id from students where id = ${id}`;

      let accountId: string;
      const displayName = contactName || name;
      if (matches[0]) {
        accountId = matches[0].id;
        await tx`update accounts set
                   phone = coalesce(${phone}, phone), email = coalesce(${email}, email),
                   name = case when ${contactName} <> '' then ${contactName} else name end
                 where id = ${accountId}`;
      } else if (current?.account_id) {
        // Cambió el contacto: si la cuenta es solo de esta alumna se actualiza; si es compartida, se crea una nueva
        const [{ n }] = await tx<{ n: number }[]>`select count(*)::int as n from students where account_id = ${current.account_id}`;
        if (n <= 1) {
          accountId = current.account_id;
          await tx`update accounts set phone = ${phone}, email = ${email}, name = ${displayName} where id = ${accountId}`;
        } else {
          [{ id: accountId }] = await tx<{ id: string }[]>`
            insert into accounts (role, name, phone, email) values ('alumna', ${displayName}, ${phone}, ${email}) returning id`;
        }
      } else {
        [{ id: accountId }] = await tx<{ id: string }[]>`
          insert into accounts (role, name, phone, email) values ('alumna', ${displayName}, ${phone}, ${email}) returning id`;
      }

      let sid: string;
      if (id) {
        await tx`update students set name = ${name}, category = ${category}, plan_id = ${planId}, notes = ${notes},
                   joined_on = ${joinedOn}, active = ${active}, account_id = ${accountId}
                 where id = ${id}`;
        sid = id;
      } else {
        [{ id: sid }] = await tx<{ id: string }[]>`
          insert into students (account_id, name, category, plan_id, notes, joined_on)
          values (${accountId}, ${name}, ${category}, ${planId}, ${notes}, ${joinedOn}) returning id`;
      }
      await tx`delete from enrollments where student_id = ${sid}`;
      for (const slotId of slotIds) await tx`insert into enrollments (student_id, slot_id) values (${sid}, ${slotId})`;
      return sid;
    });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }

  revalidatePath("/admin", "layout");
  redirect(`/admin/alumnas/${studentId}?guardado=1`);
}

class UserError extends Error {}

export type LinkState = { url?: string; error?: string };

export async function generateLink(_p: LinkState, form: FormData): Promise<LinkState> {
  await requireAdmin();
  const accountId = String(form.get("accountId") ?? "");
  const rows = await sql`select role from accounts where id = ${accountId}`;
  if (!rows.length || rows[0].role === "admin") return { error: "Cuenta inválida." };
  const token = await createAccessLink(accountId);
  return { url: `${await appUrl()}/activar/${token}` };
}
