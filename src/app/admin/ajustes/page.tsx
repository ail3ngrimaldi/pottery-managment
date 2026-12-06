import type { Metadata } from "next";
import type { ReactNode } from "react";
import { sql } from "@/lib/db";
import { getPlans } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { formatPhone } from "@/lib/phone";
import { Card, PageTitle } from "@/components/ui";
import { AccesoForm, AddAdminForm, CobroForm, DatosForm, PasswordForm, PlansEditor, ReglasForm } from "./forms";
import { DemoTools } from "./demo";
import { PayLink } from "./pay-link";
import { LogoForm, MarcaForm } from "./marca";
import { appUrl } from "@/lib/auth";

export const metadata: Metadata = { title: "Ajustes" };

function Section({ title, desc, children, id }: { title: string; desc?: string; children: ReactNode; id?: string }) {
  return (
    <Card className="scroll-mt-20 p-5" id={id}>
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
      <Section id="marca" title="Marca del taller" desc="Nombre, logo y color que ven las alumnas en la app.">
        <MarcaForm />
        <div className="mt-5">
          <LogoForm />
        </div>
      </Section>
      <Section title="Planes y cuotas" desc="El precio de cada plan es el valor de la cuota mensual.">
        <PlansEditor plans={plans} />
      </Section>
      <Section title="Vencimiento y recargo" desc="La cuota se paga del 1 al día de vencimiento; después se suma el recargo.">
        <CobroForm s={s} />
      </Section>
      <Section
        title="Faltas y recuperaciones"
        desc="Si una alumna avisa a tiempo que falta, gana un crédito para recuperar en otro turno de su grupo con lugar. También sirve para cambiar una clase de día."
      >
        <ReglasForm s={s} />
      </Section>
      <Section id="transferencia" title="Datos para transferir" desc="Las alumnas los ven en la app con un botón para copiarlos.">
        <DatosForm s={s} />
      </Section>
      <Section
        id="acceso"
        title="Acceso de las alumnas"
        desc="La primera vez, cada alumna crea su contraseña sola con su teléfono y este código. Mandá el mensaje una vez por la lista de difusión. Si alguna se olvida la contraseña, le generás un link desde su ficha."
      >
        <AccesoForm s={s} url={await appUrl()} />
      </Section>
      <Section
        title="Sticker NFC y QR para pagar"
        desc="Las alumnas apoyan el celular en el sticker (o escanean el QR) y avisan que pagaron en un toque. Queda “por verificar” hasta que lo confirmen."
      >
        <PayLink url={`${await appUrl()}/pagar`} />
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
      {process.env.DISABLE_DEMO !== "1" && (
        <Section
          id="demo"
          title="Datos de demostración"
          desc="Para mostrar la app: carga 130 alumnas ficticias con turnos, pagos, faltas y recuperaciones. Las cuentas de administradoras se conservan."
        >
          <DemoTools />
        </Section>
      )}
    </div>
  );
}
