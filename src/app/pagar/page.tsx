import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { getAccount } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { cuotaAmount, isLate } from "@/lib/fees";
import { currentMonthKey, monthLabel, shiftMonth, todayAR } from "@/lib/dates";
import { Wordmark } from "@/components/brand";
import { QuickPay, type PayCard } from "./quick-pay";

export const metadata: Metadata = { title: "Ya pagué" };

/**
 * Página corta para el sticker NFC / QR del taller: la alumna apoya el celular y avisa que pagó en un toque.
 */
export default async function PagarPage() {
  const acc = await getAccount();
  if (!acc) redirect("/ingresar?next=/pagar");
  if (acc.role === "admin") redirect("/admin/pagos");

  const s = await getSettings();
  const today = todayAR();
  const cur = currentMonthKey();
  const prev = shiftMonth(cur, -1);
  const students = await sql<{
    id: string; name: string; price: number | null; joined_on: string;
    cur_status: string | null; prev_status: string | null; prev_any: boolean;
  }[]>`
    select s.id, s.name, p.price, to_char(s.joined_on, 'YYYY-MM-DD') as joined_on,
      (select status from payments where student_id = s.id and kind = 'cuota' and period = ${cur + "-01"} and status <> 'rechazado' limit 1) as cur_status,
      (select status from payments where student_id = s.id and kind = 'cuota' and period = ${prev + "-01"} and status <> 'rechazado' limit 1) as prev_status,
      exists (select 1 from payments where student_id = s.id and kind = 'cuota' and period < ${prev + "-01"} and status = 'confirmado') as prev_any
    from students s left join plans p on p.id = s.plan_id
    where s.account_id = ${acc.id} and s.active order by s.name`;

  const cards: PayCard[] = [];
  for (const st of students) {
    // Si debe el mes anterior, primero ese (igual que en el inicio)
    const owesPrev = !st.prev_status && st.prev_any;
    const month = owesPrev ? prev : cur;
    const status = owesPrev ? null : st.cur_status;
    const late = isLate(month, s.vencimientoDia, today);
    cards.push({
      studentId: st.id,
      name: st.name,
      monthKey: month,
      monthName: monthLabel(month, false),
      amount: cuotaAmount(st.price ?? 0, late, s.recargoPorcentaje),
      late,
      status: status as PayCard["status"],
    });
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-charcoal text-on-brand">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between px-5">
          <Link href="/" className="text-sm text-on-brand/75 hover:text-on-brand">
            ← Inicio
          </Link>
          <Wordmark size={22} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 space-y-5 px-5 py-8">
        <h1 className="title-wide text-[22px] leading-tight">Ya pagué</h1>
        {cards.length === 0 ? (
          <p className="text-sm text-ink-3">No hay alumnas asociadas a tu cuenta.</p>
        ) : (
          <QuickPay cards={cards} recargo={s.recargoPorcentaje} />
        )}
        <p className="text-center text-[12px] text-ink-3">
          El taller confirma el pago cuando lo ve en la cuenta. Si querés, podés{" "}
          <Link href="/" className="underline underline-offset-2">
            subir el comprobante desde el inicio
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
