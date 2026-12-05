import "server-only";
import readXlsxFile from "read-excel-file/node";
import { sql } from "./db";
import { todayAR } from "./dates";
import { analyze, decodeText, parseCsv, type Analysis, type Cell, type ExistingSlot } from "./importer";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 2000;

export class ImportError extends Error {}

/** Lee el archivo subido (xlsx o csv) como hojas de celdas. */
export async function readUpload(file: File): Promise<{ name: string; data: Cell[][] }[]> {
  if (file.size === 0) throw new ImportError("El archivo está vacío.");
  if (file.size > MAX_BYTES) throw new ImportError("El archivo es muy grande (máximo 5 MB).");
  const buf = Buffer.from(await file.arrayBuffer());
  const isZip = buf[0] === 0x50 && buf[1] === 0x4b;
  const isOldXls = buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;
  if (isOldXls)
    throw new ImportError(
      "Es un Excel de formato viejo (.xls). Abrilo en Excel y elegí Archivo › Guardar como › “Libro de Excel (.xlsx)”.",
    );
  let sheets: { name: string; data: Cell[][] }[];
  if (isZip) {
    try {
      const all = await readXlsxFile(buf);
      sheets = all.map((s) => ({ name: s.sheet, data: s.data as Cell[][] }));
    } catch {
      throw new ImportError("No pudimos leer el Excel. Probá guardarlo de nuevo como .xlsx.");
    }
  } else {
    sheets = [{ name: file.name.replace(/\.\w+$/, ""), data: parseCsv(decodeText(buf)) }];
  }
  const total = sheets.reduce((a, s) => a + s.data.length, 0);
  if (total > MAX_ROWS) throw new ImportError(`La planilla tiene demasiadas filas (máximo ${MAX_ROWS}).`);
  return sheets;
}

async function loadContext() {
  const slots = await sql<ExistingSlot[]>`
    select sl.id, sl.category, sl.weekday, to_char(sl.start_time, 'HH24:MI') as start, sl.capacity,
           (select count(*)::int from enrollments e join students s on s.id = e.student_id
            where e.slot_id = sl.id and s.active) as enrolled
    from slots sl where sl.active`;
  const students = await sql<{ name: string; phone: string | null }[]>`
    select s.name, a.phone from students s left join accounts a on a.id = s.account_id where s.active`;
  return { slots, students };
}

export async function analyzeUpload(file: File): Promise<Analysis> {
  const sheets = await readUpload(file);
  const ctx = await loadContext();
  return analyze(sheets, ctx.slots, ctx.students);
}

export type ImportSummary = { students: number; accounts: number; slots: number; skipped: number };

/** Importa las filas válidas en una sola transacción (o todo, o nada). */
export async function commitImport(file: File, createSlots: boolean): Promise<ImportSummary> {
  const analysis = await analyzeUpload(file);
  if (analysis.error) throw new ImportError(analysis.error);
  const rows = analysis.rows.filter((r) => r.status === "ok" || r.status === "aviso");
  const summary: ImportSummary = { students: 0, accounts: 0, slots: 0, skipped: analysis.rows.length - rows.length };
  const today = todayAR();

  await sql.begin(async (tx) => {
    const slotIds = new Map<string, string>();
    if (createSlots) {
      for (const ns of analysis.newSlots) {
        const [{ id }] = await tx<{ id: string }[]>`
          insert into slots (category, weekday, start_time, end_time, capacity)
          values (${ns.category}, ${ns.weekday}, ${ns.start}, ${ns.end}, ${ns.capacity}) returning id`;
        slotIds.set(ns.key, id);
        summary.slots++;
      }
    }
    const plans = await tx<{ id: string; category: string; classes_per_week: number }[]>`
      select id, category, classes_per_week from plans where active order by classes_per_week, created_at`;

    for (const r of rows) {
      let accountId: string | null = null;
      if (r.phone || r.email) {
        const found = await tx<{ id: string; role: string }[]>`
          select id, role from accounts
          where (${r.phone}::text is not null and phone = ${r.phone})
             or (${r.email}::text is not null and email = ${r.email})
          order by (phone = ${r.phone}) desc nulls last limit 1`;
        if (found[0] && found[0].role !== "admin") {
          accountId = found[0].id;
          await tx`update accounts set phone = coalesce(phone, ${r.phone}), email = coalesce(email, ${r.email})
                   where id = ${accountId}
                     and not exists (select 1 from accounts o where o.id <> ${accountId}
                                     and ((${r.phone}::text is not null and o.phone = ${r.phone})
                                       or (${r.email}::text is not null and o.email = ${r.email})))`;
        } else if (!found[0]) {
          const [{ id }] = await tx<{ id: string }[]>`
            insert into accounts (role, name, phone, email)
            values ('alumna', ${r.contactName || r.name}, ${r.phone}, ${r.email}) returning id`;
          accountId = id;
          summary.accounts++;
        }
      }
      const turnos = r.turnos.map((t) => t.slotId ?? slotIds.get(t.key)).filter((x): x is string => !!x);
      const catPlans = plans.filter((p) => p.category === r.category);
      const plan = catPlans.find((p) => p.classes_per_week === Math.max(1, turnos.length)) ?? catPlans[0];
      const [{ id: studentId }] = await tx<{ id: string }[]>`
        insert into students (account_id, name, category, plan_id, notes, joined_on)
        values (${accountId}, ${r.name}, ${r.category}, ${plan?.id ?? null}, ${r.notes}, ${today}) returning id`;
      for (const slotId of new Set(turnos))
        await tx`insert into enrollments (student_id, slot_id) values (${studentId}, ${slotId})`;
      summary.students++;
    }
  });
  return summary;
}
