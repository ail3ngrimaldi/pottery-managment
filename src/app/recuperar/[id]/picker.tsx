"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Modal } from "@/components/client";
import { AVAIL_BOX, AVAIL_TEXT, AvailLegend, Notice, availability, buttonClass, cx, freeLabel } from "@/components/ui";
import { MONTHS, WEEKDAYS_SHORT, addDays, isoWeekday, mondayOf, relativeDay } from "@/lib/dates";
import { bookMakeup } from "@/app/alumna/clases-actions";

type Option = {
  slot_id: string;
  date: string;
  start: string;
  end: string;
  free: number;
  mine: boolean;
  monthFull: boolean;
};

/** Calendario de turnos con lugar: semanas en filas, días en columnas, cada turno con el color de su disponibilidad. */
export function Picker({
  studentId,
  options,
  closedDays,
  today,
  until,
  canBook,
  max,
  moveFrom,
}: {
  studentId: string;
  options: Option[];
  /** días con el taller cerrado: fecha -> motivo */
  closedDays: Record<string, string>;
  today: string;
  /** último día que se puede elegir */
  until: string;
  canBook: boolean;
  max: number;
  moveFrom: { slotId: string; date: string } | null;
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState<Option | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Columnas: solo los días de la semana en que hay turnos del grupo
  const weekdays = [...new Set(options.map((o) => isoWeekday(o.date)))].sort((a, b) => a - b);
  const weeks: string[] = [];
  for (let m = mondayOf(today); m <= until; m = addDays(m, 7)) weeks.push(m);

  const tap = (o: Option) => {
    setError(null);
    setChosen(o);
  };

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-line bg-paper">
        <div className="grid border-b border-line bg-paper-2/60" style={{ gridTemplateColumns: `repeat(${weekdays.length}, minmax(0,1fr))` }}>
          {weekdays.map((w) => (
            <div key={w} className="py-2 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-ink-2">
              {WEEKDAYS_SHORT[w]}
            </div>
          ))}
        </div>
        {weeks.map((monday) => (
          <div
            key={monday}
            className="grid border-b border-line last:border-b-0"
            style={{ gridTemplateColumns: `repeat(${weekdays.length}, minmax(0,1fr))` }}
          >
            {weekdays.map((w) => {
              const date = addDays(monday, w - 1);
              const out = date < today || date > until;
              const dayOpts = out ? [] : options.filter((o) => o.date === date);
              const [, m, d] = date.split("-").map(Number);
              const showMonth = d === 1 || (monday === weeks[0] && w === weekdays[0]);
              return (
                <div key={date} className={cx("min-h-[78px] border-r border-line p-1 last:border-r-0", out && "bg-paper-2/40")}>
                  <div className={cx("mb-1 px-0.5 text-[12px]", date === today ? "font-semibold text-ink" : out ? "text-ink-3/60" : "text-ink-2")}>
                    {d}
                    {showMonth && <span className="ml-0.5 text-[10px] text-ink-3">{MONTHS[m - 1].slice(0, 3)}</span>}
                  </div>
                  {!out && closedDays[date] && !dayOpts.length && (
                    <div className="rounded-lg border border-dashed border-line-2 px-1 py-1 text-center text-[10px] leading-tight text-ink-3">
                      Cerrado
                    </div>
                  )}
                  <div className="space-y-1">
                    {dayOpts.map((o) => {
                      const a = availability(o.free);
                      const clickable = canBook && !o.mine && o.free > 0 && !o.monthFull;
                      return (
                        <button
                          key={o.slot_id}
                          type="button"
                          disabled={!clickable}
                          onClick={() => tap(o)}
                          aria-label={`${relativeDay(o.date, today)} ${o.start}: ${freeLabel(o.free)}`}
                          className={cx(
                            "block w-full rounded-lg border px-1 py-1 text-center leading-tight transition-transform",
                            AVAIL_BOX[a],
                            o.mine && "ring-2 ring-ink",
                            clickable ? "active:scale-95" : "cursor-default",
                            !clickable && !o.mine && o.free > 0 && "opacity-70",
                          )}
                        >
                          <span className="block text-[12px] font-medium tabular-nums text-ink">{o.start}</span>
                          <span className={cx("block text-[10.5px] font-medium", AVAIL_TEXT[a])}>
                            {o.mine ? "Anotada" : freeLabel(o.free, true)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <AvailLegend />
      <p className="text-[13px] text-ink-3">
        {canBook
          ? `Tocá un turno para anotarte. Máximo ${max} recuperaciones por mes.`
          : "Cuando tengas una clase para recuperar, vas a poder tocar un turno para anotarte."}
      </p>

      <Modal open={!!chosen} onClose={() => setChosen(null)} title={moveFrom ? "¿Cambiar a este día?" : "¿Te anotamos?"}>
        {chosen && (
          <div className="space-y-4 text-sm">
            <p className="text-ink-2">
              Venís el <strong className="text-ink">{relativeDay(chosen.date, today)}</strong> de {chosen.start} a {chosen.end}
              {moveFrom ? <> en lugar de tu clase del {relativeDay(moveFrom.date, today)}.</> : "."}
            </p>
            <div className={cx("rounded-xl border px-4 py-3 font-medium", AVAIL_BOX[availability(chosen.free)], AVAIL_TEXT[availability(chosen.free)])}>
              {freeLabel(chosen.free)}
            </div>
            {error && <Notice tone="bad">{error}</Notice>}
            <button
              disabled={pending}
              className={buttonClass("primary", "md", "w-full")}
              onClick={() =>
                start(async () => {
                  const r = await bookMakeup(studentId, chosen.slot_id, chosen.date, moveFrom ?? undefined);
                  if (r.ok) router.push(moveFrom ? "/?listo=cambio" : "/?listo=recuperacion");
                  else setError(r.error ?? "No se pudo.");
                })
              }
            >
              {pending ? "Anotando…" : "Confirmar"}
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}
