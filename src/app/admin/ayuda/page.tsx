import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { getSettings } from "@/lib/settings";
import { Card, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Guía rápida" };

function Item({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group border-b border-line last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 font-medium">
        {q}
        <span className="text-ink-3 transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="space-y-2 px-5 pb-4 text-sm text-ink-2">{children}</div>
    </details>
  );
}

const L = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="text-ink underline underline-offset-2">
    {children}
  </Link>
);

export default async function AyudaPage() {
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageTitle title="Guía rápida" />

      <section>
        <h2 className="eyebrow mb-2">Para empezar</h2>
        <Card>
          <Item q="1. Datos para cobrar y WhatsApp">
            <p>
              En <L href="/admin/ajustes#transferencia">Ajustes › Datos para transferir</L> cargá el alias o CBU, el titular y el
              WhatsApp del taller. Las alumnas los ven con un botón para copiarlos.
            </p>
          </Item>
          <Item q="2. Precios y vencimiento">
            <p>
              En <L href="/admin/ajustes">Ajustes</L> revisá el precio de cada plan (es la cuota mensual), el día de vencimiento y el
              recargo. Cada alumna tiene un plan; ese es el monto que se le cobra.
            </p>
          </Item>
          <Item q="3. Horarios">
            <p>
              En <L href="/admin/turnos/horarios">Turnos › Configurar horarios</L> creá cada turno fijo de la semana (día, horario,
              grupo y cupo). Si importás el Excel con la columna de turno, se crean solos.
            </p>
          </Item>
          <Item q="4. Cargar las alumnas">
            <p>
              En <L href="/admin/alumnas/importar">Alumnas › Importar Excel</L> subí la planilla que ya usan. La app reconoce las
              columnas, muestra cómo va a quedar antes de guardar y avisa si hay algo raro. Se puede subir de nuevo sin duplicar.
            </p>
          </Item>
          <Item q="5. Que las alumnas entren a la app">
            <p>
              En <L href="/admin/ajustes#acceso">Ajustes › Acceso de las alumnas</L> está el mensaje listo para copiar y mandar por la
              lista de difusión. Cada alumna entra, pone su teléfono y el código del taller ({s.codigoTaller || "sin código"}), y elige
              su contraseña. Queda con la sesión abierta un año.
            </p>
          </Item>
        </Card>
      </section>

      <section>
        <h2 className="eyebrow mb-2">Día a día</h2>
        <Card>
          <Item q="¿Cómo sé quién pagó?">
            <p>
              En <L href="/admin/pagos">Pagos</L> está el mes actual: quién pagó, quién debe y quién tiene un pago “por verificar”
              (subió un comprobante o avisó con el sticker). Tocá a la alumna para confirmar, rechazar o registrar un pago en efectivo.
            </p>
            <p>“Copiar lista de deudoras” y el botón de WhatsApp sirven para mandar recordatorios.</p>
          </Item>
          <Item q="¿Cómo veo los lugares libres de cada clase?">
            <p>
              En <L href="/admin/turnos">Turnos</L> está la semana con cada clase coloreada: verde (5 lugares o más), naranja (de 1
              a 4) y rojo (completo). Tocá una clase para ver quién viene, quién faltó y quién recupera.
            </p>
          </Item>
          <Item q="Una alumna me avisó por WhatsApp que falta">
            <p>
              En Turnos, entrá a esa clase y tocá “No viene” al lado de su nombre. Elegí si puede recuperarla (le suma un crédito).
            </p>
          </Item>
          <Item q="Quiero anotar a alguien en una clase">
            <p>
              Entrá a la clase y usá “Anotar a alguien”: puede usar un crédito para recuperar o ir como clase extra, incluso si está
              completa.
            </p>
          </Item>
          <Item q="Feriados, vacaciones o un día sin clase">
            <p>
              En <L href="/admin/turnos">Turnos</L>, abajo: “Agregar cierre o feriado”. Podés cerrar el día entero o un solo turno, y
              elegir si las alumnas pueden recuperar esa clase.
            </p>
          </Item>
          <Item q="Clases sueltas y otros cobros">
            <p>
              En <L href="/admin/pagos">Pagos</L>, abajo de todo, registrá las clases sueltas (el precio se completa según el grupo).
              Cuentan en los números de transferencia y efectivo.
            </p>
          </Item>
          <Item q="Una alumna nueva, una baja o un cambio de turno fijo">
            <p>
              En <L href="/admin/alumnas">Alumnas</L>: “Nueva alumna” para agregar; tocá su nombre para cambiar el turno, el plan o
              darla de baja (desactivarla no borra su historial).
            </p>
          </Item>
          <Item q="Una alumna se olvidó la contraseña">
            <p>
              Entrá a su ficha en Alumnas y tocá “Link para cambiar contraseña”. Se lo mandás por WhatsApp con el botón; sirve una
              vez y vence en 14 días.
            </p>
          </Item>
          <Item q="Reglas de faltas y recuperaciones">
            <p>
              Hoy: si avisa con {s.avisoHoras} h de anticipación suma un crédito, que dura {s.creditoDias} días; puede recuperar hasta{" "}
              {s.maxRecuperacionesMes} veces por mes en turnos de su mismo grupo con lugar, y reservar hasta {s.semanasReserva}{" "}
              semanas adelante. Se cambia en <L href="/admin/ajustes">Ajustes</L>.
            </p>
          </Item>
        </Card>
      </section>
    </div>
  );
}
