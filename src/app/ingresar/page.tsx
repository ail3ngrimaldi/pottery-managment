import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getBrand } from "@/lib/brand";
import { sql } from "@/lib/db";
import { whatsappLink } from "@/lib/phone";
import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { LogoBadge } from "@/components/brand";
import { LoginForm } from "./form";
import { demoLogin } from "./actions";
import { DEMO_PASSWORD, isPublicDemo } from "@/lib/demo-mode";

export const metadata: Metadata = { title: "Ingresar" };

export default async function LoginPage({ searchParams }: PageProps<"/ingresar">) {
  const { next: rawNext, demo } = await searchParams;
  const next = typeof rawNext === "string" && /^\/[a-z]/.test(rawNext) ? rawNext : undefined;
  if (await getAccount()) redirect(next ?? "/");
  const [{ n: admins }] = await sql<{ n: number }[]>`select count(*)::int as n from accounts where role = 'admin'`;
  if (admins === 0) redirect("/bienvenida");
  const [s, brand] = await Promise.all([getSettings(), getBrand()]);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <div className="mb-10 text-center">
        <LogoBadge size={132} />
        {brand.bajada && <p className="eyebrow mt-5">{brand.bajada}</p>}
      </div>
      {isPublicDemo() && (
        <div className="mb-6 rounded-2xl border border-line bg-paper-2 p-5 text-center">
          <p className="font-display text-lg">Probá la app</p>
          <p className="mb-4 mt-0.5 text-[13px] text-ink-3">Datos de ejemplo · se reinician todos los días</p>
          {demo === "vacia" && <p className="mb-3 text-[13px] text-bad">La demo se está preparando, probá en un rato.</p>}
          <form action={demoLogin} className="grid grid-cols-2 gap-2">
            <button name="as" value="admin" className={buttonClass("primary", "md")}>
              Soy dueña
            </button>
            <button name="as" value="alumna" className={buttonClass("secondary", "md")}>
              Soy alumna
            </button>
          </form>
          <p className="mt-4 text-[12px] leading-relaxed text-ink-3">
            O con usuario y contraseña:
            <br />
            dueña <span className="font-medium text-ink-2">11 1111 1111</span> · alumna{" "}
            <span className="font-medium text-ink-2">11 2222 2222</span>
            <br />
            contraseña <span className="font-medium text-ink-2">{DEMO_PASSWORD}</span>
          </p>
        </div>
      )}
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
            href={whatsappLink(s.whatsappTaller, `Hola! Me olvidé la contraseña de la app de ${brand.nombre}, ¿me mandan un link nuevo?`)}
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
