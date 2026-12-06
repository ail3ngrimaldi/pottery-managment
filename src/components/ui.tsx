import type { ReactNode } from "react";

export function cx(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(" ");
}

/** Logo: "kirkira." en serif con "taller" chiquito arriba, como el del taller */
export function Wordmark({ className, taller = true, size }: { className?: string; taller?: boolean; size?: number }) {
  return (
    <span
      className={cx("relative inline-block font-serif leading-none tracking-[0.01em]", !size && "text-[24px]", className)}
      style={size ? { fontSize: size } : undefined}
      aria-label="kirkira taller"
    >
      {taller && (
        <span aria-hidden className="absolute -top-[0.42em] right-[0.32em] font-display text-[0.24em] font-medium uppercase tracking-[0.25em]">
          taller
        </span>
      )}
      kirkira.
    </span>
  );
}

/** El logo dentro del círculo negro (como el avatar de Instagram) */
export function LogoBadge({ size = 128 }: { size?: number }) {
  return (
    <span
      className="inline-grid place-items-center rounded-full bg-charcoal text-[#f3f1ec]"
      style={{ width: size, height: size }}
    >
      <Wordmark size={Math.round(size * 0.21)} />
    </span>
  );
}

export const btn = {
  base: "inline-flex items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none select-none",
  size: "h-10 px-4",
  sm: "h-8 px-3 text-[13px]",
  primary: "bg-ink text-paper hover:bg-ink/85",
  secondary: "border border-line-2 bg-paper text-ink hover:bg-paper-2",
  ghost: "text-ink-2 hover:text-ink hover:bg-paper-2",
  danger: "border border-bad/30 text-bad hover:bg-bad-bg",
};

export function buttonClass(
  variant: "primary" | "secondary" | "ghost" | "danger" = "primary",
  size: "md" | "sm" = "md",
  extra?: string,
) {
  return cx(btn.base, size === "sm" ? btn.sm : btn.size, btn[variant], extra);
}

export const inputBase =
  "h-11 rounded-xl border border-line-2 bg-paper px-3 text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-ink/80 focus:border-transparent";
export const inputClass = "w-full " + inputBase;

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12px] text-ink-3">{hint}</span>}
    </label>
  );
}

export function Card({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <div id={id} className={cx("rounded-2xl border border-line bg-paper", className)}>
      {children}
    </div>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("eyebrow", className)}>{children}</div>;
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <h1 className="title-wide text-[22px] leading-tight sm:text-[26px]">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export type PayState = "pagado" | "verificar" | "debe" | "vencido";

const CHIP: Record<PayState, { label: string; cls: string; icon: string }> = {
  pagado: { label: "Pagó", cls: "bg-ok-bg text-ok", icon: "✓" },
  verificar: { label: "Por verificar", cls: "bg-warn-bg text-warn", icon: "◷" },
  debe: { label: "Debe", cls: "bg-paper-2 text-ink-2", icon: "○" },
  vencido: { label: "Debe · vencida", cls: "bg-bad-bg text-bad", icon: "!" },
};

export function StatusChip({ state, label }: { state: PayState; label?: string }) {
  const c = CHIP[state];
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium", c.cls)}>
      <span aria-hidden className="text-[11px] leading-none">{c.icon}</span>
      {label ?? c.label}
    </span>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "ok" | "bad"; children: ReactNode }) {
  const cls = tone === "ok" ? "bg-ok-bg text-ok" : tone === "bad" ? "bg-bad-bg text-bad" : "bg-paper-2 text-ink-2";
  return <div className={cx("rounded-xl px-4 py-3 text-sm", cls)}>{children}</div>;
}

/** Disponibilidad de un turno: verde con 5 lugares o más, naranja con 1 a 4, rojo si está completo. */
export type Avail = "verde" | "naranja" | "rojo";
export function availability(free: number): Avail {
  return free <= 0 ? "rojo" : free <= 4 ? "naranja" : "verde";
}
/** Fondo + borde + color de texto del recuadro del turno */
export const AVAIL_BOX: Record<Avail, string> = {
  verde: "bg-av-green-bg border-av-green-line",
  naranja: "bg-av-orange-bg border-av-orange-line",
  rojo: "bg-av-red-bg border-av-red-line",
};
export const AVAIL_TEXT: Record<Avail, string> = {
  verde: "text-av-green-ink",
  naranja: "text-av-orange-ink",
  rojo: "text-av-red-ink",
};
export function freeLabel(free: number, short = false): string {
  if (free <= 0) return short ? "Lleno" : "Completo";
  if (free === 1) return short ? "1 libre" : "Queda 1 lugar";
  return short ? `${free} libres` : `${free} lugares libres`;
}

export function AvailLegend({ className }: { className?: string }) {
  const items: [Avail, string][] = [
    ["verde", "5 lugares o más"],
    ["naranja", "de 1 a 4 lugares"],
    ["rojo", "completo"],
  ];
  return (
    <div className={cx("flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-3", className)}>
      {items.map(([a, label]) => (
        <span key={a} className="inline-flex items-center gap-1.5">
          <span className={cx("h-3 w-3 rounded-[4px] border", AVAIL_BOX[a])} /> {label}
        </span>
      ))}
    </div>
  );
}
