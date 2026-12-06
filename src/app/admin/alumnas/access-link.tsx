"use client";

import { useActionState } from "react";
import { generateLink, type LinkState } from "./actions";
import { Notice, buttonClass } from "@/components/ui";
import { CopyButton, SubmitButton } from "@/components/client";
import { whatsappLink } from "@/lib/phone";
import { useBrand } from "@/components/brand";

export function AccessLink({
  accountId,
  phone,
  firstName,
  activated,
}: {
  accountId: string;
  phone: string | null;
  firstName: string;
  activated: boolean;
}) {
  const [state, action] = useActionState<LinkState, FormData>(generateLink, {});
  const { nombre } = useBrand();
  if (state.url) {
    const msg = activated
      ? `¡Hola ${firstName}! Te paso el link para elegir una contraseña nueva en la app de ${nombre}: ${state.url}`
      : `¡Hola ${firstName}! 🌿 Desde ahora podés ver tus cuotas y tu turno en la app de ${nombre}. Entrá a este link para crear tu contraseña: ${state.url}`;
    return (
      <div className="space-y-3">
        <div className="break-all rounded-xl bg-paper-2 px-3 py-2 font-mono text-[12px] text-ink-2">{state.url}</div>
        <div className="flex flex-wrap gap-2">
          {phone && (
            <a href={whatsappLink(phone, msg)} target="_blank" rel="noreferrer" className={buttonClass("primary", "sm")}>
              Enviar por WhatsApp
            </a>
          )}
          <CopyButton text={msg} label="Copiar mensaje" />
        </div>
        <p className="text-[12px] text-ink-3">El link sirve una sola vez y vence en 14 días.</p>
      </div>
    );
  }
  return (
    <form action={action}>
      <input type="hidden" name="accountId" value={accountId} />
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      <SubmitButton variant={activated ? "secondary" : "primary"} size="sm" pendingText="Generando…">
        {activated ? "Link para cambiar contraseña" : "Link de acceso personal"}
      </SubmitButton>
    </form>
  );
}
