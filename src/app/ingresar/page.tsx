import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { sql } from "@/lib/db";
import { whatsappLink } from "@/lib/phone";
import { LogoBadge } from "@/components/ui";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Ingresar" };

export default async function LoginPage({ searchParams }: PageProps<"/ingresar">) {
  const { next: rawNext } = await searchParams;
  const next = typeof rawNext === "string" && /^\/[a-z]/.test(rawNext) ? rawNext : undefined;
  if (await getAccount()) redirect(next ?? "/");
  const [{ n: admins }] = await sql<{ n: number }[]>`select count(*)::int as n from accounts where role = 'admin'`;
  if (admins === 0) redirect("/bienvenida");
  const s = await getSettings();
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <div className="mb-10 text-center">
        <LogoBadge size={132} />
        <p className="eyebrow mt-5">clases de cerámica · san isidro</p>
      </div>
      <div className="relative rounded-2xl border border-line bg-paper p-6 pt-8 shadow-sm">
        <span className="tape -top-3.5 left-1/2 w-32 -translate-x-1/2 -rotate-2" aria-hidden />
        <LoginForm next={next} />
      </div>
      <p className="mt-8 text-center text-[13px] text-ink-3">
        ¿Primera vez u olvidaste la contraseña?{" "}
        {s.whatsappTaller ? (
          <a
            className="text-ink underline underline-offset-2"
            href={whatsappLink(s.whatsappTaller, "Hola! Necesito el link para entrar a la app de Kirkira.")}
          >
            Escribinos por WhatsApp
          </a>
        ) : (
          "Pedile al taller tu link de acceso."
        )}
      </p>
    </main>
  );
}
