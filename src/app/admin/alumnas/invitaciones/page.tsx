import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { formatPhone } from "@/lib/phone";
import { Card, PageTitle } from "@/components/ui";
import { AccessLink } from "../access-link";

export const metadata: Metadata = { title: "Invitaciones" };

export default async function InvitacionesPage() {
  const rows = await sql<{ id: string; name: string; phone: string | null; email: string | null; students: string[] }[]>`
    select a.id, a.name, a.phone, a.email, array_agg(s.name order by s.name) as students
    from accounts a join students s on s.account_id = a.id and s.active
    where a.role = 'alumna' and a.password_hash is null
    group by a.id order by a.name`;
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/alumnas" className="text-sm text-ink-3 hover:text-ink">
        ← Alumnas
      </Link>
      <PageTitle title="Invitaciones a la app" />
      <p className="-mt-3 mb-5 text-sm text-ink-2">
        {rows.length === 0
          ? "Todas las alumnas ya activaron su cuenta. 🎉"
          : `${rows.length} cuentas todavía no entraron.`}
      </p>
      {rows.length > 0 && (
        <p className="-mt-2 mb-5 text-sm text-ink-2">
          Lo más fácil: mandá el mensaje con el código del taller por la lista de difusión (está en{" "}
          <Link href="/admin/ajustes" className="underline underline-offset-2">Ajustes › Acceso de las alumnas</Link>) y cada una
          crea su contraseña sola. Si a alguna le cuesta, generale acá un link personal: sirve una vez y vence en 14 días.
        </p>
      )}
      <Card className="divide-y divide-line">
        {rows.map((r) => (
          <div key={r.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="font-medium">{r.students.join(", ")}</div>
              <div className="text-[13px] text-ink-3">
                {r.name !== r.students[0] && `${r.name} · `}
                {r.phone ? formatPhone(r.phone) : r.email}
              </div>
            </div>
            <div className="sm:max-w-sm">
              <AccessLink accountId={r.id} phone={r.phone} firstName={r.name.split(" ")[0]} activated={false} />
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
