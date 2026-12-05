"use client";

import { useActionState } from "react";
import { saveSlot, type SlotFormState } from "./actions";
import { Field, Notice, inputClass } from "@/components/ui";
import { Segmented, SubmitButton } from "@/components/client";
import { WEEKDAYS } from "@/lib/dates";
import { CATEGORY_LABEL } from "@/lib/format";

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
  const [state, action] = useActionState<SlotFormState, FormData>(saveSlot, {});
  return (
    <form action={action} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Grupo">
        <Segmented
          name="category"
          defaultValue={initial.category}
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
          <input name="start" type="time" defaultValue={initial.start} className={inputClass} required />
        </Field>
        <Field label="Hasta">
          <input name="end" type="time" defaultValue={initial.end} className={inputClass} required />
        </Field>
        <Field label="Cupo">
          <input name="capacity" type="number" min={1} max={50} defaultValue={initial.capacity} className={inputClass} required />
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
      <SubmitButton className="w-full">{initial.id ? "Guardar turno" : "Crear turno"}</SubmitButton>
    </form>
  );
}
