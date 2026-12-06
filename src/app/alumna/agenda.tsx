"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { Modal } from "@/components/client";
import { Notice, buttonClass, cx } from "@/components/ui";
import { WEEKDAYS_SHORT, addDays, isoWeekday, relativeDay, shortDate } from "@/lib/dates";
import type { AgendaItem } from "@/lib/classes";
import { cancelAbsence, cancelBooking, notifyAbsence, type ClassResult } from "./clases-actions";

const hhmm = (t: string) => t.slice(0, 5);

function startsIn(item: { date: string; start_time: string }, now: number) {
  return (new Date(`${item.date}T${hhmm(item.start_time)}:00-03:00`).getTime() - now) / 3_600_000;
}

type Dialog =
  | { type: "falta"; item: AgendaItem }
  | { type: "cancelar"; item: AgendaItem }
  | { type: "voy"; item: AgendaItem }
  | null;

export function Agenda({
  studentId,
  items,
  now,
  today,
  avisoHoras,
  creditoDias,
  canMove,
}: {
  studentId: string;
  items: AgendaItem[];
  now: number;
  today: string;
  avisoHoras: number;
  creditoDias: number;
  /** todavía le quedan recuperaciones este mes */
  canMove: boolean;
}) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [result, setResult] = useState<ClassResult | null>(null);
  const [pending, start] = useTransition();

  const act = (fn: () => Promise<ClassResult>) =>
    start(async () => {
      const r = await fn();
      setResult(r);
      if (r.ok) setDialog(null);
    });

  const upcoming = items.filter((i) => startsIn(i, now) > -2.5);

  return (
    <div>
      {result && !dialog && (
        <div className="mb-3">
          <Notice tone={result.ok ? "ok" : "bad"}>{result.ok ? result.message : result.error}</Notice>
        </div>
      )}

      {upcoming.length === 0 ? (
        <p className="text-sm text-ink-3">No tenés clases en los próximos días.</p>
      ) : (
        <ul className="-mx-1 divide-y divide-line">
          {upcoming.map((it) => {
            const h = startsIn(it, now);
            const started = h <= 0;
            const absent = !!it.absence_id;
            const w = isoWeekday(it.date);
            let status: ReactNode;
            let action: ReactNode = null;

            if (it.closed) {
              status = <span className="text-ink-3">Sin clase · {it.closed}</span>;
            } else if (it.kind === "recupera") {
              status = <span className="font-medium text-ok">Venís a recuperar</span>;
              if (!started)
                action = (
                  <button className={buttonClass("ghost", "sm")} onClick={() => { setResult(null); setDialog({ type: "cancelar", item: it }); }}>
                    Cancelar
                  </button>
                );
            } else if (absent) {
              status = (
                <span className="text-ink-3">
                  {it.absence_source === "aviso" ? "Avisaste que no venís" : "Falta cargada por el taller"}
                  {it.absence_credit ? (it.absence_used ? " · ya la recuperaste" : " · tenés crédito") : " · sin crédito"}
                </span>
              );
              if (!started && it.absence_source === "aviso" && !it.absence_used)
                action = (
                  <button className={buttonClass("ghost", "sm")} onClick={() => { setResult(null); setDialog({ type: "voy", item: it }); }}>
                    Al final voy
                  </button>
                );
            } else {
              status = <span className="text-ink-2">{started ? "En curso" : "Tu clase"}</span>;
              if (!started)
                action = (
                  <button className={buttonClass("secondary", "sm")} onClick={() => { setResult(null); setDialog({ type: "falta", item: it }); }}>
                    No puedo ir
                  </button>
                );
            }

            return (
              <li key={it.key} className={cx("flex items-center gap-3 px-1 py-3", (it.closed || absent) && "opacity-75")}>
                <div className={cx("w-12 shrink-0 rounded-xl py-1.5 text-center leading-tight", it.date === today ? "bg-ink text-paper" : "bg-paper-2")}>
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em]">{WEEKDAYS_SHORT[w]}</div>
                  <div className="text-[15px] font-medium">{shortDate(it.date)}</div>
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <div className={cx("font-medium", (it.closed || absent) && "line-through decoration-ink-3")}>
                    {hhmm(it.start_time)} a {hhmm(it.end_time)}
                  </div>
                  <div className="text-[13px]">{status}</div>
                </div>
                {action}
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={dialog?.type === "falta"} onClose={() => setDialog(null)} title="¿No podés venir?">
        {dialog?.type === "falta" && (() => {
          const it = dialog.item;
          const h = startsIn(it, now);
          const credit = h >= avisoHoras;
          const moveHref = `/recuperar/${studentId}?desde=${it.slot_id}_${it.date}`;
          return (
            <div className="space-y-4 text-sm">
              <p className="text-ink-2">
                Clase del <strong className="text-ink">{relativeDay(it.date, today)}</strong> de {hhmm(it.start_time)} a{" "}
                {hhmm(it.end_time)}. Al avisar, tu lugar queda libre para otra persona.
              </p>
              {credit ? (
                <Notice tone="ok">
                  Avisás a tiempo: vas a poder recuperarla en otro turno con lugar hasta el{" "}
                  {shortDate(addDays(it.date, creditoDias))}.
                </Notice>
              ) : (
                <Notice tone="bad">
                  Faltan menos de {avisoHoras} h para la clase: tu lugar se libera, pero esta vez no vas a poder recuperarla.
                </Notice>
              )}
              {result?.error && <Notice tone="bad">{result.error}</Notice>}
              <div className="grid gap-2">
                {credit && canMove && (
                  <Link href={moveHref} className={buttonClass("primary")}>
                    Cambiarla a otro día
                  </Link>
                )}
                <button
                  disabled={pending}
                  className={buttonClass(credit && canMove ? "secondary" : "primary")}
                  onClick={() => act(() => notifyAbsence(studentId, it.slot_id, it.date))}
                >
                  {pending ? "Avisando…" : credit && canMove ? "Solo avisar · recupero más adelante" : "Avisar que no voy"}
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      <Modal open={dialog?.type === "cancelar"} onClose={() => setDialog(null)} title="¿Cancelar la recuperación?">
        {dialog?.type === "cancelar" && (() => {
          const it = dialog.item;
          const inTime = startsIn(it, now) >= avisoHoras;
          return (
            <div className="space-y-4 text-sm">
              <p className="text-ink-2">
                Clase del <strong className="text-ink">{relativeDay(it.date, today)}</strong> de {hhmm(it.start_time)} a{" "}
                {hhmm(it.end_time)}.
              </p>
              <Notice tone={inTime ? "info" : "bad"}>
                {inTime
                  ? "El crédito vuelve a tu cuenta y podés usarlo en otro día."
                  : `Faltan menos de ${avisoHoras} h: el lugar se libera, pero el crédito se pierde.`}
              </Notice>
              {result?.error && <Notice tone="bad">{result.error}</Notice>}
              <button
                disabled={pending}
                className={buttonClass("danger", "md", "w-full")}
                onClick={() => act(() => cancelBooking(it.makeup_id!))}
              >
                {pending ? "Cancelando…" : "Sí, cancelar"}
              </button>
            </div>
          );
        })()}
      </Modal>

      <Modal open={dialog?.type === "voy"} onClose={() => setDialog(null)} title="¿Al final venís?">
        {dialog?.type === "voy" && (
          <div className="space-y-4 text-sm">
            <p className="text-ink-2">
              Recuperás tu lugar del {relativeDay(dialog.item.date, today)}, si nadie lo tomó. El crédito por esa falta se
              descuenta.
            </p>
            {result?.error && <Notice tone="bad">{result.error}</Notice>}
            <button
              disabled={pending}
              className={buttonClass("primary", "md", "w-full")}
              onClick={() => act(() => cancelAbsence(dialog.item.absence_id!))}
            >
              {pending ? "Un momento…" : "Sí, voy a ir"}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
