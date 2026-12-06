import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { LogoBadge } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <LogoBadge size={96} />
      <h1 className="title-wide mt-8 text-[22px]">No encontramos esta página</h1>
      <p className="mt-2 text-sm text-ink-2">Puede que el link esté incompleto o que ya no exista.</p>
      <Link href="/" className={buttonClass("primary", "md", "mt-6")}>
        Ir al inicio
      </Link>
    </main>
  );
}
