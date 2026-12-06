import type { MetadataRoute } from "next";
import { getBrand } from "@/lib/brand";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const b = await getBrand();
  const short = b.nombre.toLowerCase();
  return {
    name: b.bajada ? `${short} · ${b.bajada}` : short,
    short_name: short,
    description: `Turnos y cuotas de ${b.nombre}`,
    start_url: "/",
    display: "standalone",
    background_color: "#f3f1ec",
    theme_color: b.color,
    icons: [
      b.logoUrl
        ? { src: b.iconUrl, sizes: "any" }
        : { src: b.iconUrl, sizes: "any", type: "image/svg+xml" },
    ],
  };
}
