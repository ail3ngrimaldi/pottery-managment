"use client";

import { useActionState, useState, useTransition } from "react";
import { Field, Notice, buttonClass, inputClass } from "@/components/ui";
import { SubmitButton, keepValues } from "@/components/client";
import { WEEKDAYS, dayLabel, isoWeekday } from "@/lib/dates";
import { CATEGORY_LABEL } from "@/lib/format";
import type { Closure } from "@/lib/classes";
import type { SlotWithCount } from "@/lib/data";
import { addClosure, deleteClosure, type AdminResult } from "./clases-actions";

export function ClosureForm({ slots, today }: { slots: SlotWithCount[]; today: string }) {
  const [state, action, pending] = useActionState<AdminResult, FormData>(addClosure, {});
  const [day, setDay] = useState("");
  const daySlots = day ? slots.filter((s) => s.weekday === isoWeekday(day)) : [];
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <Field label="Fecha">
        <input type="date" name="date" min={today} required className={inputClass} value={day} onChange={(e) => setDay(e.target.value)} />
      </Field>
      <Field label="¿Qué se cierra?" hint={day && !daySlots.length ? `No hay turnos los ${WEEKDAYS[isoWeekday(day)].toLowerCase()}.` : undefined}>
        <select name="slot" className={inputClass} defaultValue="">
          <option value="">Todo el día</option>
          {daySlots.map((s) => (
            <option key={s.id} value={s.id}>
              Solo {s.start_time.slice(0, 5)} a {s.end_time.slice(0, 5)} · {CATEGORY_LABEL[s.category]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Motivo">
        <input name="reason" required maxLength={80} placeholder="Feriado, vacaciones, horneada…" className={inputClass} />
      </Field>
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" name="credit" defaultChecked className="mt-0.5 h-4 w-4 accent-[#161616]" />
        <span>
          Las alumnas pueden recuperar esa clase
          <span className="block text-[12px] text-ink-3">Si lo destildás, la clase se pierde (por ejemplo, en feriados).</span>
        </span>
      </label>
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      {state.ok && <Notice tone="ok">{state.message}</Notice>}
      <SubmitButton pending={pending} className="w-full">
        Agregar cierre o feriado
      </SubmitButton>
    </form>
  );
}

export function ClosureList({ closures }: { closures: Closure[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (!closures.length) return <p className="text-sm text-ink-3">No hay cierres ni feriados próximos.</p>;
  return (
    <>
      {error && <Notice tone="bad">{error}</Notice>}
      <ul className="divide-y divide-line rounded-xl border border-line">
        {closures.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <div className="font-medium first-letter:uppercase">
                {dayLabel(c.date)} · {c.reason}
              </div>
              <div className="text-[13px] text-ink-3">
                {c.slot_id
                  ? `Solo ${c.start_time!.slice(0, 5)} a ${c.end_time!.slice(0, 5)} · ${CATEGORY_LABEL[c.category!]}`
                  : "Todo el día"}{" "}
                · {c.gives_credit ? "se puede recuperar" : "no se recupera"}
              </div>
            </div>
            <button
              disabled={pending}
              className={buttonClass("ghost", "sm")}
              onClick={() => {
                if (!confirm("¿Quitar este cierre o feriado? Las clases vuelven a estar abiertas y se quitan los créditos que generó."))
                  return;
                start(async () => {
                  const r = await deleteClosure(c.id);
                  setError(r.error ?? null);
                });
              }}
            >
              Quitar
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
