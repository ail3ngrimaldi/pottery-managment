import type { Metadata } from "next";
import { sql } from "@/lib/db";
import { getMethodTotals } from "@/lib/data";
import { MONTHS, capitalize, currentMonthKey, monthLabel, shiftMonth } from "@/lib/dates";
import { money } from "@/lib/format";
import { Card, PageTitle } from "@/components/ui";
import { SplitBar, Swatch } from "@/components/charts";
import { MonthlyChart, type MonthPoint } from "@/components/monthly-chart";

export const metadata: Metadata = { title: "Números" };

export default async function StatsPage() {
  const cur = currentMonthKey();
  const from = shiftMonth(cur, -5);
  const totals = await getMethodTotals(`${from}-01`, `${cur}-01`);
  const lateRows = await sql<{ month: string; late: number; total: number }[]>`
    select to_char(period, 'YYYY-MM') as month, count(*) filter (where late_fee)::int as late, count(*)::int as total
    from payments where kind = 'cuota' and status = 'confirmado' and period between ${`${from}-01`} and ${`${cur}-01`}
    group by 1`;

  const months: MonthPoint[] = Array.from({ length: 6 }, (_, i) => {
    const key = shiftMonth(from, i);
    const t = totals.find((x) => x.month === key && x.method === "transferencia");
    const c = totals.find((x) => x.month === key && x.method === "efectivo");
    return {
      key,
      label: MONTHS[Number(key.slice(5)) - 1].slice(0, 3),
      longLabel: monthLabel(key),
      transfer: t?.total ?? 0,
      cash: c?.total ?? 0,
      transferN: t?.count ?? 0,
      cashN: c?.count ?? 0,
    };
  });
  const now = months[months.length - 1];
  const sum = months.reduce(
    (a, m) => ({ t: a.t + m.transfer, c: a.c + m.cash, tn: a.tn + m.transferN, cn: a.cn + m.cashN }),
    { t: 0, c: 0, tn: 0, cn: 0 },
  );
  const pctT = (t: number, c: number) => (t + c ? Math.round((t / (t + c)) * 100) : 0);

  return (
    <>
      <PageTitle title="Números" />
      <p className="-mt-4 mb-6 text-sm text-ink-3">
        Solo pagos confirmados. Las cuotas cuentan en el mes al que corresponden; las clases sueltas, en el mes en que se
        cobraron.
      </p>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="eyebrow">{capitalize(monthLabel(cur))} · por monto</div>
          <div className="mb-4 mt-2 font-display text-[40px] font-light leading-none">
            {pctT(now.transfer, now.cash)}%
            <span className="ml-2 text-base text-ink-3">por transferencia</span>
          </div>
          <SplitBar transfer={now.transfer} cash={now.cash} />
          <div className="mt-5 border-t border-line pt-4 text-sm text-ink-2">
            Por cantidad de pagos: {pctT(now.transferN, now.cashN)}% transferencia ({now.transferN}) ·{" "}
            {100 - pctT(now.transferN, now.cashN)}% efectivo ({now.cashN})
          </div>
        </Card>
        <Card className="p-5">
          <div className="eyebrow">Últimos 6 meses · por monto</div>
          <div className="mb-4 mt-2 font-display text-[40px] font-light leading-none">
            {pctT(sum.t, sum.c)}%<span className="ml-2 text-base text-ink-3">por transferencia</span>
          </div>
          <SplitBar transfer={sum.t} cash={sum.c} />
          <div className="mt-5 border-t border-line pt-4 text-sm text-ink-2">
            Total cobrado: <span className="font-medium text-ink">{money(sum.t + sum.c)}</span> en {sum.tn + sum.cn} pagos
          </div>
        </Card>
      </div>

      <Card className="mb-6 p-5">
        <h2 className="mb-4 font-display text-xl">Cobrado por mes</h2>
        <MonthlyChart data={months} />
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-sm">
          <thead className="text-left text-[12px] text-ink-3">
            <tr className="border-b border-line">
              <th className="px-4 py-3 font-normal">Mes</th>
              <th className="px-4 py-3 font-normal">
                <span className="inline-flex items-center gap-1.5">
                  <Swatch kind="transfer" /> Transferencia
                </span>
              </th>
              <th className="px-4 py-3 font-normal">
                <span className="inline-flex items-center gap-1.5">
                  <Swatch kind="cash" /> Efectivo
                </span>
              </th>
              <th className="px-4 py-3 text-right font-normal">Total</th>
              <th className="px-4 py-3 text-right font-normal">% transf.</th>
              <th className="px-4 py-3 text-right font-normal">Cuotas con recargo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {[...months].reverse().map((m) => {
              const l = lateRows.find((x) => x.month === m.key);
              return (
                <tr key={m.key}>
                  <td className="px-4 py-3 capitalize">{m.longLabel}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {money(m.transfer)} <span className="text-ink-3">· {m.transferN}</span>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {money(m.cash)} <span className="text-ink-3">· {m.cashN}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{money(m.transfer + m.cash)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{pctT(m.transfer, m.cash)}%</td>
                  <td className="px-4 py-3 text-right tabular-nums text-ink-2">
                    {l ? `${l.late} de ${l.total}` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}
