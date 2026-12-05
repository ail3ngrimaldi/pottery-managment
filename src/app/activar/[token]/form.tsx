"use client";

import { useActionState } from "react";
import { activate, type ActivateState } from "./actions";
import { Field, Notice, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/client";

export function ActivateForm({ token }: { token: string }) {
  const [state, action] = useActionState<ActivateState, FormData>(activate, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Field label="Elegí una contraseña" hint="Mínimo 6 caracteres">
        <input name="password" type="password" autoComplete="new-password" minLength={6} className={inputClass} required />
      </Field>
      <Field label="Repetila">
        <input name="confirm" type="password" autoComplete="new-password" minLength={6} className={inputClass} required />
      </Field>
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      <SubmitButton pendingText="Guardando…" className="w-full">
        Guardar y entrar
      </SubmitButton>
    </form>
  );
}
