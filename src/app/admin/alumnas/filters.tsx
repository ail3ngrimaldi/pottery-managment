"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { cx, inputBase } from "@/components/ui";

export function StudentFilters({ cat, q, showInactive }: { cat: string; q: string; showInactive: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [text, setText] = useState(q);

  const go = (patch: Record<string, string>) => {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    router.replace(`/admin/alumnas${p.size ? `?${p}` : ""}`);
  };

  useEffect(() => {
    if (text === q) return;
    const t = setTimeout(() => go({ q: text }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <div className="mb-3 flex flex-wrap gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Buscar por nombre o teléfono…"
        className={cx(inputBase, "!h-10 min-w-0 flex-1 text-sm sm:max-w-xs")}
        aria-label="Buscar"
      />
      <select value={cat} onChange={(e) => go({ grupo: e.target.value })} className={cx(inputBase, "!h-10 pr-8 text-sm")} aria-label="Grupo">
        <option value="">Todos los grupos</option>
        <option value="adultos">Adultos</option>
        <option value="adolescentes">Adolescentes</option>
        <option value="ninos">Niños</option>
      </select>
      <label className="flex h-10 items-center gap-2 rounded-xl border border-line-2 px-3 text-sm text-ink-2">
        <input type="checkbox" checked={showInactive} onChange={(e) => go({ bajas: e.target.checked ? "1" : "" })} className="accent-black" />
        Ver bajas
      </label>
    </div>
  );
}
