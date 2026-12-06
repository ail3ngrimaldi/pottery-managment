import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { getClass, getCredits } from "@/lib/classes";
import { getSettings } from "@/lib/settings";
import { WEEKDAYS, isIsoDate, mondayOf, shortDate } from "@/lib/dates";
import { CATEGORY_LABEL } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { Card, Notice, PageTitle } from "@/components/ui";
import { AbsenceButton, AddMakeupForm, CancelMakeupButton, CloseClassButton, UndoAbsenceButton } from "./actions-ui";

export const metadata: Metadata = { title: "Clase" };

type Row = {
  id: string;
  name: string;
  phone: string | null;
  absence_id: string | null;
  absence_source: "aviso" | "taller" | "cierre" | null;
  absence_credit: boolean | null;
  absence_used: boolean | null;
};

export default async function ClassPage({ params }: PageProps<"/admin/turnos/[id]/[date]">) {
  const { id: slot, date } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(slot) || !isIsoDate(date)) notFound();
  const c = await getClass(slot, date);
  if (!c) notFound();
  const s = await getSettings();

  const [fixed, makeups, candidates, closure] = await Promise.all([
    sql<Row[]>`
      select s.id, s.name, a.phone, ab.id as absence_id, ab.source as absence_source, ab.earns_credit as absence_credit,
             (ab.id is not null and exists (select 1 from makeups m where m.absence_id = ab.id)) as absence_used
      from enrollments e join students s on s.id = e.student_id
      left join accounts a on a.id = s.account_id
      left join absences ab on ab.student_id = s.id and ab.slot_id = e.slot_id and ab.date = ${date}
      where e.slot_id = ${slot} and s.active and s.joined_on <= ${date}
      order by (ab.id is not null), s.name`,
    sql<{ id: string; student_id: string; name: string; phone: string | null; with_credit: boolean; by_admin: boolean }[]>`
      select m.id, s.id as student_id, s.name, a.phone, (m.absence_id is not null) as with_credit,
             (m.created_by is not null and m.created_by in (select id from accounts where role = 'admin')) as by_admin
      from makeups m join students s on s.id = m.student_id left join accounts a on a.id = s.account_id
      where m.slot_id = ${slot} and m.date = ${date} and s.active
      order by s.name`,
    sql<{ id: string; name: string }[]>`
      select s.id, s.name from students s
      where s.active and s.category = ${c.category}
        and not exists (select 1 from enrollments e where e.student_id = s.id and e.slot_id = ${slot})
        and not exists (select 1 from makeups m where m.student_id = s.id and m.slot_id = ${slot} and m.date = ${date})
      order by s.name`,
    sql<{ id: string; slot_id: string | null; reason: string }[]>`
      select id, slot_id, reason from closures where date = ${date} and (slot_id is null or slot_id = ${slot})
      order by slot_id nulls first limit 1`,
  ]);
  const credits = await getCredits(candidates.map((x) => x.id), s);
  const creditCount = new Map<string, number>();
  for (const cr of credits) creditCount.set(cr.student_id, (creditCount.get(cr.student_id) ?? 0) + 1);

  const coming = fixed.filter((f) => !f.absence_id);
  const absent = fixed.filter((f) => f.absence_id);
  const cl = closure[0];

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/admin/turnos?semana=${mondayOf(date)}`} className="text-sm text-ink-3 hover:text-ink">
        ← Turnos
      </Link>
      <PageTitle title={`${WEEKDAYS[c.weekday]} ${shortDate(date)}`} />
      <p className="-mt-4 mb-6 text-sm text-ink-2">
        {c.start_time.slice(0, 5)} a {c.end_time.slice(0, 5)} · {CATEGORY_LABEL[c.category]} ·{" "}
        <Link href={`/admin/turnos/${slot}`} className="underline underline-offset-2">
          editar horario
        </Link>
      </p>

      {cl && (
        <div className="mb-5">
          <Notice>
            Taller cerrado: {cl.reason}.{" "}
            {cl.slot_id ? "Podés reabrirla desde “Cierres y feriados” en Turnos." : "Es un cierre de todo el día (se quita desde Turnos)."}
          </Notice>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card>
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="font-medium">Vienen · {cl ? 0 : c.taken}/{c.capacity}</h2>
              <span className="text-sm text-ink-3">
                {cl ? "Cerrado" : c.free > 0 ? `${c.free} libre${c.free === 1 ? "" : "s"}` : c.free < 0 ? "Sobrecupo" : "Completo"}
              </span>
            </div>
            <ul className="divide-y divide-line">
              {coming.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <div>
                    <Link href={`/admin/alumnas/${f.id}`} className="font-medium hover:underline">
                      {f.name}
                    </Link>
                    {f.phone && <div className="text-[12px] text-ink-3">{formatPhone(f.phone)}</div>}
                  </div>
                  {!cl && <AbsenceButton studentId={f.id} slotId={slot} date={date} />}
                </li>
              ))}
              {makeups.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <div>
                    <Link href={`/admin/alumnas/${m.student_id}`} className="font-medium hover:underline">
                      {m.name}
                    </Link>{" "}
                    <span className="ml-1 rounded-full bg-ok-bg px-2 py-0.5 text-[11px] font-medium text-ok">recupera</span>
                    <div className="text-[12px] text-ink-3">
                      {m.with_credit ? "con crédito" : "sin crédito (clase extra)"}
                      {m.by_admin && " · anotada por el taller"}
                    </div>
                  </div>
                  <CancelMakeupButton id={m.id} />
                </li>
              ))}
              {coming.length + makeups.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-3">Nadie todavía.</li>}
            </ul>
          </Card>

          {absent.length > 0 && (
            <Card>
              <h2 className="border-b border-line px-4 py-3 font-medium">No vienen · {absent.length}</h2>
              <ul className="divide-y divide-line">
                {absent.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div>
                      <Link href={`/admin/alumnas/${f.id}`} className="font-medium hover:underline">
                        {f.name}
                      </Link>
                      <div className="text-[12px] text-ink-3">
                        {f.absence_source === "aviso" ? "Avisó por la app" : f.absence_source === "cierre" ? "Por cierre" : "Cargado por el taller"}
                        {" · "}
                        {f.absence_credit ? (f.absence_used ? "ya recuperó" : "con crédito") : "sin crédito"}
                      </div>
                    </div>
                    {f.absence_source !== "cierre" && <UndoAbsenceButton id={f.absence_id!} />}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          {!cl && (
            <Card className="p-4">
              <h2 className="mb-1 font-medium">Anotar a alguien</h2>
              <p className="mb-3 text-[13px] text-ink-3">Para recuperar o como clase extra. Solo alumnas de {CATEGORY_LABEL[c.category].toLowerCase()}.</p>
              <AddMakeupForm
                slotId={slot}
                date={date}
                full={c.free < 1}
                candidates={candidates.map((x) => ({ ...x, credits: creditCount.get(x.id) ?? 0 }))}
              />
            </Card>
          )}
          {!cl && (
            <Card className="p-4">
              <h2 className="mb-1 font-medium">¿No hay clase?</h2>
              <p className="mb-3 text-[13px] text-ink-3">Cerrá solo esta clase. Para cerrar el día entero, usá “Agregar cierre o feriado” en Turnos.</p>
              <CloseClassButton slotId={slot} date={date} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
