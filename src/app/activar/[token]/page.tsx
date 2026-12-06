import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { hashToken } from "@/lib/auth";
import { formatPhone } from "@/lib/phone";
import { buttonClass } from "@/components/ui";
import { LogoBadge } from "@/components/brand";
import { ActivateForm } from "./form";

export const metadata: Metadata = { title: "Activar cuenta" };

export default async function ActivatePage({ params }: PageProps<"/activar/[token]">) {
  const { token } = await params;
  const rows = await sql<{ name: string; phone: string | null; email: string | null; activated: boolean }[]>`
    select a.name, a.phone, a.email, (a.password_hash is not null) as activated
    from access_links l join accounts a on a.id = l.account_id
    where l.token_hash = ${hashToken(token)} and l.used_at is null and l.expires_at > now()`;
  const acc = rows[0];

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <div className="mb-8 text-center">
        <LogoBadge size={132} />
      </div>
      {acc ? (
        <>
          <h1 className="font-display text-2xl">Hola, {acc.name.split(" ")[0]}</h1>
          <p className="mb-6 mt-1 text-sm text-ink-2">
            {acc.activated ? "Elegí tu nueva contraseña." : "Elegí una contraseña para entrar a la app del taller."} Vas a
            entrar con{" "}
            <strong className="font-medium text-ink">
              {acc.phone ? `tu teléfono (${formatPhone(acc.phone)})` : acc.email}
            </strong>
            {acc.phone && acc.email ? ` o tu email (${acc.email})` : ""}.
          </p>
          <ActivateForm token={token} />
        </>
      ) : (
        <div className="text-center">
          <p className="text-ink-2">Este link venció o ya se usó.</p>
          <p className="mt-1 text-sm text-ink-3">Pedile uno nuevo al taller.</p>
          <Link href="/ingresar" className={buttonClass("secondary", "md", "mt-6")}>
            Ir a ingresar
          </Link>
        </div>
      )}
    </main>
  );
}
