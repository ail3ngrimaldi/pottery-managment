import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { CopyButton } from "@/components/client";

export function PayLink({ url }: { url: string }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
        <span className="min-w-0 truncate font-mono text-[13px]">{url}</span>
        <CopyButton text={url} />
      </div>
      <ol className="list-decimal space-y-1 pl-5 text-ink-2">
        <li>Comprá stickers NFC (tipo NTAG213 o NTAG215).</li>
        <li>Con la app gratuita “NFC Tools”: Escribir › Agregar registro › URL › pegá este link › Escribir.</li>
        <li>En la misma app, usá la opción para bloquear la etiqueta, así nadie la puede reescribir.</li>
        <li>Imprimí el cartel con el QR y pegá el sticker encima.</li>
      </ol>
      <Link href="/admin/cartel" className={buttonClass("secondary", "sm")}>
        Ver cartel para imprimir
      </Link>
    </div>
  );
}
