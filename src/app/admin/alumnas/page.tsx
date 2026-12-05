import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { slotLabel } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";
import { CATEGORY_LABEL, type Category } from "@/lib/format";
import type { SlotRef } from "@/lib/data";
import { Card, PageTitle, buttonClass, cx } from "@/components/ui";
import { StudentFilters } from "./filters";

export const metadata: Metadata = { title: "Alumnas" };

type Row = {
  id: string;
  name: string;
  category: Category;
  active: boolean;
  plan_name: string | null;
  phone: string | null;
  email: string | null;
  activated: boolean | null;
  slots: SlotRef[];
};

export default async function AlumnasPage({ searchParams }: PageProps<"/admin/alumnas">) {
  const sp = await searchParams;
  const cat = String(sp.grupo ?? "");
  const q = String(sp.q ?? "").trim();
  const showInactive = sp.bajas === "1";

  const rows = await sql<Row[]>`
    select s.id, s.name, s.category, s.active, p.name as plan_name, a.phone, a.email,
           (a.password_hash is not null) as activated,
           coalesce((select json_agg(json_build_object('id', sl.id, 'weekday', sl.weekday, 'start_time', sl.start_time, 'end_time', sl.end_time)
                                     order by sl.weekday, sl.start_time)
                     from enrollments e join slots sl on sl.id = e.slot_id where e.student_id = s.id), '[]'::json) as slots
    from students s
    left join plans p on p.id = s.plan_id
    left join accounts a on a.id = s.account_id
    where s.active = ${!showInactive}
      ${cat ? sql`and s.category = ${cat}` : sql``}
      ${q ? sql`and (unaccent_lower(s.name) like '%' || unaccent_lower(${q}) || '%' or a.phone like '%' || ${q.replace(/\D/g, "") || "~"} || '%')` : sql``}
    order by s.name`;

  const notActivated = rows.filter((r) => !r.activated).length;

  return (
    <>
      <PageTitle title="Alumnas">
        <Link href="/admin/alumnas/importar" className={buttonClass("secondary")}>
          Importar Excel
        </Link>
        <Link href="/admin/alumnas/nueva" className={buttonClass("primary")}>
          + Nueva alumna
        </Link>
      </PageTitle>
      <StudentFilters cat={cat} q={q} showInactive={showInactive} />
      <p className="mb-3 text-sm text-ink-3">
        {rows.length} {showInactive ? "dadas de baja" : "activas"}
        {!showInactive && notActivated > 0 && (
          <>
            {" "}
            ·{" "}
            <Link href="/admin/alumnas/invitaciones" className="text-ink underline underline-offset-2">
              {notActivated} todavía no entraron a la app
            </Link>
          </>
        )}
      </p>
      <Card>
        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-ink-3">No hay alumnas con este filtro.</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/admin/alumnas/${r.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-paper-2 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{r.name}</div>
                    <div className="truncate text-[13px] text-ink-3">
                      {CATEGORY_LABEL[r.category]}
                      {r.plan_name ? ` · ${r.plan_name.replace(/^.*·\s*/, "")}` : ""}
                    </div>
                  </div>
                  <div className="text-right text-sm md:text-left">
                    {r.slots.length ? r.slots.map((s) => slotLabel(s)).join(" · ") : <span className="text-ink-3">Sin turno</span>}
                  </div>
                  <div className="hidden truncate text-sm text-ink-2 md:block">{r.phone ? formatPhone(r.phone) : r.email}</div>
                  <div className="hidden md:block">
                    <span
                      className={cx(
                        "rounded-full px-2.5 py-1 text-[12px]",
                        r.activated ? "bg-paper-2 text-ink-2" : "border border-dashed border-line-2 text-ink-3",
                      )}
                    >
                      {r.activated ? "Usa la app" : "Sin activar"}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
