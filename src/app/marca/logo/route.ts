import { sql } from "@/lib/db";

/** Logo subido por el taller (público: se ve en la pantalla de ingreso). */
export async function GET() {
  const [row] = await sql<{ data: Buffer; mime: string }[]>`select data, mime from assets where key = 'logo'`;
  if (!row) return new Response("No hay logo", { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: {
      "Content-Type": row.mime,
      // La dirección lleva ?v=<fecha de subida>, así que se puede guardar en caché mucho tiempo
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
