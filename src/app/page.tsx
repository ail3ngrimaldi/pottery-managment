import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { requireAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { cuotaAmount, isLate } from "@/lib/fees";
import {
  addDays, currentMonthKey, dueDate, monthLabel, shiftMonth, shortDate, slotLabel, slotRange, todayAR,
} from "@/lib/dates";
import { CATEGORY_LABEL, METHOD_LABEL, money } from "@/lib/format";
import { whatsappLink } from "@/lib/phone";
import Link from "next/link";
import { Card, Notice, StatusChip, Wordmark, buttonClass } from "@/components/ui";
import type { AgendaItem, Credit } from "@/lib/classes";
import type { Settings } from "@/lib/settings";
import { CopyButton } from "@/components/client";
import { logout } from "./ingresar/actions";
import { InformForm } from "./alumna/inform-form";
import { Agenda } from "./alumna/agenda";
import { getAgenda, getCredits } from "@/lib/classes";
import type { SlotRef } from "@/lib/data";
import type { Category } from "@/lib/format";

type StudentInfo = {
  id: string;
  name: string;
  category: Category;
  plan_name: string | null;
  price: number | null;
  slots: SlotRef[];
};

type Pay = {
  id: string;
  student_id: string;
  period: string;
  amount: number;
  method: "transferencia" | "efectivo";
  status: "informado" | "confirmado" | "rechazado";
  paid_on: string;
  reject_reason: string | null;
  receipt_mime: string | null;
};

export default async function Home({ searchParams }: PageProps<"/">) {
  const { listo } = await searchParams;
  const acc = await requireAccount();
  if (acc.role === "admin") redirect("/admin/pagos");

  const [students, s] = await Promise.all([
    sql<StudentInfo[]>`
      select st.id, st.name, st.category, p.name as plan_name, p.price,
        coalesce((select json_agg(json_build_object('id', sl.id, 'weekday', sl.weekday, 'start_time', sl.start_time, 'end_time', sl.end_time)
                                  order by sl.weekday, sl.start_time)
                  from enrollments e join slots sl on sl.id = e.slot_id where e.student_id = st.id), '[]'::json) as slots
      from students st left join plans p on p.id = st.plan_id
      where st.account_id = ${acc.id} and st.active
      order by st.name`,
    getSettings(),
  ]);
  const ids = students.map((x) => x.id);
  const pays = ids.length
    ? await sql<Pay[]>`
        select id, student_id, to_char(period, 'YYYY-MM') as period, amount, method, status, paid_on, reject_reason, receipt_mime
        from payments where kind = 'cuota' and student_id in ${sql(ids)}
        order by period desc, created_at desc`
    : [];

  const today = todayAR();
  const cur = currentMonthKey();
  const [agenda, credits, monthMakeups] = await Promise.all([
    getAgenda(ids, today, addDays(today, 13)),
    getCredits(ids, s),
    ids.length
      ? sql<{ student_id: string; n: number }[]>`
          select student_id, count(*)::int as n from makeups
          where student_id in ${sql(ids)} and date_trunc('month', date) = date_trunc('month', ${today}::date)
          group by student_id`
      : [],
  ]);
  const now = new Date().getTime(); // la página es dinámica: se calcula en cada request
  const dayOfMonth = Number(today.slice(8));
  const multi = students.length > 1;

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-charcoal text-[#f3f1ec]">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between px-5">
          <Wordmark size={24} />
          <form action={logout}>
            <button className="text-sm text-white/75 hover:text-white hover:underline">Salir</button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 space-y-6 px-5 py-6">
        <h1 className="font-display text-[28px] font-light leading-tight">
          {/^familia\b/i.test(acc.name) ? "¡Hola!" : `Hola, ${acc.name.split(" ")[0]}`} 👋
        </h1>

        {listo === "recuperacion" && <Notice tone="ok">¡Listo! Te anotaste para recuperar. Te esperamos 🙌</Notice>}
        {listo === "cambio" && <Notice tone="ok">¡Listo! Cambiaste tu clase de día. Te esperamos 🙌</Notice>}

        {students.length === 0 && <Notice>Todavía no tenés alumnas asociadas a tu cuenta. Escribile al taller.</Notice>}

        {students.map((st) => {
          const mine = pays.filter((p) => p.student_id === st.id);
          const valid = (m: string) => mine.find((p) => p.period === m && p.status !== "rechazado");
          const rejected = (m: string) => mine.find((p) => p.period === m && p.status === "rechazado");
          const curPay = valid(cur);
          const prev = shiftMonth(cur, -1);
          const prevOwed = !valid(prev) && mine.some((p) => p.period < prev && p.status === "confirmado") ? prev : null;
          const showNext = !!curPay && dayOfMonth >= 20 && !valid(shiftMonth(cur, 1));
          const history = mine.filter((p) => p.status !== "rechazado").slice(0, 6);

          return (
            <section key={st.id} className="space-y-3">
              {multi && <h2 className="title-wide text-[15px]">{st.name}</h2>}
              <Card className="p-5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <div className="eyebrow mb-1">{multi ? "Turno" : "Tu turno"}</div>
                    {st.slots.length ? (
                      st.slots.map((sl) => (
                        <div key={sl.id} className="font-medium">
                          {slotLabel(sl, true).split(" ")[0]} · {slotRange(sl)}
                        </div>
                      ))
                    ) : (
                      <div className="text-ink-2">Sin turno fijo asignado</div>
                    )}
                  </div>
                  <span className="rounded-full bg-paper-2 px-2.5 py-1 text-[12px] text-ink-2">{CATEGORY_LABEL[st.category]}</span>
                </div>

                <MonthStatus
                  studentId={st.id}
                  monthKey={cur}
                  pay={curPay}
                  rejected={rejected(cur)}
                  price={st.price ?? 0}
                  dueDay={s.vencimientoDia}
                  recargo={s.recargoPorcentaje}
                  today={today}
                />
                {prevOwed && (
                  <div className="mt-5 border-t border-line pt-5">
                    <MonthStatus
                      studentId={st.id}
                      monthKey={prevOwed}
                      pay={undefined}
                      rejected={rejected(prevOwed)}
                      price={st.price ?? 0}
                      dueDay={s.vencimientoDia}
                      recargo={s.recargoPorcentaje}
                      today={today}
                    />
                  </div>
                )}
                {showNext && (
                  <div className="mt-5 border-t border-line pt-5">
                    <p className="mb-3 text-sm text-ink-2">
                      ¿Querés adelantar la cuota de {monthLabel(shiftMonth(cur, 1), false)}?
                    </p>
                    <InformForm
                      studentId={st.id}
                      monthKey={shiftMonth(cur, 1)}
                      amount={st.price ?? 0}
                      cta={`Subir comprobante de ${monthLabel(shiftMonth(cur, 1), false)}`}
                    />
                  </div>
                )}
              </Card>

              <ClassesCard
                studentId={st.id}
                hasSlots={st.slots.length > 0}
                items={agenda.filter((a) => a.student_id === st.id)}
                credits={credits.filter((c) => c.student_id === st.id)}
                used={monthMakeups.find((m) => m.student_id === st.id)?.n ?? 0}
                s={s}
                now={now}
                today={today}
                multi={multi}
              />

              {history.length > 0 && (
                <details className="group rounded-2xl border border-line">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-sm text-ink-2">
                    Mis pagos
                    <span className="transition-transform group-open:rotate-180">⌄</span>
                  </summary>
                  <ul className="divide-y divide-line border-t border-line">
                    {history.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                        <div>
                          <div className="capitalize">{monthLabel(p.period)}</div>
                          <div className="text-[13px] text-ink-3">
                            {money(p.amount)} · {METHOD_LABEL[p.method]} · {shortDate(p.paid_on)}
                          </div>
                        </div>
                        <StatusChip state={p.status === "confirmado" ? "pagado" : "verificar"} />
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>
          );
        })}

        {(s.transferenciaAlias || s.transferenciaCbu) && (
          <Card className="p-5">
            <h2 className="eyebrow mb-4">Datos para transferir</h2>
            <dl className="space-y-3 text-sm">
              {s.transferenciaAlias && (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <dt className="text-[13px] text-ink-3">Alias</dt>
                    <dd className="truncate font-medium">{s.transferenciaAlias}</dd>
                  </div>
                  <CopyButton text={s.transferenciaAlias} />
                </div>
              )}
              {s.transferenciaCbu && (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <dt className="text-[13px] text-ink-3">CBU / CVU</dt>
                    <dd className="truncate font-medium tabular-nums">{s.transferenciaCbu}</dd>
                  </div>
                  <CopyButton text={s.transferenciaCbu} />
                </div>
              )}
              {s.transferenciaTitular && (
                <div>
                  <dt className="text-[13px] text-ink-3">Titular</dt>
                  <dd className="font-medium">{s.transferenciaTitular}</dd>
                </div>
              )}
            </dl>
            <p className="mt-4 text-[13px] text-ink-3">Si preferís pagar en efectivo, abonalo en el taller.</p>
          </Card>
        )}

        {s.whatsappTaller && (
          <p className="pb-4 text-center text-[13px] text-ink-3">
            ¿Dudas?{" "}
            <a className="text-ink underline underline-offset-2" href={whatsappLink(s.whatsappTaller, "Hola! ")}>
              Escribinos por WhatsApp
            </a>
          </p>
        )}
      </main>
    </div>
  );
}

function ClassesCard({
  studentId,
  hasSlots,
  items,
  credits,
  used,
  s,
  now,
  today,
  multi,
}: {
  studentId: string;
  hasSlots: boolean;
  items: AgendaItem[];
  credits: Credit[];
  used: number;
  s: Settings;
  now: number;
  today: string;
  multi: boolean;
}) {
  if (!hasSlots && !items.length && !credits.length) return null;
  const left = Math.max(0, s.maxRecuperacionesMes - used);
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="eyebrow">{multi ? "Próximas clases" : "Tus próximas clases"}</h3>
        <span className="text-[12px] text-ink-3">avisá {s.avisoHoras} h antes</span>
      </div>
      <Agenda
        studentId={studentId}
        items={items}
        now={now}
        today={today}
        avisoHoras={s.avisoHoras}
        creditoDias={s.creditoDias}
        canMove={left > 0}
      />
      <div className="mt-4 rounded-xl bg-paper-2 p-4">
        {credits.length > 0 ? (
          <>
            <div className="font-medium">
              {credits.length === 1 ? "Tenés 1 clase para recuperar" : `Tenés ${credits.length} clases para recuperar`}
            </div>
            <div className="text-[13px] text-ink-2">
              {credits.length === 1 ? "Vence" : "La primera vence"} el {shortDate(credits[0].expires)} · este mes usaste {used} de{" "}
              {s.maxRecuperacionesMes} recuperaciones
            </div>
            <Link href={`/recuperar/${studentId}`} className={buttonClass("primary", "md", "mt-3 w-full")}>
              Elegir día para recuperar
            </Link>
          </>
        ) : (
          <>
            <div className="text-sm text-ink-2">
              Si avisás que faltás con {s.avisoHoras} h de anticipación, podés recuperar en otro turno con lugar (hasta{" "}
              {s.maxRecuperacionesMes} por mes).
            </div>
            <Link href={`/recuperar/${studentId}`} className="mt-2 inline-block text-[13px] text-ink underline underline-offset-2">
              Ver lugares libres
            </Link>
          </>
        )}
      </div>
    </Card>
  );
}

function MonthStatus({
  studentId,
  monthKey,
  pay,
  rejected,
  price,
  dueDay,
  recargo,
  today,
}: {
  studentId: string;
  monthKey: string;
  pay: Pay | undefined;
  rejected: Pay | undefined;
  price: number;
  dueDay: number;
  recargo: number;
  today: string;
}) {
  const label = monthLabel(monthKey, false);
  if (pay?.status === "confirmado")
    return (
      <div className="flex items-center gap-4 rounded-xl bg-ok-bg p-4 text-ok">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ok text-lg text-white">✓</span>
        <div>
          <div className="font-medium">Cuota de {label} pagada</div>
          <div className="text-[13px] opacity-80">
            {money(pay.amount)} · {METHOD_LABEL[pay.method]} · {shortDate(pay.paid_on)}
          </div>
        </div>
      </div>
    );
  if (pay?.status === "informado")
    return (
      <div className="flex items-center gap-4 rounded-xl bg-warn-bg p-4 text-warn">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-warn text-lg text-white">◷</span>
        <div>
          <div className="font-medium">Cuota de {label}: en verificación</div>
          <div className="text-[13px] opacity-80">
            Informaste {money(pay.amount)} el {shortDate(pay.paid_on)}. El taller lo confirma en breve.
          </div>
        </div>
      </div>
    );

  const late = isLate(monthKey, dueDay, today);
  const amount = cuotaAmount(price, late, recargo);
  return (
    <div className="space-y-3">
      <div className={`rounded-xl p-4 ${late ? "bg-bad-bg text-bad" : "bg-paper-2"}`}>
        <div className="flex items-baseline justify-between gap-3">
          <div className="font-medium">Cuota de {label}</div>
          <div className="font-display text-2xl">{money(amount)}</div>
        </div>
        <div className={`text-[13px] ${late ? "" : "text-ink-2"}`}>
          {late
            ? `Venció el ${shortDate(dueDate(monthKey, dueDay))}${recargo > 0 ? ` · incluye ${recargo}% de recargo` : ""}`
            : `Pagá hasta el ${shortDate(dueDate(monthKey, dueDay))} sin recargo${recargo > 0 ? ` (después: ${money(cuotaAmount(price, true, recargo))})` : ""}`}
        </div>
      </div>
      {rejected && (
        <Notice tone="bad">
          El taller no pudo verificar tu comprobante{rejected.reject_reason ? `: “${rejected.reject_reason}”` : "."} Podés subirlo de
          nuevo.
        </Notice>
      )}
      <InformForm studentId={studentId} monthKey={monthKey} amount={amount} />
    </div>
  );
}

export const metadata = { title: { absolute: "kirkira" } };
