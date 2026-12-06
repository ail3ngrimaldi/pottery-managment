"use client";

import { useActionState } from "react";
import { setupFirstAdmin, type SetupState } from "./actions";
import { Field, Notice, inputClass } from "@/components/ui";
import { SubmitButton, keepValues } from "@/components/client";

export function SetupForm() {
  const [state, action, pending] = useActionState<SetupState, FormData>(setupFirstAdmin, {});
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <Field label="Código de configuración" hint="El SETUP_CODE que cargaste en Vercel">
        <input name="code" type="password" className={inputClass} required />
      </Field>
      <Field label="Nombre del taller" hint="Después cambiás logo y color en Ajustes">
        <input name="taller" maxLength={40} className={inputClass} required />
      </Field>
      <Field label="Tu nombre">
        <input name="name" className={inputClass} required />
      </Field>
      <Field label="Tu teléfono">
        <input name="phone" type="tel" placeholder="11 2345 6789" className={inputClass} required />
      </Field>
      <Field label="Email (opcional)">
        <input name="email" type="email" className={inputClass} />
      </Field>
      <Field label="Contraseña" hint="Mínimo 8 caracteres">
        <input name="password" type="password" minLength={8} autoComplete="new-password" className={inputClass} required />
      </Field>
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      <SubmitButton pending={pending} className="w-full">Crear mi cuenta de dueña</SubmitButton>
    </form>
  );
}
