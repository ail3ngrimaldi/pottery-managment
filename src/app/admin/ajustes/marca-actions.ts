"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { DEMO_BLOCKED, isPublicDemo } from "@/lib/demo-mode";
import { requireAdmin } from "@/lib/auth";
import { saveSetting } from "@/lib/settings";
import type { FormState } from "./actions";

const done = (): FormState => {
  revalidatePath("/", "layout");
  return { ok: true, at: Date.now() };
};

const clean = (v: FormDataEntryValue | null, max: number) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, max);

export async function saveMarca(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (isPublicDemo()) return { error: DEMO_BLOCKED };
  const nombre = clean(form.get("taller_nombre"), 40);
  const texto = clean(form.get("marca_texto"), 24);
  const sobre = clean(form.get("marca_sobretexto"), 16);
  const bajada = clean(form.get("taller_bajada"), 60);
  const color = String(form.get("color_marca") ?? "").toLowerCase();
  if (!nombre) return { error: "Poné el nombre del taller." };
  if (!/^#[0-9a-f]{6}$/.test(color)) return { error: "Elegí un color válido." };
  await saveSetting("taller_nombre", nombre);
  await saveSetting("marca_texto", texto);
  await saveSetting("marca_sobretexto", sobre);
  await saveSetting("taller_bajada", bajada);
  await saveSetting("color_marca", color);
  return done();
}

/** Tipo real del archivo según sus primeros bytes (no se confía en el nombre ni en el navegador) */
function sniff(b: Uint8Array): string | null {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export async function saveLogo(_p: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (isPublicDemo()) return { error: DEMO_BLOCKED };
  const f = form.get("logo");
  if (!(f instanceof File) || f.size === 0) return { error: "Elegí una imagen." };
  if (f.size > 1024 * 1024) return { error: "La imagen es muy pesada (máximo 1 MB)." };
  const bytes = new Uint8Array(await f.arrayBuffer());
  const mime = sniff(bytes);
  if (!mime) return { error: "Usá una imagen PNG, JPG o WEBP." };
  // Logo nuevo: vuelve al encuadre de siempre
  await saveSetting("logo_encuadre", "");
  await sql`
    insert into assets (key, data, mime) values ('logo', ${Buffer.from(bytes)}, ${mime})
    on conflict (key) do update set data = excluded.data, mime = excluded.mime, updated_at = now()`;
  return done();
}

export async function deleteLogo(): Promise<FormState> {
  await requireAdmin();
  if (isPublicDemo()) return { error: DEMO_BLOCKED };
  await sql`delete from assets where key = 'logo'`;
  return done();
}

/** Encuadre del logo en el círculo: "zoom,x,y" */
export async function saveEncuadre(fit: { zoom: number; x: number; y: number }): Promise<FormState> {
  await requireAdmin();
  if (isPublicDemo()) return { error: DEMO_BLOCKED };
  const ok = (n: unknown, lo: number, hi: number) => typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi;
  if (!ok(fit?.zoom, 20, 250) || !ok(fit?.x, -50, 50) || !ok(fit?.y, -50, 50)) return { error: "Encuadre inválido." };
  await saveSetting("logo_encuadre", [fit.zoom, fit.x, fit.y].map((n) => Math.round(n)).join(","));
  return done();
}
