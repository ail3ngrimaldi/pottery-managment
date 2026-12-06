import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { WEEKDAYS, slotRange } from "@/lib/dates";
import { CATEGORY_LABEL, type Category } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { Card, PageTitle } from "@/components/ui";
import { SlotForm } from "../slot-form";

export const metadata: Metadata = { title: "Turno" };

export default async function SlotPage({ params }: PageProps<"/admin/turnos/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [slot] = await sql<{
    id: string; category: Category; weekday: number; start_time: string; end_time: string; capacity: number; active: boolean;
  }[]>`select * from slots where id = ${id}`;
  if (!slot) notFound();
  const students = await sql<{ id: string; name: string; phone: string | null }[]>`
    select s.id, s.name, a.phone from enrollments e
    join students s on s.id = e.student_id left join accounts a on a.id = s.account_id
    where e.slot_id = ${id} and s.active order by s.name`;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/turnos/horarios" className="text-sm text-ink-3 hover:text-ink">
        ← Configurar horarios
      </Link>
      <PageTitle title={`${WEEKDAYS[slot.weekday]} ${slotRange(slot)}`} />
      <div className="grid gap-5 md:grid-cols-[1fr_320px]">
        <Card>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="font-medium">
              {CATEGORY_LABEL[slot.category]} · {students.length}/{slot.capacity}
            </h2>
            <span className="text-sm text-ink-3">
              {slot.capacity - students.length > 0 ? `${slot.capacity - students.length} libres` : "Completo"}
            </span>
          </div>
          {students.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-3">Nadie anotado todavía.</p>
          ) : (
            <ol className="divide-y divide-line">
              {students.map((s, i) => (
                <li key={s.id}>
                  <Link href={`/admin/alumnas/${s.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-paper-2">
                    <span>
                      <span className="mr-3 inline-block w-4 text-right text-[12px] text-ink-3">{i + 1}</span>
                      {s.name}
                    </span>
                    <span className="text-[13px] text-ink-3">{formatPhone(s.phone)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card className="h-fit p-5">
          <h2 className="mb-4 font-display text-lg">Editar turno</h2>
          <SlotForm
            initial={{
              id: slot.id,
              category: slot.category,
              weekday: slot.weekday,
              start: slot.start_time.slice(0, 5),
              end: slot.end_time.slice(0, 5),
              capacity: slot.capacity,
              active: slot.active,
            }}
          />
        </Card>
      </div>
    </div>
  );
}
