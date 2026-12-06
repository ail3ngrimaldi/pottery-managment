"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Brand } from "@/lib/brand";
import { cx } from "./ui";

const BrandContext = createContext<Brand>({
  nombre: "Mi taller",
  marcaTexto: "Mi taller",
  sobretexto: "",
  bajada: "",
  color: "#161616",
  onColor: "#f3f1ec",
  logoUrl: null,
  iconUrl: "/marca/icono",
});

export function BrandProvider({ brand, children }: { brand: Brand; children: ReactNode }) {
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

export function useBrand(): Brand {
  return useContext(BrandContext);
}

/** Logo del taller: la imagen subida o el nombre en serif con un texto chiquito arriba */
export function Wordmark({ className, size }: { className?: string; size?: number }) {
  const b = useBrand();
  const px = size ?? 24;
  if (b.logoUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={b.logoUrl} alt={b.nombre} className={cx("inline-block w-auto object-contain", className)} style={{ height: px * 1.4 }} />;
  return (
    <span
      className={cx("relative inline-block whitespace-nowrap font-serif leading-none tracking-[0.01em]", className)}
      style={{ fontSize: px }}
      aria-label={b.nombre}
    >
      {b.sobretexto && (
        <span aria-hidden className="absolute -top-[0.42em] right-[0.32em] font-display text-[0.24em] font-medium uppercase tracking-[0.25em]">
          {b.sobretexto}
        </span>
      )}
      {b.marcaTexto}
    </span>
  );
}

/** El logo dentro del círculo de color (como el avatar de Instagram) */
export function LogoBadge({ size = 128 }: { size?: number }) {
  const b = useBrand();
  const len = b.marcaTexto.length;
  // Achica el texto si el nombre es largo, para que entre en el círculo
  const textSize = Math.round(size * (len <= 9 ? 0.21 : Math.max(0.1, 1.75 / len)));
  return (
    <span
      className="inline-grid place-items-center overflow-hidden rounded-full bg-charcoal text-on-brand"
      style={{ width: size, height: size }}
    >
      {b.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.logoUrl} alt={b.nombre} className="h-[70%] w-[70%] object-contain" />
      ) : (
        <Wordmark size={textSize} />
      )}
    </span>
  );
}
