"use client";

import { useEffect } from "react";
import { buttonClass } from "@/components/ui";
import { LogoBadge } from "@/components/brand";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <LogoBadge size={96} />
      <h1 className="title-wide mt-8 text-[22px]">Algo salió mal</h1>
      <p className="mt-2 text-sm text-ink-2">Probá de nuevo en unos segundos. Si sigue pasando, avisale al taller.</p>
      <button onClick={reset} className={buttonClass("primary", "md", "mt-6")}>
        Reintentar
      </button>
      {error.digest && <p className="mt-6 font-mono text-[11px] text-ink-3">código: {error.digest}</p>}
    </main>
  );
}
