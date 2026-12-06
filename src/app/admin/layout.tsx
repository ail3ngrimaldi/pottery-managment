import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../ingresar/actions";
import { Wordmark } from "@/components/ui";
import { AdminNav, AdminTabBar } from "./nav";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const acc = await requireAdmin();
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 bg-charcoal text-[#f3f1ec] print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/admin/pagos" className="flex items-baseline gap-2">
            <Wordmark size={24} />
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-white/45 sm:inline">admin</span>
          </Link>
          <AdminNav />
          <form action={logout} className="flex items-center gap-3">
            <span className="hidden text-sm text-white/50 lg:inline">{acc.name}</span>
            <Link href="/admin/ayuda" className="text-sm text-white/75 hover:text-white hover:underline" aria-label="Guía rápida">
              Ayuda
            </Link>
            <button className="text-sm text-white/75 underline-offset-2 hover:text-white hover:underline">Salir</button>
          </form>
        </div>
      </header>
      <AdminTabBar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-12">{children}</main>
    </div>
  );
}
