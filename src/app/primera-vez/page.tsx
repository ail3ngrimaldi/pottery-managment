import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getBrand } from "@/lib/brand";
import { whatsappLink } from "@/lib/phone";
import { LogoBadge } from "@/components/brand";
import { FirstTimeForm } from "./form";

export const metadata: Metadata = { title: "Primera vez" };

export default async function FirstTimePage() {
  if (await getAccount()) redirect("/");
  const [s, brand] = await Promise.all([getSettings(), getBrand()]);
  const wa = s.whatsappTaller ? whatsappLink(s.whatsappTaller, `Hola! Necesito un link nuevo para entrar a la app de ${brand.nombre}.`) : null;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <div className="mb-8 text-center">
        <LogoBadge size={110} />
      </div>
      <h1 className="font-display text-2xl">¿Primera vez?</h1>
      <p className="mb-6 mt-1 text-sm text-ink-2">Creá tu contraseña y listo: vas a quedar con la sesión abierta en este celular.</p>
      {s.codigoTaller ? (
        <FirstTimeForm whatsapp={wa} />
      ) : (
        <p className="text-sm text-ink-2">Pedile al taller tu link de acceso.</p>
      )}
      <p className="mt-8 text-center text-[13px] text-ink-3">
        ¿Ya tenés contraseña?{" "}
        <Link href="/ingresar" className="text-ink underline underline-offset-2">
          Entrar
        </Link>
      </p>
    </main>
  );
}
