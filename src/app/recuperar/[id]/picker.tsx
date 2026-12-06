"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Modal } from "@/components/client";
import { Notice, buttonClass, cx } from "@/components/ui";
import { WEEKDAYS, isoWeekday, relativeDay, shortDate } from "@/lib/dates";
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

export function Picker({
  studentId,
  options,
  today,
  canBook,
  max,
  moveFrom,
}: {
  studentId: string;
  options: Option[];
  today: string;
  canBook: boolean;
  max: number;
  moveFrom: { slotId: string; date: string } | null;
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState<Option | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const days = [...new Set(options.map((o) => o.date))];

  return (
    <>
      <div className="space-y-5">
        {days.map((d) => (
          <section key={d}>
            <h2 className="eyebrow mb-2">
              {d === today ? "Hoy" : relativeDay(d, today) === "mañana" ? "Mañana" : WEEKDAYS[isoWeekday(d)]} {shortDate(d)}
            </h2>
            <ul className="space-y-2">
              {options
                .filter((o) => o.date === d)
                .map((o) => {
                  const full = o.free < 1;
                  const disabled = !canBook || full || o.mine || o.monthFull;
                  if (full)
                    return (
                      <li key={o.slot_id} className="flex justify-between px-3.5 py-1 text-[13px] text-ink-3">
                        <span>
                          {o.start} a {o.end}
                        </span>
                        <span>Completo</span>
                      </li>
                    );
                  return (
                    <li
                      key={o.slot_id}
                      className={cx("flex items-center gap-3 rounded-2xl border border-line bg-paper p-3.5", full && "opacity-60")}
                    >
                      <div className="flex-1">
                        <div className="font-medium">
                          {o.start} a {o.end}
                        </div>
                        <div className={cx("text-[13px]", full ? "text-ink-3" : o.free <= 2 ? "text-warn" : "text-ok")}>
                          {o.mine
                            ? "Ya estás anotada"
                            : full
                              ? "Completo"
                              : o.free === 1
                                ? "Queda 1 lugar"
                                : `${o.free} lugares libres`}
                          {o.monthFull && !o.mine && !full && ` · ya usaste las ${max} del mes`}
                        </div>
                      </div>
                      {canBook && !o.mine && !full && (
                        <button
                          disabled={disabled}
                          className={buttonClass("primary", "sm")}
                          onClick={() => {
                            setError(null);
                            setChosen(o);
                          }}
                        >
                          Anotarme
                        </button>
                      )}
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>

      <Modal open={!!chosen} onClose={() => setChosen(null)} title={moveFrom ? "¿Cambiar a este día?" : "¿Te anotamos?"}>
        {chosen && (
          <div className="space-y-4 text-sm">
            <p className="text-ink-2">
              Venís el <strong className="text-ink">{relativeDay(chosen.date, today)}</strong> de {chosen.start} a {chosen.end}
              {moveFrom ? <> en lugar de tu clase del {relativeDay(moveFrom.date, today)}.</> : "."}
            </p>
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
