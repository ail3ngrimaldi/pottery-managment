import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { sql } from "@/lib/db";
import { whatsappLink } from "@/lib/phone";
import Link from "next/link";
import { LogoBadge, buttonClass } from "@/components/ui";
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
      <Link href="/primera-vez" className={buttonClass("secondary", "md", "mt-5 w-full")}>
        ¿Primera vez? Creá tu contraseña
      </Link>
      <p className="mt-6 text-center text-[13px] text-ink-3">
        ¿Olvidaste la contraseña?{" "}
        {s.whatsappTaller ? (
          <a
            className="text-ink underline underline-offset-2"
            href={whatsappLink(s.whatsappTaller, "Hola! Me olvidé la contraseña de la app de Kirkira, ¿me mandan un link nuevo?")}
          >
            Pedí un link nuevo por WhatsApp
          </a>
        ) : (
          "Pedile al taller un link nuevo."
        )}
      </p>
    </main>
  );
}
