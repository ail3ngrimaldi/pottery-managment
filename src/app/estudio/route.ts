import { CREDITO } from "@/lib/credits";

/** El link "Creado por" pasa por acá: si la web del estudio cambia, se cambia en src/lib/credits.ts. */
export function GET() {
  return Response.redirect(CREDITO.url, 307);
}
