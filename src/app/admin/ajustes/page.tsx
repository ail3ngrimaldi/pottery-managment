import type { Metadata } from "next";
import type { ReactNode } from "react";
import { sql } from "@/lib/db";
import { getPlans } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { formatPhone } from "@/lib/phone";
import { Card, PageTitle } from "@/components/ui";
import { AddAdminForm, CobroForm, DatosForm, PasswordForm, PlansEditor } from "./forms";

export const metadata: Metadata = { title: "Ajustes" };

function Section({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="font-display text-xl">{title}</h2>
      {desc && <p className="mb-4 mt-0.5 text-[13px] text-ink-3">{desc}</p>}
      {!desc && <div className="mb-4" />}
      {children}
    </Card>
  );
}

export default async function AjustesPage() {
  const [s, plans, admins] = await Promise.all([
    getSettings(),
    getPlans(),
    sql<{ id: string; name: string; phone: string | null; email: string | null; activated: boolean }[]>`
      select id, name, phone, email, (password_hash is not null) as activated from accounts where role = 'admin' order by name`,
  ]);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageTitle title="Ajustes" />
      <Section title="Planes y cuotas" desc="El precio de cada plan es el valor de la cuota mensual.">
        <PlansEditor plans={plans} />
      </Section>
      <Section title="Vencimiento y recargo" desc="La cuota se paga del 1 al día de vencimiento; después se suma el recargo.">
        <CobroForm s={s} />
      </Section>
      <Section title="Datos para transferir" desc="Las alumnas los ven en la app con un botón para copiarlos.">
        <DatosForm s={s} />
      </Section>
      <Section title="Administradoras">
        <ul className="mb-5 divide-y divide-line rounded-xl border border-line">
          {admins.map((a) => (
            <li key={a.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-medium">{a.name}</span>
              <span className="text-ink-3">
                {a.phone ? formatPhone(a.phone) : a.email}
                {!a.activated && " · sin activar"}
              </span>
            </li>
          ))}
        </ul>
        <AddAdminForm />
      </Section>
      <Section title="Mi contraseña">
        <PasswordForm />
      </Section>
    </div>
  );
}
