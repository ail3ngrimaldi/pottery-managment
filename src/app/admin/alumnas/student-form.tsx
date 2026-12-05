"use client";

import { useActionState, useState } from "react";
import { saveStudent, type StudentFormState } from "./actions";
import { Card, Field, Notice, cx, inputClass } from "@/components/ui";
import { Segmented, SubmitButton, keepValues } from "@/components/client";
import { CATEGORY_LABEL, money, timesPerWeek, type Category } from "@/lib/format";
import { slotLabel } from "@/lib/dates";
import type { Plan, SlotWithCount } from "@/lib/data";

export type StudentInitial = {
  id?: string;
  name: string;
  category: Category;
  planId: string | null;
  contactName: string;
  phone: string;
  email: string;
  notes: string;
  joinedOn: string;
  active: boolean;
  slotIds: string[];
};

export function StudentForm({
  initial,
  plans,
  slots,
}: {
  initial: StudentInitial;
  plans: Plan[];
  slots: SlotWithCount[];
}) {
  const [state, action, pending] = useActionState<StudentFormState, FormData>(saveStudent, {});
  const [category, setCategory] = useState<Category>(initial.category);
  const [planId, setPlanId] = useState(initial.planId ?? "");
  const [picked, setPicked] = useState<string[]>(initial.slotIds);

  const catPlans = plans.filter((p) => p.category === category && (p.active || p.id === initial.planId));
  const catSlots = slots.filter((s) => s.category === category && (s.active || initial.slotIds.includes(s.id)));
  const plan = plans.find((p) => p.id === planId);
  const tooMany = plan && picked.length > plan.classes_per_week;

  return (
    <form onSubmit={keepValues(action)} className="space-y-5">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <Card className="space-y-4 p-5">
        <Field label="Nombre y apellido">
          <input name="name" defaultValue={initial.name} className={inputClass} required autoFocus={!initial.id} />
        </Field>
        <Field label="Grupo">
          <Segmented
            name="category"
            defaultValue={initial.category}
            onChange={(v) => {
              setCategory(v as Category);
              setPicked([]);
              setPlanId(plans.find((p) => p.category === v && p.active)?.id ?? "");
            }}
            options={(["adultos", "adolescentes", "ninos"] as const).map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
          />
        </Field>
        <Field label="Plan / cuota">
          <select name="planId" value={planId} onChange={(e) => setPlanId(e.target.value)} className={inputClass}>
            <option value="">Sin plan</option>
            {catPlans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {money(p.price)}
              </option>
            ))}
          </select>
        </Field>
        <div>
          <div className="mb-1.5 text-[13px] font-medium text-ink-2">Turno fijo</div>
          {catSlots.length === 0 ? (
            <p className="text-sm text-ink-3">No hay turnos de {CATEGORY_LABEL[category].toLowerCase()} cargados.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {catSlots.map((s) => {
                const mine = initial.slotIds.includes(s.id);
                const count = s.enrolled - (mine && initial.active ? 1 : 0) + (picked.includes(s.id) ? 1 : 0);
                const full = !picked.includes(s.id) && count >= s.capacity;
                return (
                  <label key={s.id} className={cx("cursor-pointer", full && "cursor-not-allowed opacity-45")}>
                    <input
                      type="checkbox"
                      name="slots"
                      value={s.id}
                      checked={picked.includes(s.id)}
                      disabled={full}
                      onChange={(e) =>
                        setPicked((xs) => (e.target.checked ? [...xs, s.id] : xs.filter((x) => x !== s.id)))
                      }
                      className="peer sr-only"
                    />
                    <span className="flex flex-col rounded-xl border border-line-2 px-3 py-2 text-sm transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:ring-2 peer-focus-visible:ring-ink/60">
                      <span className="font-medium">{slotLabel(s)}</span>
                      <span className="text-[12px] opacity-70">
                        {full ? "Completo" : `${count}/${s.capacity} lugares`}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          {tooMany && (
            <p className="mt-2 text-[12px] text-warn">
              Ojo: el plan es de {timesPerWeek(plan.classes_per_week)} y elegiste {picked.length} turnos.
            </p>
          )}
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <h2 className="font-display text-lg">Contacto y acceso a la app</h2>
          <p className="text-[13px] text-ink-3">
            Con este teléfono o email entra a la app.
            {category === "ninos" && " Para niños, poné los datos de la persona adulta responsable."} Si el teléfono ya
            existe (ej. hermanos), se usa la misma cuenta.
          </p>
        </div>
        {category !== "adultos" && (
          <Field label="Nombre de la persona responsable">
            <input name="contactName" defaultValue={initial.contactName} className={inputClass} placeholder="Ej: Laura (mamá)" />
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Teléfono (WhatsApp)">
            <input name="phone" type="tel" defaultValue={initial.phone} className={inputClass} placeholder="11 2345 6789" />
          </Field>
          <Field label="Email (opcional)">
            <input name="email" type="email" defaultValue={initial.email} className={inputClass} />
          </Field>
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fecha de alta">
            <input name="joinedOn" type="date" defaultValue={initial.joinedOn} className={inputClass} required />
          </Field>
          {initial.id && (
            <label className="flex items-center gap-3 self-end rounded-xl border border-line-2 px-3 py-2.5 text-sm">
              <input type="checkbox" name="active" defaultChecked={initial.active} className="h-4 w-4 accent-black" />
              Alumna activa
              <input type="hidden" name="active" value="" />
            </label>
          )}
        </div>
        <Field label="Notas internas (no las ve la alumna)">
          <textarea name="notes" defaultValue={initial.notes} rows={2} className={cx(inputClass, "h-auto py-2")} />
        </Field>
      </Card>

      {state.error && <Notice tone="bad">{state.error}</Notice>}
      <SubmitButton pending={pending} className="w-full sm:w-auto sm:px-8">{initial.id ? "Guardar cambios" : "Crear alumna"}</SubmitButton>
    </form>
  );
}
