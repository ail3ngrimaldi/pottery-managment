"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { informTransfer, type InformState } from "./actions";
import { Field, Notice, buttonClass, inputClass } from "@/components/ui";
import { money } from "@/lib/format";

/** Achica fotos/capturas en el navegador antes de subirlas (JPEG, máx. 1600 px). */
async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 350_000) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.8));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function InformForm({
  studentId,
  monthKey,
  amount,
  cta = "Ya transferí · subir comprobante",
}: {
  studentId: string;
  monthKey: string;
  amount: number;
  cta?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState<InformState, FormData>(informTransfer, {});

  if (state.ok)
    return (
      <Notice tone="ok">
        ¡Listo! Recibimos tu comprobante. El taller lo va a verificar y vas a ver el pago confirmado acá.
      </Notice>
    );

  if (!open)
    return (
      <button className={buttonClass("primary", "md", "w-full")} onClick={() => setOpen(true)}>
        {cta}
      </button>
    );

  return (
    <form
      className="space-y-4 rounded-xl bg-paper-2 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const f = fd.get("receipt");
        if (f instanceof File && f.size > 0) {
          setBusy(true);
          fd.set("receipt", await compressImage(f));
          setBusy(false);
        }
        startTransition(() => action(fd));
      }}
    >
      <input type="hidden" name="studentId" value={studentId} />
      <input type="hidden" name="month" value={monthKey} />
      <Field label="Comprobante" hint="Captura de pantalla, foto o PDF">
        <input
          ref={fileRef}
          type="file"
          name="receipt"
          accept="image/*,application/pdf"
          className="sr-only"
          required
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-20 w-full items-center justify-center rounded-xl border border-dashed border-ink-3 bg-paper text-sm text-ink-2 hover:border-ink"
        >
          {fileName ? <span className="truncate px-4 text-ink">📎 {fileName}</span> : "Tocá para elegir el archivo"}
        </button>
      </Field>
      <Field label="Monto transferido" hint={`La cuota es de ${money(amount)}`}>
        <input name="amount" inputMode="numeric" defaultValue={amount} className={inputClass} required />
      </Field>
      <Field label="Comentario (opcional)">
        <input name="note" className={inputClass} placeholder="Ej: transferí desde la cuenta de mi pareja" />
      </Field>
      {state.error && <Notice tone="bad">{state.error}</Notice>}
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <button type="button" className={buttonClass("ghost")} onClick={() => setOpen(false)}>
          Cancelar
        </button>
        <button type="submit" disabled={busy || pending} className={buttonClass("primary")}>
          {busy ? "Preparando…" : pending ? "Enviando…" : "Enviar comprobante"}
        </button>
      </div>
    </form>
  );
}
