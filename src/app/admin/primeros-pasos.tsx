import Link from "next/link";
import { sql } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { Card, cx } from "@/components/ui";
import { isPublicDemo } from "@/lib/demo-mode";

/** Lista de primeros pasos para dejar el taller listo. Desaparece cuando está todo hecho. */
export async function PrimerosPasos() {
  const [s, [c]] = await Promise.all([
    getSettings(),
    sql<{ slots: number; students: number; activated: number; demo: boolean }[]>`
      select (select count(*)::int from slots where active) as slots,
             (select count(*)::int from students where active) as students,
             (select count(*)::int from accounts where role = 'alumna' and password_hash is not null) as activated,
             exists (select 1 from accounts where phone = '5491111111111' or email = 'admin@demo.com'
                     or phone in ('5491122222222', '5491133333333')) as demo`,
  ]);

  if (c.demo && isPublicDemo())
    return <div className="mb-6 rounded-2xl border border-warn/30 bg-warn-bg p-4 text-sm text-warn">Los datos cargados son ficticios.</div>;
  if (c.demo)
    return (
      <div className="mb-6 rounded-2xl border border-warn/30 bg-warn-bg p-4 text-sm text-warn">
        <strong className="font-medium">Hay datos de demostración cargados.</strong> Antes de empezar a usar la app de verdad,
        vacialos desde{" "}
        <Link href="/admin/ajustes#demo" className="underline underline-offset-2">
          Ajustes › Datos de demostración
        </Link>
        .
      </div>
    );

  const steps = [
    { done: !!(s.transferenciaAlias || s.transferenciaCbu) && !!s.transferenciaTitular, label: "Cargar alias o CBU y titular", href: "/admin/ajustes#transferencia" },
    { done: !!s.whatsappTaller, label: "Cargar el WhatsApp del taller", href: "/admin/ajustes#transferencia" },
    { done: c.slots > 0, label: "Crear los horarios de los turnos", href: "/admin/turnos/horarios" },
    { done: c.students > 0, label: "Cargar las alumnas (desde el Excel)", href: "/admin/alumnas/importar" },
    { done: c.activated > 0, label: "Mandar el acceso a las alumnas por la difusión", href: "/admin/ajustes#acceso" },
  ];
  if (steps.every((x) => x.done)) return null;
  const n = steps.filter((x) => x.done).length;

  return (
    <Card className="mb-6 p-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl">Primeros pasos</h2>
        <span className="text-sm text-ink-3">
          {n} de {steps.length}
        </span>
      </div>
      <ol className="space-y-1.5">
        {steps.map((x, i) => (
          <li key={x.label}>
            <Link
              href={x.href}
              className={cx("flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm hover:bg-paper-2", x.done && "text-ink-3")}
            >
              <span
                className={cx(
                  "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px]",
                  x.done ? "bg-ok text-white" : "border border-line-2 text-ink-2",
                )}
              >
                {x.done ? "✓" : i + 1}
              </span>
              <span className={cx(x.done && "line-through")}>{x.label}</span>
              {!x.done && <span className="ml-auto text-ink-3">→</span>}
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[13px] text-ink-3">
        También conviene revisar los precios de las cuotas y el vencimiento en{" "}
        <Link href="/admin/ajustes" className="underline underline-offset-2">
          Ajustes
        </Link>
        . <Link href="/admin/ayuda" className="underline underline-offset-2">Ver la guía rápida</Link>.
      </p>
    </Card>
  );
}
