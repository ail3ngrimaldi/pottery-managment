import { timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";
import { loadDemo } from "@/lib/demo";
import { isPublicDemo } from "@/lib/demo-mode";

export const maxDuration = 60;

/**
 * Reinicia la demo pública (lo llama el cron de Vercel una vez por día).
 * Solo existe si DEMO_PUBLIC=1 y con el CRON_SECRET correcto: en los talleres reales responde 404.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (!isPublicDemo() || secret.length < 16 || got.length !== want.length || !timingSafeEqual(got, want))
    return new Response("No encontrado", { status: 404 });
  // Cierra las sesiones del día anterior y vuelve a cargar los datos de ejemplo
  await sql`delete from sessions`;
  const r = await loadDemo(sql);
  return Response.json({ ok: true, ...r });
}
