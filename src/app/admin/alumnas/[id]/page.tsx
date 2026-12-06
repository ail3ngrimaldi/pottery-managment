import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { getPlans, getSlots } from "@/lib/data";
import { formatPhone } from "@/lib/phone";
import { dayLabel, monthLabel, shortDate } from "@/lib/dates";
import { getSettings } from "@/lib/settings";
import { getCredits } from "@/lib/classes";
import { METHOD_LABEL, money, type Category } from "@/lib/format";
import { Card, Notice, PageTitle, StatusChip } from "@/components/ui";
import { StudentForm } from "../student-form";
import { AccessLink } from "../access-link";

export const metadata: Metadata = { title: "Alumna" };

export default async function EditAlumna({ params, searchParams }: PageProps<"/admin/alumnas/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [rows, plans, slots] = await Promise.all([
    sql<{
      id: string; name: string; category: Category; plan_id: string | null; notes: string | null; joined_on: string;
      active: boolean; account_id: string | null; acc_name: string | null; phone: string | null; email: string | null;
      activated: boolean | null; slot_ids: string[]; siblings: string[];
    }[]>`
      select s.id, s.name, s.category, s.plan_id, s.notes, s.joined_on, s.active, s.account_id,
             a.name as acc_name, a.phone, a.email, (a.password_hash is not null) as activated,
             coalesce((select array_agg(slot_id::text) from enrollments where student_id = s.id), '{}') as slot_ids,
             coalesce((select array_agg(o.name) from students o where o.account_id = s.account_id and o.id <> s.id), '{}') as siblings
      from students s left join accounts a on a.id = s.account_id
      where s.id = ${id}`,
    getPlans(),
    getSlots(),
  ]);
  const st = rows[0];
  if (!st) notFound();

  const payments = await sql<{
    id: string; kind: string; period: string | null; amount: number; method: string; status: string; paid_on: string;
  }[]>`
    select id, kind, to_char(period, 'YYYY-MM') as period, amount, method, status, paid_on
    from payments where student_id = ${id} and status <> 'rechazado'
    order by coalesce(period, paid_on) desc limit 12`;

  const s = await getSettings();
  const [credits, recent] = await Promise.all([
    getCredits([id], s),
    sql<{ kind: string; date: string; start_time: string; detail: string }[]>`
      select 'falta' as kind, to_char(a.date, 'YYYY-MM-DD') as date, sl.start_time,
             case when a.source = 'cierre' then 'cierre del taller' when a.earns_credit then 'con crédito' else 'sin crédito' end as detail
      from absences a join slots sl on sl.id = a.slot_id where a.student_id = ${id}
      union all
      select 'recupera', to_char(m.date, 'YYYY-MM-DD'), sl.start_time,
             case when m.absence_id is null then 'clase extra' else 'usó un crédito' end
      from makeups m join slots sl on sl.id = m.slot_id where m.student_id = ${id}
      order by date desc limit 8`,
  ]);

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin/alumnas" className="text-sm text-ink-3 hover:text-ink">
        ← Alumnas
      </Link>
      <PageTitle title={st.name} />
      {sp.guardado && (
        <div className="mb-5">
          <Notice tone="ok">Cambios guardados ✓</Notice>
        </div>
      )}

      {st.account_id && (
        <Card className="mb-5 p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg">Acceso a la app</h2>
              <p className="text-[13px] text-ink-3">
                {st.activated ? "Ya creó su contraseña." : "Todavía no activó su cuenta."} Entra con{" "}
                {[st.phone && formatPhone(st.phone), st.email].filter(Boolean).join(" o ")}.
                {st.siblings.length > 0 && ` Cuenta compartida con ${st.siblings.join(", ")}.`}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-paper-2 px-2.5 py-1 text-[12px] text-ink-2">
              {st.activated ? "Activa" : "Sin activar"}
            </span>
          </div>
          <AccessLink
            accountId={st.account_id}
            phone={st.phone}
            firstName={(st.acc_name ?? st.name).split(" ")[0]}
            activated={!!st.activated}
          />
        </Card>
      )}

      <StudentForm
        plans={plans}
        slots={slots}
        initial={{
          id: st.id,
          name: st.name,
          category: st.category,
          planId: st.plan_id,
          contactName: st.acc_name && st.acc_name !== st.name ? st.acc_name : "",
          phone: st.phone ? formatPhone(st.phone) : "",
          email: st.email ?? "",
          notes: st.notes ?? "",
          joinedOn: st.joined_on,
          active: st.active,
          slotIds: st.slot_ids,
        }}
      />

      <Card className="mt-8 p-5">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-xl">Faltas y recuperaciones</h2>
          <span className="text-sm text-ink-2">
            {credits.length === 0 ? "Sin créditos" : `${credits.length} para recuperar · vence ${shortDate(credits[0].expires)}`}
          </span>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-ink-3">Todavía no avisó faltas ni recuperó clases.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {recent.map((r, i) => (
              <li key={i} className="flex justify-between gap-3 py-2">
                <span className="first-letter:uppercase">
                  {dayLabel(r.date)} · {r.start_time.slice(0, 5)}
                </span>
                <span className={r.kind === "recupera" ? "text-ok" : "text-ink-3"}>
                  {r.kind === "recupera" ? "Recupera" : "Falta"} · {r.detail}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <section className="mt-10">
        <h2 className="mb-3 font-display text-xl">Últimos pagos</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-ink-3">Sin pagos registrados.</p>
        ) : (
          <Card className="divide-y divide-line">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <div className="capitalize">{p.period ? monthLabel(p.period) : "Clase suelta"}</div>
                  <div className="text-[13px] text-ink-3">
                    {money(p.amount)} · {METHOD_LABEL[p.method]} · {shortDate(p.paid_on)}
                  </div>
                </div>
                <StatusChip state={p.status === "confirmado" ? "pagado" : "verificar"} />
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
