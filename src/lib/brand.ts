import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { sql } from "./db";
import { isPublicDemo } from "./demo-mode";

/** Marca del taller: lo que cambia de una instalación a otra */
export type Brand = {
  /** "Kirkira": para mensajes y títulos */
  nombre: string;
  /** cómo se escribe el logo de texto: "kirkira." */
  marcaTexto: string;
  /** texto chiquito arriba del logo: "taller" */
  sobretexto: string;
  /** frase debajo del logo en la pantalla de ingreso */
  bajada: string;
  /** color de los encabezados y del círculo del logo */
  color: string;
  /** color del texto sobre `color` (claro u oscuro, según contraste) */
  onColor: string;
  /** dirección del logo subido (con versión para el caché), o null si se usa el de texto */
  logoUrl: string | null;
  /** encuadre del logo dentro del círculo: tamaño (%) y corrimiento (% del círculo) */
  logoFit: LogoFit;
  /** ícono de la app (pestaña, pantalla de inicio) */
  iconUrl: string;
};

export const DEFAULT_COLOR = "#161616";

export type LogoFit = { zoom: number; x: number; y: number };
export const DEFAULT_FIT: LogoFit = { zoom: 70, x: 0, y: 0 };

/** Lee "zoom,x,y" guardado en la configuración, con límites */
export function parseFit(raw: string | undefined): LogoFit {
  if (!raw) return DEFAULT_FIT;
  const [z, x, y] = raw.split(",").map((v) => (v.trim() === "" ? NaN : Number(v)));
  const clamp = (n: number, lo: number, hi: number, d: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d);
  return { zoom: clamp(z, 20, 250, DEFAULT_FIT.zoom), x: clamp(x, -50, 50, 0), y: clamp(y, -50, 50, 0) };
}

/** Texto claro u oscuro según qué contrasta mejor con el color */
export function onColorFor(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#f3f1ec";
  const n = parseInt(m[1], 16);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  // contraste contra crema (#f3f1ec, L≈0.88) vs. tinta (#151515, L≈0.008)
  return (0.88 + 0.05) / (L + 0.05) >= (L + 0.05) / (0.008 + 0.05) ? "#f3f1ec" : "#151515";
}

/** Marca fija de la demo pública: genérica, sin logo subido (no depende de lo que haya en la base) */
const DEMO_BRAND = { nombre: "Mi Taller", marcaTexto: "mi taller.", sobretexto: "", bajada: "taller de arte", color: "#5b3a29" };

export const getBrand = cache(async (): Promise<Brand> => {
  // La marca se lee en cada pedido (no se congela en el build)
  await connection();
  if (isPublicDemo()) {
    const d = DEMO_BRAND;
    return {
      ...d,
      onColor: onColorFor(d.color),
      logoUrl: null,
      logoFit: DEFAULT_FIT,
      iconUrl: `/marca/icono?c=${d.color.slice(1)}&l=${initial(d.marcaTexto)}`,
    };
  }
  let m = new Map<string, string>();
  let logo: { v: string } | undefined;
  try {
    const [rows, logos] = await Promise.all([
      sql<{ key: string; value: string }[]>`
        select key, value from settings
        where key in ('taller_nombre', 'marca_texto', 'marca_sobretexto', 'taller_bajada', 'color_marca', 'logo_encuadre')`,
      sql<{ v: string }[]>`select extract(epoch from updated_at)::bigint::text as v from assets where key = 'logo'`,
    ]);
    m = new Map(rows.map((r) => [r.key, r.value]));
    logo = logos[0];
  } catch {
    // sin base (por ejemplo, mal configurada): se muestra la marca genérica
  }
  const nombre = m.get("taller_nombre") || "Mi taller";
  const color = /^#[0-9a-f]{6}$/i.test(m.get("color_marca") ?? "") ? m.get("color_marca")! : DEFAULT_COLOR;
  return {
    nombre,
    marcaTexto: m.get("marca_texto") || nombre,
    sobretexto: m.get("marca_sobretexto") ?? "",
    bajada: m.get("taller_bajada") ?? "",
    color,
    onColor: onColorFor(color),
    logoUrl: logo ? `/marca/logo?v=${logo.v}` : null,
    logoFit: parseFit(m.get("logo_encuadre")),
    iconUrl: logo ? `/marca/logo?v=${logo.v}` : `/marca/icono?c=${color.slice(1)}&l=${encodeURIComponent(initial(m.get("marca_texto") || nombre))}`,
  };
});

/** Primera letra o número del nombre, para el ícono */
export function initial(text: string): string {
  return /[\p{L}\p{N}]/u.exec(text)?.[0] ?? "•";
}
