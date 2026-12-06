import type { Metadata } from "next";
import Link from "next/link";
import { getMonthRows, getOtherPayments } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { getBrand } from "@/lib/brand";
import { cuotaAmount, isLate } from "@/lib/fees";
import {
  capitalize, currentMonthKey, dueDate, monthKeyToPeriod, monthLabel, shiftMonth, shortDate, slotLabel, todayAR,
} from "@/lib/dates";
import { METHOD_LABEL, money } from "@/lib/format";
import { appUrl } from "@/lib/auth";
import { Card, PageTitle, buttonClass } from "@/components/ui";
import { PrimerosPasos } from "../primeros-pasos";
import { SplitBar } from "@/components/charts";
import { PaymentsList, OtherPaymentButton, OtherPaymentRow } from "./list";
import type { RowVM } from "./types";

export const metadata: Metadata = { title: "Pagos" };

export default async function PagosPage({ searchParams }: PageProps<"/admin/pagos">) {
  const sp = await searchParams;
  const monthKey = monthKeyToPeriod(String(sp.mes ?? "")) ? String(sp.mes) : currentMonthKey();
  const period = `${monthKey}-01`;
  const [rows, others, s, url, brand] = await Promise.all([
    getMonthRows(period),
    getOtherPayments(period),
    getSettings(),
    appUrl(),
    getBrand(),
  ]);

  const today = todayAR();
  const late = isLate(monthKey, s.vencimientoDia, today);
  const isFuture = monthKey > currentMonthKey();

  const vm: RowVM[] = rows.map((r) => {
    const state: RowVM["state"] =
      r.pay_status === "confirmado" ? "pagado" : r.pay_status === "informado" ? "verificar" : late ? "vencido" : "debe";
    return {
      id: r.id,
      name: r.name,
      category: r.category,
      slots: r.slots.map((x) => slotLabel(x)).join(" · "),
      planName: r.plan_name,
      phone: r.phone,
      state,
      price: r.price ?? 0,
      expected: cuotaAmount(r.price ?? 0, late, s.recargoPorcentaje),
      pay: r.pay_id
        ? {
            id: r.pay_id,
            method: r.pay_method!,
            amount: r.pay_amount!,
            paidOn: r.pay_paid_on!,
            lateFee: !!r.pay_late_fee,
            receiptMime: r.pay_receipt_mime,
            note: r.pay_note,
          }
        : null,
    };
  });

  const total = vm.length;
  const paid = vm.filter((r) => r.state === "pagado");
  const pending = vm.filter((r) => r.state === "verificar");
  const owing = vm.filter((r) => r.state === "debe" || r.state === "vencido");
  const owingAmount = owing.reduce((a, r) => a + r.expected, 0);

  const confirmedOthers = others.filter((o) => o.status === "confirmado");
  const byMethod = { transferencia: { n: 0, total: 0 }, efectivo: { n: 0, total: 0 } };
  for (const r of paid) {
    byMethod[r.pay!.method].n++;
    byMethod[r.pay!.method].total += r.pay!.amount;
  }
  for (const o of confirmedOthers) {
    byMethod[o.method].n++;
    byMethod[o.method].total += o.amount;
  }
  const collected = byMethod.transferencia.total + byMethod.efectivo.total;

  const reminderText = (r: RowVM) =>
    [
      `¡Hola! Te escribimos de ${brand.nombre} 🌿`,
      late
        ? `La cuota de ${monthLabel(monthKey, false)} de ${r.name} venció el ${shortDate(dueDate(monthKey, s.vencimientoDia))}. El valor con recargo es ${money(r.expected)}.`
        : `Te recordamos que la cuota de ${monthLabel(monthKey, false)} de ${r.name} vence el ${shortDate(dueDate(monthKey, s.vencimientoDia))}. El valor es ${money(r.expected)}.`,
      s.transferenciaAlias ? `Podés transferir al alias ${s.transferenciaAlias}` + ` y subir el comprobante acá: ${url}` : `Podés ver tu estado acá: ${url}`,
      `¡Gracias!`,
    ].join("\n");

  const debtorsText =
    `Deben la cuota de ${monthLabel(monthKey)} (${owing.length}):\n` +
    owing.map((r) => `• ${r.name}${r.slots ? ` (${r.slots})` : ""} — ${money(r.expected)}`).join("\n");

  return (
    <>
      <PageTitle title="Pagos">
        <div className="flex items-center rounded-full border border-line-2">
          <Link href={`/admin/pagos?mes=${shiftMonth(monthKey, -1)}`} className="px-3 py-1.5 text-ink-2 hover:text-ink" aria-label="Mes anterior">
            ‹
          </Link>
          <span className="min-w-36 text-center text-sm font-medium">{capitalize(monthLabel(monthKey))}</span>
          <Link href={`/admin/pagos?mes=${shiftMonth(monthKey, 1)}`} className="px-3 py-1.5 text-ink-2 hover:text-ink" aria-label="Mes siguiente">
            ›
          </Link>
        </div>
        {monthKey !== currentMonthKey() && (
          <Link href="/admin/pagos" className={buttonClass("ghost", "sm")}>
            Ir a hoy
          </Link>
        )}
      </PageTitle>

      <PrimerosPasos />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="eyebrow">Pagaron</div>
          <div className="mt-2 font-display text-[32px] font-light leading-none">
            {paid.length}
            <span className="text-lg text-ink-3"> / {total}</span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-2">
            <div className="h-full rounded-full bg-ok" style={{ width: `${total ? (paid.length / total) * 100 : 0}%` }} />
          </div>
        </Card>
        <Card className="p-4">
          <div className="eyebrow">Por verificar</div>
          <div className="mt-2 font-display text-[32px] font-light leading-none">{pending.length}</div>
          <div className="mt-3 text-[12px] text-ink-3">transferencias informadas</div>
        </Card>
        <Card className="p-4">
          <div className="eyebrow">Deben</div>
          <div className="mt-2 font-display text-[32px] font-light leading-none">{owing.length}</div>
          <div className="mt-3 text-[12px] text-ink-3">
            {money(owingAmount)} · {late ? <span className="text-bad">venció el {shortDate(dueDate(monthKey, s.vencimientoDia))}</span> : isFuture ? "mes futuro" : `vence el ${shortDate(dueDate(monthKey, s.vencimientoDia))}`}
          </div>
        </Card>
        <Card className="p-4">
          <div className="eyebrow">Cobrado</div>
          <div className="mt-2 font-display text-[23px] font-light leading-none sm:text-[28px]">{money(collected)}</div>
          <div className="mt-3">
            <SplitBar transfer={byMethod.transferencia.total} cash={byMethod.efectivo.total} compact />
          </div>
        </Card>
      </div>

      <PaymentsList
        rows={vm}
        monthKey={monthKey}
        today={today}
        dueDay={s.vencimientoDia}
        recargo={s.recargoPorcentaje}
        reminders={Object.fromEntries(vm.filter((r) => r.state === "debe" || r.state === "vencido").map((r) => [r.id, reminderText(r)]))}
        debtorsText={debtorsText}
      />

      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl">Clases sueltas y otros cobros</h2>
          <OtherPaymentButton prices={{ adultos: s.precioSueltaAdultos, ninos: s.precioSueltaNinos }} today={today} />
        </div>
        {others.length === 0 ? (
          <p className="text-sm text-ink-3">No hay cobros sueltos en {monthLabel(monthKey)}.</p>
        ) : (
          <Card className="divide-y divide-line">
            {others.map((o) => (
              <OtherPaymentRow
                key={o.id}
                id={o.id}
                title={o.payer}
                detail={`${o.kind === "clase_suelta" ? "Clase suelta" : "Otro"} · ${shortDate(o.paid_on)} · ${METHOD_LABEL[o.method]}${o.note ? ` · ${o.note}` : ""}`}
                amount={money(o.amount)}
              />
            ))}
          </Card>
        )}
      </section>
    </>
  );
}
