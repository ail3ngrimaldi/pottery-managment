import type { Metadata } from "next";
import Link from "next/link";
import { getSlots, type SlotWithCount } from "@/lib/data";
import { WEEKDAYS, slotRange } from "@/lib/dates";
import { CATEGORY_LABEL } from "@/lib/format";
import { AVAIL_BOX, AVAIL_TEXT, AvailLegend, Card, PageTitle, availability, cx, freeLabel } from "@/components/ui";
import { NewSlotButton } from "../new-slot";

export const metadata: Metadata = { title: "Configurar horarios" };

function Occupancy({ s }: { s: SlotWithCount }) {
  const free = s.capacity - s.enrolled;
  return (
    <div>
      <div className="flex gap-[2px]" aria-hidden>
        {Array.from({ length: s.capacity }, (_, i) => (
          <span key={i} className={cx("h-2 flex-1 rounded-[2px]", i < s.enrolled ? "bg-ink/80" : "bg-white/80")} />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[12px]">
        <span className="text-ink-2">
          {s.enrolled}/{s.capacity}
        </span>
        <span className={cx("font-medium", AVAIL_TEXT[availability(free)])}>{freeLabel(free, true)}</span>
      </div>
    </div>
  );
}

export default async function HorariosPage() {
  const slots = await getSlots();
  const active = slots.filter((s) => s.active);
  const inactive = slots.filter((s) => !s.active);
  const days = [1, 2, 3, 4, 5, 6, 7].filter((d) => active.some((s) => s.weekday === d));

  const totals = (["adultos", "adolescentes", "ninos"] as const).map((c) => {
    const xs = active.filter((s) => s.category === c);
    return { c, n: xs.length, enrolled: xs.reduce((a, s) => a + s.enrolled, 0), cap: xs.reduce((a, s) => a + s.capacity, 0) };
  });

  return (
    <>
      <Link href="/admin/turnos" className="text-sm text-ink-3 hover:text-ink">
        ← Turnos
      </Link>
      <PageTitle title="Configurar horarios">
        <NewSlotButton />
      </PageTitle>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {totals.map((t) => (
          <Card key={t.c} className="p-4">
            <div className="eyebrow">
              {CATEGORY_LABEL[t.c]} · {t.n} turno{t.n === 1 ? "" : "s"}
            </div>
            <div className="mt-2 font-display text-[26px] font-light leading-none">
              {t.cap - t.enrolled}{" "}
              <span className="text-base text-ink-3">
                {t.cap - t.enrolled === 1 ? "lugar libre" : "lugares libres"} de {t.cap}
              </span>
            </div>
          </Card>
        ))}
      </div>

      {slots.length === 0 ? (
        <Card className="p-10 text-center text-sm text-ink-3">Todavía no hay turnos. Creá el primero.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
          {days.map((d) => (
            <div key={d}>
              <h2 className="eyebrow mb-2">{WEEKDAYS[d]}</h2>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
                {active
                  .filter((s) => s.weekday === d)
                  .map((s) => (
                    <Link
                      key={s.id}
                      href={`/admin/turnos/${s.id}`}
                      className={cx("block rounded-2xl border p-3 transition-shadow hover:shadow-md", AVAIL_BOX[availability(s.capacity - s.enrolled)])}
                    >
                      <div className="font-medium">{slotRange(s)}</div>
                      <div className="mb-2.5 text-[12px] text-ink-3">{CATEGORY_LABEL[s.category]}</div>
                      <Occupancy s={s} />
                    </Link>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {slots.length > 0 && <AvailLegend className="mt-3" />}

      {inactive.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-2 text-sm text-ink-3">Turnos desactivados</h2>
          <div className="flex flex-wrap gap-2">
            {inactive.map((s) => (
              <Link key={s.id} href={`/admin/turnos/${s.id}`} className="rounded-full border border-dashed border-line-2 px-3 py-1 text-sm text-ink-3">
                {WEEKDAYS[s.weekday]} {slotRange(s)} · {CATEGORY_LABEL[s.category]}
              </Link>
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-[13px] text-ink-3">
        Esta es la semana tipo: los horarios fijos, su cupo y las alumnas que van siempre. Para ver quién viene cada día
        (con faltas y recuperaciones), volvé a <Link href="/admin/turnos" className="underline underline-offset-2">Turnos</Link>.
      </p>
    </>
  );
}
