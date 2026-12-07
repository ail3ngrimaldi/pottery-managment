"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Brand, LogoFit } from "@/lib/brand";
import { cx } from "./ui";

const BrandContext = createContext<Brand>({
  nombre: "Mi taller",
  marcaTexto: "Mi taller",
  sobretexto: "",
  bajada: "",
  color: "#161616",
  onColor: "#f3f1ec",
  logoUrl: null,
  logoFit: { zoom: 70, x: 0, y: 0 },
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

/** Logo subido dentro del círculo, con el encuadre elegido en Ajustes */
export function CircleLogo({ src, fit, alt = "" }: { src: string; fit: LogoFit; alt?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      draggable={false}
      className="pointer-events-none absolute max-w-none -translate-x-1/2 -translate-y-1/2 select-none object-contain"
      style={{ width: `${fit.zoom}%`, height: `${fit.zoom}%`, left: `${50 + fit.x}%`, top: `${50 + fit.y}%` }}
    />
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
      className="relative inline-grid place-items-center overflow-hidden rounded-full bg-charcoal text-on-brand"
      style={{ width: size, height: size }}
    >
      {b.logoUrl ? (
        <CircleLogo src={b.logoUrl} fit={b.logoFit} alt={b.nombre} />
      ) : (
        <Wordmark size={textSize} />
      )}
    </span>
  );
}
