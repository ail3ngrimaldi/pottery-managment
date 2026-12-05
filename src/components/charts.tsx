import { money } from "@/lib/format";
import { cx } from "./ui";

function pct(part: number, total: number) {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function Swatch({ kind }: { kind: "transfer" | "cash" }) {
  return (
    <span
      aria-hidden
      className={cx("inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]", kind === "transfer" ? "bg-transfer" : "bg-cash")}
    />
  );
}

/**
 * Reparto transferencia / efectivo de un total.
 * compact: barra fina + leyenda con porcentajes (para tarjetas).
 * normal: barra alta con el porcentaje impreso en cada bloque.
 */
export function SplitBar({
  transfer,
  cash,
  compact = false,
  unit = "money",
}: {
  transfer: number;
  cash: number;
  compact?: boolean;
  unit?: "money" | "count";
}) {
  const total = transfer + cash;
  const pt = pct(transfer, total);
  const pc = total > 0 ? 100 - pt : 0;
  const fmt = (n: number) => (unit === "money" ? money(n) : `${n} pago${n === 1 ? "" : "s"}`);
  const label = `Transferencia ${pt}% (${fmt(transfer)}), efectivo ${pc}% (${fmt(cash)})`;

  if (total === 0) {
    return <div className={cx("rounded-full bg-paper-2", compact ? "h-1.5" : "h-10")} aria-label="Sin pagos todavía" />;
  }

  return (
    <div role="img" aria-label={label}>
      <div className={cx("flex gap-[2px]", compact ? "h-1.5" : "h-10")}>
        {transfer > 0 && (
          <div
            className={cx("flex items-center bg-transfer text-white", compact ? "rounded-[3px]" : "rounded-[4px] px-3")}
            style={{ width: `${(transfer / total) * 100}%` }}
            title={`Transferencia: ${fmt(transfer)} (${pt}%)`}
          >
            {!compact && pt >= 12 && <span className="text-sm font-medium">{pt}%</span>}
          </div>
        )}
        {cash > 0 && (
          <div
            className={cx("flex items-center bg-cash text-white", compact ? "rounded-[3px]" : "rounded-[4px] px-3")}
            style={{ width: `${(cash / total) * 100}%` }}
            title={`Efectivo: ${fmt(cash)} (${pc}%)`}
          >
            {!compact && pc >= 12 && <span className="text-sm font-medium">{pc}%</span>}
          </div>
        )}
      </div>
      <div className={cx("flex flex-wrap gap-x-4 gap-y-1 text-ink-2", compact ? "mt-2 text-[12px]" : "mt-3 text-sm")}>
        <span className="inline-flex items-center gap-1.5">
          <Swatch kind="transfer" /> Transferencia {pt}%
          {!compact && <span className="text-ink-3">· {fmt(transfer)}</span>}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Swatch kind="cash" /> Efectivo {pc}%
          {!compact && <span className="text-ink-3">· {fmt(cash)}</span>}
        </span>
      </div>
    </div>
  );
}
