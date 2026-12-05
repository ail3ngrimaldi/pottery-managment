"use client";

import { useActionState, useState } from "react";
import { saveSlot, type SlotFormState } from "./actions";
import { Field, Notice, inputClass } from "@/components/ui";
import { Segmented, SubmitButton, keepValues } from "@/components/client";
import { WEEKDAYS } from "@/lib/dates";
import { CATEGORY_LABEL, CLASS_MINUTES, DEFAULT_CAPACITY, addMinutes, type Category } from "@/lib/format";

export type SlotInitial = {
  id?: string;
  category: string;
  weekday: number;
  start: string;
  end: string;
  capacity: number;
  active: boolean;
};

export function SlotForm({ initial }: { initial: SlotInitial }) {
  const [state, action, pending] = useActionState<SlotFormState, FormData>(saveSlot, {});
  const [category, setCategory] = useState(initial.category as Category);
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [capacity, setCapacity] = useState(String(initial.capacity));
  // En turnos nuevos, la hora de fin se completa sola según la duración típica del grupo
  const autoEnd = (c: Category, st: string) => {
    if (!initial.id && /^\d{2}:\d{2}$/.test(st)) setEnd(addMinutes(st, CLASS_MINUTES[c]));
  };
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Grupo">
        <Segmented
          name="category"
          defaultValue={initial.category}
          onChange={(v) => {
            setCategory(v as Category);
            autoEnd(v as Category, start);
            if (!initial.id) setCapacity(String(DEFAULT_CAPACITY[v as Category]));
          }}
          options={(["adultos", "adolescentes", "ninos"] as const).map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
        />
      </Field>
      <Field label="Día">
        <select name="weekday" defaultValue={initial.weekday} className={inputClass}>
          {WEEKDAYS.slice(1).map((d, i) => (
            <option key={d} value={i + 1}>
              {d}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Desde">
          <input
            name="start"
            type="time"
            value={start}
            onChange={(e) => {
              setStart(e.target.value);
              autoEnd(category, e.target.value);
            }}
            className={inputClass}
            required
          />
        </Field>
        <Field label="Hasta">
          <input name="end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={inputClass} required />
        </Field>
        <Field label="Cupo">
          <input name="capacity" type="number" min={1} max={50} value={capacity} onChange={(e) => setCapacity(e.target.value)} className={inputClass} required />
        </Field>
      </div>
      {initial.id && (
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="active" defaultChecked={initial.active} className="h-4 w-4 accent-black" />
          Turno activo
          <input type="hidden" name="active" value="" />
        </label>
      )}
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      <SubmitButton pending={pending} className="w-full">{initial.id ? "Guardar turno" : "Crear turno"}</SubmitButton>
    </form>
  );
}
