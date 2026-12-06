import type { Metadata } from "next";
import Link from "next/link";
import { getClasses, getClosures, type ClassOcc } from "@/lib/classes";
import { getSlots } from "@/lib/data";
import { WEEKDAYS, addDays, isIsoDate, isoWeekday, mondayOf, shortDate, todayAR } from "@/lib/dates";
import { CATEGORY_LABEL } from "@/lib/format";
import { Card, PageTitle, buttonClass, cx } from "@/components/ui";
import { ClosureForm, ClosureList } from "./closures";

export const metadata: Metadata = { title: "Clases" };

function Occ({ c }: { c: ClassOcc }) {
  const over = c.taken > c.capacity;
  return (
    <div>
      <div className="flex gap-[2px]" aria-hidden>
        {Array.from({ length: Math.max(c.capacity, c.taken) }, (_, i) => (
          <span
            key={i}
            className={cx(
              "h-2 flex-1 rounded-[2px]",
              i >= c.capacity ? "bg-bad" : i < c.fixed - c.absent ? "bg-ink" : i < c.taken ? "bg-ok" : "bg-line",
            )}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between gap-2 text-[12px]">
        <span className="text-ink-2">
          {c.taken}/{c.capacity}
        </span>
        <span className={cx(c.free <= 0 ? "font-medium text-ink" : "text-ink-3", over && "text-bad")}>
          {over ? "Sobrecupo" : c.free <= 0 ? "Completo" : `${c.free} libre${c.free === 1 ? "" : "s"}`}
        </span>
      </div>
      {(c.absent > 0 || c.makeups > 0) && (
        <div className="mt-1 text-[11.5px] text-ink-3">
          {[c.absent && `${c.absent} falta${c.absent === 1 ? "" : "n"}`, c.makeups && `${c.makeups} recupera${c.makeups === 1 ? "" : "n"}`]
            .filter(Boolean)
            .join(" · ")}
        </div>
      )}
    </div>
  );
}

export default async function ClasesPage({ searchParams }: PageProps<"/admin/clases">) {
  const { semana } = await searchParams;
  const today = todayAR();
  // El domingo ya interesa la semana que empieza
  const defaultWeek = isoWeekday(today) === 7 ? addDays(today, 1) : today;
  const monday = mondayOf(isIsoDate(semana) ? semana : defaultWeek);
  const sunday = addDays(monday, 6);
  const [classes, closures, slots] = await Promise.all([getClasses(monday, sunday), getClosures(today), getSlots()]);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter((d) => classes.some((c) => c.date === d));
  const isThisWeek = monday === mondayOf(defaultWeek);

  const open = classes.filter((c) => !c.closed);
  const totalFree = open.reduce((a, c) => a + Math.max(0, c.free), 0);
  const totalAbsent = open.reduce((a, c) => a + c.absent, 0);
  const totalMakeups = open.reduce((a, c) => a + c.makeups, 0);

  return (
    <>
      <PageTitle title="Clases">
        <Link href={`/admin/clases?semana=${addDays(monday, -7)}`} className={buttonClass("secondary", "sm")} aria-label="Semana anterior">
          ←
        </Link>
        <span className="min-w-[132px] text-center text-sm">
          {shortDate(monday)} al {shortDate(sunday)}
        </span>
        <Link href={`/admin/clases?semana=${addDays(monday, 7)}`} className={buttonClass("secondary", "sm")} aria-label="Semana siguiente">
          →
        </Link>
        {!isThisWeek && (
          <Link href="/admin/clases" className={buttonClass("ghost", "sm")}>
            Hoy
          </Link>
        )}
      </PageTitle>

      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          { label: "Libres", value: totalFree },
          { label: "Faltas", value: totalAbsent },
          { label: "Recuperan", value: totalMakeups },
        ].map((x) => (
          <Card key={x.label} className="p-4">
            <div className="eyebrow">{x.label}</div>
            <div className="mt-2 font-display text-[26px] font-light leading-none">{x.value}</div>
          </Card>
        ))}
      </div>

      {days.length === 0 ? (
        <Card className="p-10 text-center text-sm text-ink-3">
          No hay turnos cargados. <Link className="underline" href="/admin/turnos">Crealos en Turnos</Link>.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
          {days.map((d) => (
            <div key={d}>
              <h2 className={cx("eyebrow mb-2", d === today && "text-ink")}>
                {WEEKDAYS[classes.find((c) => c.date === d)!.weekday]} {shortDate(d)}
                {d === today && " · hoy"}
              </h2>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
                {classes
                  .filter((c) => c.date === d)
                  .map((c) => (
                    <Link
                      key={c.slot_id}
                      href={`/admin/clases/${c.slot_id}/${c.date}`}
                      className={cx(
                        "block rounded-2xl border p-3 transition-colors hover:border-ink-3",
                        c.closed ? "border-dashed border-line-2 bg-transparent" : "border-line bg-paper",
                        d < today && "opacity-60",
                      )}
                    >
                      <div className="font-medium">
                        {c.start_time.slice(0, 5)} a {c.end_time.slice(0, 5)}
                      </div>
                      <div className="mb-2.5 text-[12px] text-ink-3">{CATEGORY_LABEL[c.category]}</div>
                      {c.closed ? <div className="text-[12px] text-ink-2">Cerrado · {c.closed}</div> : <Occ c={c} />}
                    </Link>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-3">
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-[2px] bg-ink" /> turno fijo</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-[2px] bg-ok" /> recupera</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-[2px] bg-line" /> libre</span>
      </div>

      <section className="mt-10 grid gap-5 md:grid-cols-[1fr_360px]">
        <Card className="p-5">
          <h2 className="font-display text-xl">Feriados y cierres</h2>
          <p className="mb-4 mt-0.5 text-[13px] text-ink-3">
            Los días cerrados no aparecen para recuperar. Si elegís que se pueda recuperar, cada alumna afectada recibe un crédito.
          </p>
          <ClosureList closures={closures} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-display text-xl">Agregar cierre</h2>
          <ClosureForm slots={slots.filter((s) => s.active)} today={today} />
        </Card>
      </section>
    </>
  );
}
