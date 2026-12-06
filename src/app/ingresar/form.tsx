"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import { Field, Notice, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/client";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Field label="Teléfono o email">
        <input
          name="ident"
          defaultValue={state.ident}
          autoComplete="username"
          inputMode="email"
          placeholder="11 2345 6789"
          className={inputClass}
          required
        />
      </Field>
      <Field label="Contraseña">
        <input name="password" type="password" autoComplete="current-password" className={inputClass} required />
      </Field>
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      <SubmitButton pendingText="Entrando…" className="w-full">
        Entrar
      </SubmitButton>
    </form>
  );
}
