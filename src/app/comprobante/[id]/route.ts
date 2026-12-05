import { sql } from "@/lib/db";
import { getAccount } from "@/lib/auth";

export async function GET(_req: Request, ctx: RouteContext<"/comprobante/[id]">) {
  const { id } = await ctx.params;
  const acc = await getAccount();
  if (!acc) return new Response("No autorizado", { status: 401 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("No encontrado", { status: 404 });

  const rows = await sql<{ receipt: Buffer | null; receipt_mime: string | null; account_id: string | null }[]>`
    select p.receipt, p.receipt_mime, s.account_id
    from payments p left join students s on s.id = p.student_id
    where p.id = ${id}`;
  const r = rows[0];
  if (!r || !r.receipt || !r.receipt_mime) return new Response("No encontrado", { status: 404 });
  if (acc.role !== "admin" && r.account_id !== acc.id) return new Response("No autorizado", { status: 403 });

  return new Response(new Uint8Array(r.receipt), {
    headers: {
      "Content-Type": r.receipt_mime,
      "Cache-Control": "private, max-age=3600",
      "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
