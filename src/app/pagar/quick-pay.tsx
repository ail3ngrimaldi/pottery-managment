"use client";

import { useState, useTransition } from "react";
import { Notice, buttonClass } from "@/components/ui";
import { money } from "@/lib/format";
import { quickPay } from "./actions";

export type PayCard = {
  studentId: string;
  name: string;
  monthKey: string;
  monthName: string;
  amount: number;
  late: boolean;
  status: "informado" | "confirmado" | null;
};

export function QuickPay({ cards, recargo }: { cards: PayCard[]; recargo: number }) {
  return (
    <div className="space-y-4">
      {cards.map((c) => (
        <Card key={c.studentId} c={c} multi={cards.length > 1} recargo={recargo} />
      ))}
    </div>
  );
}

function Card({ c, multi, recargo }: { c: PayCard; multi: boolean; recargo: number }) {
  const [done, setDone] = useState<"transferencia" | "efectivo" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const send = (method: "transferencia" | "efectivo") =>
    start(async () => {
      const r = await quickPay(c.studentId, c.monthKey, method);
      if (r.ok) setDone(method);
      else setError(r.error ?? "No se pudo.");
    });

  const title = multi ? `${c.name} · cuota de ${c.monthName}` : `Cuota de ${c.monthName}`;

  if (c.status === "confirmado")
    return (
      <div className="rounded-2xl bg-ok-bg p-5 text-ok">
        <div className="font-medium">{title}</div>
        <div className="text-sm">Ya está pagada ✓</div>
      </div>
    );
  if (c.status === "informado" || done)
    return (
      <div className="rounded-2xl bg-ok-bg p-6 text-center text-ok">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-ok text-2xl text-white">✓</div>
        <div className="font-display text-xl">¡Gracias!</div>
        <div className="mt-1 text-sm">
          {title}: {done ? `avisaste que pagaste ${done === "efectivo" ? "en efectivo" : "por transferencia"}` : "ya estaba informada"}. El
          taller lo confirma en breve.
        </div>
      </div>
    );

  return (
    <div className="space-y-4 rounded-2xl border border-line bg-paper p-5">
      <div className="flex items-baseline justify-between gap-3">
        <div className="font-medium">{title}</div>
        <div className="font-display text-2xl">{money(c.amount)}</div>
      </div>
      {c.late && recargo > 0 && <p className="-mt-3 text-[13px] text-bad">Incluye {recargo}% de recargo por pago fuera de término.</p>}
      {error && <Notice tone="bad">{error}</Notice>}
      <button disabled={pending} onClick={() => send("transferencia")} className={buttonClass("primary", "md", "h-14 w-full text-base")}>
        {pending ? "Avisando…" : "Ya transferí"}
      </button>
      <button disabled={pending} onClick={() => send("efectivo")} className={buttonClass("secondary", "md", "w-full")}>
        Pagué en efectivo
      </button>
    </div>
  );
}
