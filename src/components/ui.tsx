import type { ReactNode } from "react";

export function cx(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(" ");
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx("font-display text-[26px] leading-none tracking-[-0.02em]", className)}>
      kirkira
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

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-2xl border border-line bg-paper", className)}>{children}</div>;
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <h1 className="font-display text-[30px] leading-tight tracking-[-0.01em]">{title}</h1>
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
