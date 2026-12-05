import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { sql } from "@/lib/db";
import { Wordmark } from "@/components/ui";
import { SetupForm } from "./form";

export const metadata: Metadata = { title: "Configuración inicial" };

export default async function BienvenidaPage() {
  await connection(); // siempre en el momento: depende de si ya existe una dueña
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from accounts where role = 'admin'`;
  if (n > 0) redirect("/ingresar");
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <div className="mb-8 text-center">
        <Wordmark className="text-[40px]" />
      </div>
      <h1 className="font-display text-2xl">Configuración inicial</h1>
      <p className="mb-6 mt-1 text-sm text-ink-2">
        Creá la primera cuenta de dueña. Después podés sumar a las demás desde Ajustes. Esta pantalla desaparece una
        vez creada la cuenta.
      </p>
      <SetupForm />
    </main>
  );
}
