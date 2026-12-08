"use client";

import { useActionState, useState } from "react";
import { useBrand } from "@/components/brand";
import { addAdmin, changePassword, saveCobro, saveCodigo, saveDatos, savePlan, saveReglas, type FormState } from "./actions";
import { Field, Notice, buttonClass, cx, inputClass } from "@/components/ui";
import { CopyButton, Modal, Segmented, SubmitButton, keepValues } from "@/components/client";
import { CATEGORY_LABEL, money, timesPerWeek } from "@/lib/format";
import type { Plan } from "@/lib/data";
import type { Settings } from "@/lib/settings";
import { whatsappLink } from "@/lib/phone";

function Status({ state, okText = "Guardado ✓" }: { state: FormState; okText?: string }) {
  if (state.error) return <Notice tone="bad">{state.error}</Notice>;
  if (state.ok) return <p className="text-sm text-ok">{okText}</p>;
  return null;
}

export function CobroForm({ s }: { s: Settings }) {
  const [state, action, pending] = useActionState(saveCobro, {});
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Vence el día">
          <input name="vencimiento_dia" type="number" min={1} max={28} defaultValue={s.vencimientoDia} className={inputClass} />
        </Field>
        <Field label="Recargo (%)">
          <input name="recargo_porcentaje" type="number" min={0} max={100} defaultValue={s.recargoPorcentaje} className={inputClass} />
        </Field>
        <Field label="Suelta adultos ($)" hint="y adolescentes">
          <input name="precio_clase_suelta_adultos" inputMode="numeric" defaultValue={s.precioSueltaAdultos || ""} className={inputClass} />
        </Field>
        <Field label="Suelta niños ($)">
          <input name="precio_clase_suelta_ninos" inputMode="numeric" defaultValue={s.precioSueltaNinos || ""} className={inputClass} />
        </Field>
      </div>
      <Status state={state} />
      <SubmitButton pending={pending} size="sm">Guardar</SubmitButton>
    </form>
  );
}

export function ReglasForm({ s }: { s: Settings }) {
  const [state, action, pending] = useActionState(saveReglas, {});
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Aviso (horas antes)" hint="para ganar el crédito">
          <input name="aviso_horas" type="number" min={0} max={72} defaultValue={s.avisoHoras} className={inputClass} />
        </Field>
        <Field label="Máximo por mes" hint="recuperaciones">
          <input name="max_recuperaciones_mes" type="number" min={0} max={10} defaultValue={s.maxRecuperacionesMes} className={inputClass} />
        </Field>
        <Field label="Crédito válido (días)" hint="desde la clase perdida">
          <input name="credito_dias" type="number" min={1} max={120} defaultValue={s.creditoDias} className={inputClass} />
        </Field>
        <Field label="Reservar hasta" hint="semanas hacia adelante">
          <input name="semanas_reserva" type="number" min={1} max={8} defaultValue={s.semanasReserva} className={inputClass} />
        </Field>
      </div>
      <Status state={state} />
      <SubmitButton pending={pending} size="sm">Guardar</SubmitButton>
    </form>
  );
}

export function AccesoForm({ s, url }: { s: Settings; url: string }) {
  const { nombre } = useBrand();
  const [state, action, pending] = useActionState(saveCodigo, {});
  const msg = `¡Hola! 🌿 Ya pueden usar la app de ${nombre} para ver si pagaron la cuota, avisar si faltan y recuperar clases.\n\n1. Entrá a ${url}/primera-vez\n2. Poné tu teléfono (el que tiene el taller)\n3. Código del taller: ${s.codigoTaller}\n4. Elegí tu contraseña ¡y listo!`;
  return (
    <div className="space-y-4">
      <form onSubmit={keepValues(action)} className="flex flex-wrap items-end gap-3">
        <Field label="Código del taller" hint="Mínimo 8, mezclá palabras y números. Vacío = solo con link" className="min-w-[200px] flex-1">
          <input name="codigo_taller" defaultValue={s.codigoTaller} autoComplete="off" className={inputClass} />
        </Field>
        <SubmitButton pending={pending} size="sm" className="mb-[22px]">Guardar</SubmitButton>
      </form>
      <Status state={state} />
      {s.codigoTaller && (
        <div className="rounded-xl bg-paper-2 p-4 text-sm">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="font-medium">Mensaje para la lista de difusión</span>
            <CopyButton text={msg} />
          </div>
          <p className="whitespace-pre-line text-ink-2">{msg}</p>
        </div>
      )}
    </div>
  );
}

export function DatosForm({ s }: { s: Settings }) {
  const [state, action, pending] = useActionState(saveDatos, {});
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Alias">
          <input name="transferencia_alias" defaultValue={s.transferenciaAlias} className={inputClass} />
        </Field>
        <Field label="CBU / CVU">
          <input name="transferencia_cbu" defaultValue={s.transferenciaCbu} inputMode="numeric" className={inputClass} />
        </Field>
        <Field label="Titular de la cuenta">
          <input name="transferencia_titular" defaultValue={s.transferenciaTitular} className={inputClass} />
        </Field>
        <Field label="WhatsApp del taller" hint="Para que las alumnas les escriban desde la app">
          <input name="whatsapp_taller" type="tel" defaultValue={s.whatsappTaller ? s.whatsappTaller.replace(/^549/, "") : ""} className={inputClass} />
        </Field>
      </div>
      <Status state={state} />
      <SubmitButton pending={pending} size="sm">Guardar</SubmitButton>
    </form>
  );
}

export function PlansEditor({ plans }: { plans: Plan[] }) {
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  return (
    <>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {plans.map((p) => (
          <li key={p.id} className={cx("flex items-center justify-between gap-3 px-4 py-3", !p.active && "opacity-50")}>
            <div className="min-w-0">
              <div className="truncate font-medium">{p.name}</div>
              <div className="text-[13px] text-ink-3">
                {CATEGORY_LABEL[p.category]} · {timesPerWeek(p.classes_per_week)}{!p.active && " · inactivo"}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="font-medium tabular-nums">{money(p.price)}</span>
              <button className={buttonClass("ghost", "sm")} onClick={() => setEditing(p)}>
                Editar
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button className={buttonClass("secondary", "sm", "mt-3")} onClick={() => setEditing("new")}>
        + Nuevo plan
      </button>
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Nuevo plan" : "Editar plan"}>
        {editing !== null && <PlanForm plan={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function PlanForm({ plan, onDone }: { plan: Plan | null; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (p: FormState, f: FormData) => {
    const r = await savePlan(p, f);
    if (r.ok) onDone();
    return r;
  }, {});
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      {plan && <input type="hidden" name="id" value={plan.id} />}
      <Field label="Nombre">
        <input name="name" defaultValue={plan?.name} className={inputClass} placeholder="Ej: Adultos · 1 vez por semana" required />
      </Field>
      <Field label="Grupo">
        <Segmented
          name="category"
          defaultValue={plan?.category ?? "adultos"}
          options={(["adultos", "adolescentes", "ninos"] as const).map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Clases por semana">
          <input name="classes_per_week" type="number" min={1} max={7} defaultValue={plan?.classes_per_week ?? 1} className={inputClass} />
        </Field>
        <Field label="Cuota mensual ($)">
          <input name="price" inputMode="numeric" defaultValue={plan?.price} className={inputClass} required />
        </Field>
      </div>
      {plan && (
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="active" defaultChecked={plan.active} className="h-4 w-4 accent-black" />
          Plan activo
          <input type="hidden" name="active" value="" />
        </label>
      )}
      <p className="text-[12px] text-ink-3">Cambiar el precio afecta las cuotas que todavía no se pagaron.</p>
      <Status state={state} />
      <SubmitButton pending={pending} className="w-full">Guardar plan</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePassword, {});
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Contraseña actual">
          <input name="current" type="password" autoComplete="current-password" className={inputClass} required />
        </Field>
        <Field label="Contraseña nueva" hint="Mínimo 8 caracteres">
          <input name="next" type="password" autoComplete="new-password" minLength={8} className={inputClass} required />
        </Field>
      </div>
      <Status state={state} okText="Contraseña cambiada ✓" />
      <SubmitButton size="sm">Cambiar contraseña</SubmitButton>
    </form>
  );
}

export function AddAdminForm() {
  const [state, action] = useActionState(addAdmin, {});
  const { nombre } = useBrand();
  if (state.url) {
    const msg = `¡Hola! Te sumé como administradora en la app de ${nombre}. Entrá a este link para crear tu contraseña: ${state.url}`;
    return (
      <div className="space-y-3">
        <Notice tone="ok">Listo. Mandale este link (sirve una vez y vence en 3 días):</Notice>
        <div className="break-all rounded-xl bg-paper-2 px-3 py-2 font-mono text-[12px]">{state.url}</div>
        <div className="flex gap-2">
          <a href={whatsappLink(null, msg)} target="_blank" rel="noreferrer" className={buttonClass("primary", "sm")}>
            Enviar por WhatsApp
          </a>
          <CopyButton text={msg} label="Copiar mensaje" />
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre">
          <input name="name" className={inputClass} required />
        </Field>
        <Field label="Teléfono">
          <input name="phone" type="tel" className={inputClass} placeholder="11 2345 6789" required />
        </Field>
      </div>
      <Status state={state} />
      <SubmitButton size="sm" variant="secondary">
        Agregar y generar link
      </SubmitButton>
    </form>
  );
}
