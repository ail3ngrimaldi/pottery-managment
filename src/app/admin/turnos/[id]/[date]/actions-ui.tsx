"use client";

import { useActionState, useState, useTransition } from "react";
import { Modal, SubmitButton, keepValues } from "@/components/client";
import { Field, Notice, buttonClass, inputClass } from "@/components/ui";
import {
  addClosure, adminAbsence, adminAddMakeup, adminCancelMakeup, adminUndoAbsence, type AdminResult,
} from "../../clases-actions";

function useAct() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const act = (fn: () => Promise<AdminResult>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setError(r.error ?? null);
      if (r.ok) after?.();
    });
  return { pending, error, act };
}

export function AbsenceButton({ studentId, slotId, date }: { studentId: string; slotId: string; date: string }) {
  const [open, setOpen] = useState(false);
  const [credit, setCredit] = useState(true);
  const { pending, error, act } = useAct();
  return (
    <>
      <button className={buttonClass("ghost", "sm")} onClick={() => setOpen(true)}>
        No viene
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Marcar falta">
        <div className="space-y-4 text-sm">
          <label className="flex items-start gap-2.5">
            <input type="checkbox" checked={credit} onChange={(e) => setCredit(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#161616]" />
            <span>
              Puede recuperarla
              <span className="block text-[12px] text-ink-3">Le suma un crédito para anotarse en otro turno.</span>
            </span>
          </label>
          {error && <Notice tone="bad">{error}</Notice>}
          <button
            disabled={pending}
            className={buttonClass("primary", "md", "w-full")}
            onClick={() => act(() => adminAbsence(studentId, slotId, date, credit), () => setOpen(false))}
          >
            {pending ? "Guardando…" : "Marcar que no viene"}
          </button>
        </div>
      </Modal>
    </>
  );
}

export function UndoAbsenceButton({ id }: { id: string }) {
  const { pending, error, act } = useAct();
  return (
    <div className="text-right">
      <button disabled={pending} className={buttonClass("ghost", "sm")} onClick={() => act(() => adminUndoAbsence(id))}>
        Viene
      </button>
      {error && <div className="text-[12px] text-bad">{error}</div>}
    </div>
  );
}

export function CancelMakeupButton({ id }: { id: string }) {
  const { pending, error, act } = useAct();
  return (
    <div className="text-right">
      <button
        disabled={pending}
        className={buttonClass("ghost", "sm")}
        onClick={() => {
          if (confirm("¿Cancelar esta recuperación? Si usó un crédito, se le devuelve.")) act(() => adminCancelMakeup(id));
        }}
      >
        Quitar
      </button>
      {error && <div className="text-[12px] text-bad">{error}</div>}
    </div>
  );
}

export function AddMakeupForm({
  slotId,
  date,
  full,
  candidates,
}: {
  slotId: string;
  date: string;
  full: boolean;
  candidates: { id: string; name: string; credits: number }[];
}) {
  const [state, action, pending] = useActionState<AdminResult, FormData>(adminAddMakeup, {});
  if (!candidates.length) return <p className="text-sm text-ink-3">No hay otras alumnas de este grupo.</p>;
  return (
    <form onSubmit={keepValues(action)} key={state.ok ? state.at : "form"} className="space-y-3">
      <input type="hidden" name="slot" value={slotId} />
      <input type="hidden" name="date" value={date} />
      <Field label="Alumna">
        <select name="student" required className={inputClass} defaultValue="">
          <option value="" disabled>
            Elegir…
          </option>
          {candidates.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.credits ? ` · ${c.credits} para recuperar` : ""}
            </option>
          ))}
        </select>
      </Field>
      <label className="flex items-center gap-2.5 text-sm">
        <input type="checkbox" name="credit" defaultChecked className="h-4 w-4 accent-[#161616]" />
        Usar un crédito si tiene
      </label>
      {full && (
        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" name="force" className="h-4 w-4 accent-[#161616]" />
          Anotar aunque esté completo
        </label>
      )}
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      {state.ok && <Notice tone="ok">{state.message}</Notice>}
      <SubmitButton pending={pending} className="w-full">
        Anotar
      </SubmitButton>
    </form>
  );
}

export function CloseClassButton({ slotId, date }: { slotId: string; date: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<AdminResult, FormData>(addClosure, {});
  return (
    <>
      <button className={buttonClass("secondary", "md", "w-full")} onClick={() => setOpen(true)}>
        Cerrar esta clase
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Cerrar esta clase">
        {state.ok ? (
          <div className="space-y-4">
            <Notice tone="ok">{state.message}</Notice>
            <button className={buttonClass("secondary", "md", "w-full")} onClick={() => setOpen(false)}>
              Listo
            </button>
          </div>
        ) : (
          <form onSubmit={keepValues(action)} className="space-y-4 text-sm">
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="slot" value={slotId} />
            <Field label="Motivo">
              <input name="reason" required maxLength={80} placeholder="Horneada, profe enferma…" className={inputClass} />
            </Field>
            <label className="flex items-start gap-2.5">
              <input type="checkbox" name="credit" defaultChecked className="mt-0.5 h-4 w-4 accent-[#161616]" />
              <span>Las alumnas pueden recuperarla</span>
            </label>
            {state.error && <Notice tone="bad">{state.error}</Notice>}
            <SubmitButton pending={pending} className="w-full">
              Cerrar clase
            </SubmitButton>
          </form>
        )}
      </Modal>
    </>
  );
}
