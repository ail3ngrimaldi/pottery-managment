"use client";

import Link from "next/link";
import { useActionState } from "react";
import { firstTime, type FirstTimeState } from "./actions";
import { Field, Notice, inputClass } from "@/components/ui";
import { SubmitButton, keepValues } from "@/components/client";

export function FirstTimeForm({ whatsapp }: { whatsapp: string | null }) {
  const [state, action, pending] = useActionState<FirstTimeState, FormData>(firstTime, {});
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <Field label="Tu teléfono o email" hint="El que le diste al taller. En niños, el del papá o la mamá.">
        <input name="ident" defaultValue={state.ident} autoComplete="username" inputMode="email" placeholder="11 2345 6789" className={inputClass} required />
      </Field>
      <Field label="Código del taller" hint="Está en el mensaje que te mandó el taller.">
        <input name="code" autoComplete="off" autoCapitalize="none" className={inputClass} required />
      </Field>
      <Field label="Elegí una contraseña" hint="Mínimo 6 caracteres">
        <input name="password" type="password" autoComplete="new-password" minLength={6} className={inputClass} required />
      </Field>
      <Field label="Repetila">
        <input name="confirm" type="password" autoComplete="new-password" minLength={6} className={inputClass} required />
      </Field>
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      {state.alreadyActive && (
        <Notice>
          Ya tenés una contraseña creada. <Link href="/ingresar" className="underline">Entrá acá</Link>.
          {whatsapp && (
            <>
              {" "}Si no te acordás,{" "}
              <a href={whatsapp} className="underline">
                pedile un link nuevo al taller
              </a>
              .
            </>
          )}
        </Notice>
      )}
      <SubmitButton pending={pending} pendingText="Creando…" className="w-full">
        Crear contraseña y entrar
      </SubmitButton>
    </form>
  );
}
