"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const ITEMS = [
  { href: "/admin/pagos", label: "Pagos", icon: "M4 7h16v10H4zM4 10h16M8 14h3" },
  { href: "/admin/clases", label: "Clases", icon: "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4M8 14h2M14 14h2M8 17h2" },
  { href: "/admin/alumnas", label: "Alumnas", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" },
  { href: "/admin/turnos", label: "Turnos", icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" },
  { href: "/admin/estadisticas", label: "Números", icon: "M5 20V10M12 20V4M19 20v-7" },
  { href: "/admin/ajustes", label: "Ajustes", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function useActive() {
  const path = usePathname();
  return (href: string) => path === href || path.startsWith(href + "/");
}

export function AdminNav() {
  const active = useActive();
  return (
      <nav className="hidden items-center gap-1 md:flex">
        {ITEMS.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            className={cx(
              "rounded-full px-3.5 py-1.5 font-display text-[13px] uppercase tracking-[0.14em] transition-colors",
              active(it.href) ? "bg-[#f3f1ec] text-ink" : "text-white/65 hover:bg-white/10 hover:text-white",
            )}
          >
            {it.label}
          </Link>
        ))}
      </nav>
  );
}

/** Barra inferior para celular (fuera del header: el backdrop-blur rompe position:fixed). */
export function AdminTabBar() {
  const active = useActive();
  return (
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-6">
          {ITEMS.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              className={cx("flex flex-col items-center gap-0.5 py-2 text-[10.5px]", active(it.href) ? "text-ink" : "text-ink-3")}
            >
              <Icon d={it.icon} />
              {it.label}
            </Link>
          ))}
        </div>
      </nav>
  );
}
