import type { Metadata } from "next";
import QRCode from "qrcode";
import { appUrl } from "@/lib/auth";
import { LogoBadge } from "@/components/brand";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Cartel para pagar" };

/** Cartel imprimible para pegar en el taller junto al sticker NFC. */
export default async function CartelPage() {
  const url = `${await appUrl()}/pagar`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 0, color: { dark: "#151515", light: "#00000000" } });
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-ink-2">Imprimilo en A4 o A5 y pegá el sticker NFC en el recuadro.</p>
        <PrintButton />
      </div>
      <div className="rounded-3xl border border-line bg-paper p-10 text-center print:border-0 print:p-0">
        <LogoBadge size={110} />
        <h1 className="title-wide mt-8 text-[30px] leading-tight">¿Ya pagaste?</h1>
        <p className="mt-3 text-lg text-ink-2">Avisanos en un toque</p>
        <div className="mt-8 grid grid-cols-2 items-center gap-6">
          <div>
            <div className="mx-auto grid aspect-square w-full max-w-[190px] place-items-center rounded-2xl border-2 border-dashed border-line-2 text-[13px] text-ink-3">
              sticker NFC
            </div>
            <p className="mt-3 text-sm">Apoyá tu celu acá</p>
          </div>
          <div>
            <div className="mx-auto w-full max-w-[190px]" dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="mt-3 text-sm">o escaneá el código</p>
          </div>
        </div>
        <p className="mt-8 font-mono text-[12px] text-ink-3">{url.replace(/^https?:\/\//, "")}</p>
      </div>
    </div>
  );
}
