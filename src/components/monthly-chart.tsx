"use client";

import { useState } from "react";
import { money } from "@/lib/format";
import { Swatch } from "./charts";

export type MonthPoint = {
  key: string;
  label: string; // "dic"
  longLabel: string; // "diciembre 2026"
  transfer: number;
  cash: number;
  transferN: number;
  cashN: number;
};

/** Barras apiladas por mes: transferencia (abajo) + efectivo (arriba), con tooltip. */
export function MonthlyChart({ data }: { data: MonthPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.transfer + d.cash));
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const H = 220;

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">
        <span className="inline-flex items-center gap-1.5">
          <Swatch kind="transfer" /> Transferencia
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Swatch kind="cash" /> Efectivo
        </span>
      </div>
      <div className="relative flex gap-2" style={{ height: H + 28 }}>
        {/* eje y */}
        <div className="relative w-12 shrink-0 text-right text-[11px] text-ink-3" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: (t / top) * H }}>
              {short(t)}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {ticks.map((t) => (
            <div
              key={t}
              className={t === 0 ? "absolute inset-x-0 border-t border-ink-3/60" : "absolute inset-x-0 border-t border-line"}
              style={{ bottom: (t / top) * H + 28 }}
            />
          ))}
          <div className="absolute inset-x-0 top-0 flex items-end justify-around" style={{ height: H }}>
            {data.map((d, i) => {
              const ht = (d.transfer / top) * H;
              const hc = (d.cash / top) * H;
              return (
                <button
                  key={d.key}
                  type="button"
                  className="group relative flex h-full flex-1 flex-col items-center justify-end outline-none"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={() => setHover(hover === i ? null : i)}
                  aria-label={`${d.longLabel}: transferencia ${money(d.transfer)}, efectivo ${money(d.cash)}`}
                >
                  <div className={`flex w-[min(44px,60%)] flex-col gap-[2px] transition-opacity ${hover !== null && hover !== i ? "opacity-50" : ""}`}>
                    {d.cash > 0 && <div className="rounded-t-[4px] bg-cash" style={{ height: Math.max(hc - 1, 1) }} />}
                    {d.transfer > 0 && (
                      <div className={`bg-transfer ${d.cash > 0 ? "" : "rounded-t-[4px]"}`} style={{ height: Math.max(ht - 1, 1) }} />
                    )}
                  </div>
                  {hover === i && (
                    <div className="pointer-events-none absolute bottom-full z-10 mb-2 w-max min-w-44 rounded-xl border border-line bg-paper p-3 text-left text-[13px] shadow-lg">
                      <div className="mb-1.5 font-medium capitalize">{d.longLabel}</div>
                      <Row kind="transfer" label="Transferencia" v={d.transfer} n={d.transferN} total={d.transfer + d.cash} />
                      <Row kind="cash" label="Efectivo" v={d.cash} n={d.cashN} total={d.transfer + d.cash} />
                      <div className="mt-1.5 flex justify-between border-t border-line pt-1.5 text-ink-2">
                        <span>Total</span>
                        <span className="font-medium text-ink">{money(d.transfer + d.cash)}</span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex justify-around text-[12px] text-ink-3">
            {data.map((d) => (
              <span key={d.key} className="flex-1 text-center">
                {d.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ kind, label, v, n, total }: { kind: "transfer" | "cash"; label: string; v: number; n: number; total: number }) {
  return (
    <div className="flex items-center justify-between gap-4 py-0.5">
      <span className="inline-flex items-center gap-1.5 text-ink-2">
        <Swatch kind={kind} /> {label}
      </span>
      <span>
        {money(v)} <span className="text-ink-3">· {total ? Math.round((v / total) * 100) : 0}% · {n}</span>
      </span>
    </div>
  );
}

function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

function short(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })}M`;
  if (n >= 1000) return `$${Math.round(n / 1000)}k`;
  return `$${n}`;
}
