import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { requireAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getClosures, getCredits, getMakeupOptions, makeupsInMonth } from "@/lib/classes";
import { addDays, hoursUntil, isIsoDate, isoWeekday, relativeDay, shortDate, todayAR } from "@/lib/dates";
import { CATEGORY_LABEL, type Category } from "@/lib/format";
import { Card, Notice } from "@/components/ui";
import { Wordmark } from "@/components/brand";
import { Picker } from "./picker";

export const metadata: Metadata = { title: "Recuperar una clase" };

export default async function RecuperarPage({ params, searchParams }: PageProps<"/recuperar/[id]">) {
  const acc = await requireAccount();
  if (acc.role === "admin") redirect("/admin/turnos");
  const { id } = await params;
  const { desde } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [st] = await sql<{ id: string; name: string; category: Category }[]>`
    select id, name, category from students where id = ${id} and account_id = ${acc.id} and active`;
  if (!st) notFound();

  const s = await getSettings();
  const today = todayAR();

  // "Cambiar a otro día": la clase fija que se deja (todavía sin avisar)
  let moveFrom: { slotId: string; date: string; start: string; end: string } | null = null;
  if (typeof desde === "string") {
    const [slotId, date] = desde.split("_");
    if (/^[0-9a-f-]{36}$/i.test(slotId ?? "") && isIsoDate(date)) {
      const [own] = await sql<{ start_time: string; end_time: string; weekday: number }[]>`
        select sl.start_time, sl.end_time, sl.weekday from enrollments e join slots sl on sl.id = e.slot_id
        where e.student_id = ${id} and e.slot_id = ${slotId}`;
      const [already] = await sql`select 1 from absences where student_id = ${id} and slot_id = ${slotId} and date = ${date}`;
      if (own && !already && own.weekday === isoWeekday(date) && hoursUntil(date, own.start_time) >= s.avisoHoras)
        moveFrom = { slotId, date, start: own.start_time.slice(0, 5), end: own.end_time.slice(0, 5) };
    }
  }

  const [credits, options] = await Promise.all([getCredits([id], s), getMakeupOptions(id, st.category, s)]);
  const lastExpiry = moveFrom ? addDays(moveFrom.date, s.creditoDias) : credits.at(-1)?.expires ?? null;
  const visible = options.filter((o) => !lastExpiry || o.date <= lastExpiry);

  // Límite mensual: se cuenta por el mes de cada clase
  const months = [...new Set(visible.map((o) => o.date.slice(0, 7)))];
  const usedByMonth: Record<string, number> = {};
  for (const m of months) usedByMonth[m] = await makeupsInMonth(id, `${m}-01`);

  const canBook = moveFrom ? true : credits.length > 0;
  const maxDay = addDays(today, s.semanasReserva * 7);
  const until = lastExpiry && lastExpiry < maxDay ? lastExpiry : maxDay;
  const closedDays: Record<string, string> = {};
  for (const c of await getClosures(today)) if (!c.slot_id) closedDays[c.date] = c.reason;

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-charcoal text-on-brand">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between px-5">
          <Link href="/" className="text-sm text-on-brand/75 hover:text-on-brand">
            ← Volver
          </Link>
          <Wordmark size={22} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 space-y-5 px-4 py-6 sm:px-5">
        <div>
          <h1 className="title-wide text-[22px] leading-tight">{moveFrom ? "Cambiar de día" : "Recuperar una clase"}</h1>
          <p className="mt-1 text-sm text-ink-3">
            {st.name} · turnos de {CATEGORY_LABEL[st.category].toLowerCase()}
          </p>
        </div>

        {moveFrom ? (
          <Notice>
            Dejás tu clase del <strong>{relativeDay(moveFrom.date, today)}</strong> ({moveFrom.start} a {moveFrom.end}) y venís
            el día que elijas. Tu lugar queda libre para otra persona.
          </Notice>
        ) : credits.length > 0 ? (
          <Notice tone="ok">
            {credits.length === 1 ? "Tenés 1 clase para recuperar" : `Tenés ${credits.length} clases para recuperar`} · la
            primera vence el {shortDate(credits[0].expires)}.
          </Notice>
        ) : (
          <Notice>
            Ahora no tenés clases para recuperar. Para sumar una, avisá desde el inicio que no vas a tu clase con al menos{" "}
            {s.avisoHoras} h de anticipación. Igual podés ver dónde hay lugar.
          </Notice>
        )}

        {visible.length === 0 ? (
          <Card className="p-8 text-center text-sm text-ink-3">No hay clases con lugar en las próximas semanas.</Card>
        ) : (
          <Picker
            studentId={id}
            options={visible.map((o) => ({
              slot_id: o.slot_id,
              date: o.date,
              start: o.start_time.slice(0, 5),
              end: o.end_time.slice(0, 5),
              free: o.free,
              mine: o.mine,
              monthFull: (usedByMonth[o.date.slice(0, 7)] ?? 0) >= s.maxRecuperacionesMes,
            }))}
            closedDays={closedDays}
            today={today}
            until={until}
            canBook={canBook}
            max={s.maxRecuperacionesMes}
            moveFrom={moveFrom ? { slotId: moveFrom.slotId, date: moveFrom.date } : null}
          />
        )}

        <p className="pb-4 text-center text-[12px] text-ink-3">
          Se puede recuperar en cualquier turno de tu grupo con lugar, hasta {s.maxRecuperacionesMes} veces por mes. Si
          después no podés venir, cancelá con {s.avisoHoras} h de anticipación y el crédito vuelve.
        </p>
      </main>
    </div>
  );
}
