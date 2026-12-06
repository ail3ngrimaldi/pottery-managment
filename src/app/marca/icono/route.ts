import { getBrand, initial } from "@/lib/brand";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Ícono de la app: la inicial del taller sobre su color (cuando no hay logo subido). */
export async function GET() {
  const b = await getBrand();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${b.color}"/><text x="32" y="44" text-anchor="middle" font-family="Georgia, serif" font-size="36" fill="${b.onColor}">${esc(initial(b.marcaTexto).toLowerCase())}</text></svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      // la dirección cambia con el color y la letra, pero igual se refresca cada día
      "Cache-Control": "public, max-age=86400",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
