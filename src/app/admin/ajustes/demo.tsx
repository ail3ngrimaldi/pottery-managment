"use client";

import { useActionState, useState } from "react";
import { Field, Notice, buttonClass, inputClass } from "@/components/ui";
import { keepValues } from "@/components/client";
import { demoAction, type DemoState } from "./demo-actions";

export function DemoTools() {
  const [state, action, pending] = useActionState<DemoState, FormData>(demoAction, {});
  const [mode, setMode] = useState<"cargar" | "vaciar">("cargar");
  return (
    <form
      onSubmit={(e) => {
        const msg =
          mode === "cargar"
            ? "Se van a BORRAR todas las alumnas, turnos y pagos actuales y se cargan datos de prueba. ¿Seguir?"
            : "Se van a BORRAR todas las alumnas, turnos, pagos y clases. ¿Seguir?";
        if (!confirm(msg)) {
          e.preventDefault();
          return;
        }
        keepValues(action)(e);
      }}
      className="space-y-4"
    >
      <Notice tone="bad">
        Reemplaza todo lo cargado (alumnas, turnos, pagos, faltas). No lo uses cuando el taller ya esté usando la app con datos reales.
      </Notice>
      <Field label="Código de configuración" hint="El SETUP_CODE que cargaste en Vercel">
        <input name="code" type="password" required autoComplete="off" className={inputClass} />
      </Field>
      <input type="hidden" name="mode" value={mode} />
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      {state.ok && <Notice tone="ok">{state.message}</Notice>}
      {state.ok && mode === "cargar" && (
        <p className="text-[13px] text-ink-2">
          Para ver la app como alumna, entrá desde otro navegador con el teléfono <strong>11 2222 2222</strong> (o 11 3333 3333,
          una familia con dos nenas) y la contraseña <strong>kirkira123</strong>.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} onClick={() => setMode("cargar")} className={buttonClass("primary", "sm")}>
          {pending && mode === "cargar" ? "Cargando…" : "Cargar datos de demostración"}
        </button>
        <button type="submit" disabled={pending} onClick={() => setMode("vaciar")} className={buttonClass("danger", "sm")}>
          {pending && mode === "vaciar" ? "Borrando…" : "Vaciar todo"}
        </button>
      </div>
    </form>
  );
}
