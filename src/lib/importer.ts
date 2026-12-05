// Análisis de planillas de alumnas (Excel o CSV). Módulo puro: no toca la base de datos.
// Usa imports relativos con extensión para poder probarlo directamente con Node.
import { normalizePhone } from "./phone.ts";

export type Cell = string | number | boolean | Date | null | undefined;
export type Category = "adultos" | "adolescentes" | "ninos";

export type ExistingSlot = {
  id: string;
  category: Category;
  weekday: number;
  start: string; // "HH:MM"
  capacity: number;
  enrolled: number;
};
export type ExistingStudent = { name: string; phone: string | null };

export type Field = "name" | "lastName" | "category" | "turno" | "day" | "time" | "phone" | "email" | "contact" | "notes";

export const FIELD_LABEL: Record<Field, string> = {
  name: "Nombre",
  lastName: "Apellido",
  category: "Grupo",
  turno: "Turno",
  day: "Día",
  time: "Hora",
  phone: "Teléfono",
  email: "Email",
  contact: "Responsable",
  notes: "Notas",
};

export type RowTurno = { weekday: number; start: string; category: Category; slotId: string | null; key: string };

export type ParsedRow = {
  sheet: string;
  line: number;
  name: string;
  category: Category;
  phone: string | null;
  email: string | null;
  contactName: string | null;
  notes: string | null;
  turnos: RowTurno[];
  status: "ok" | "aviso" | "error" | "duplicado";
  messages: string[];
};

export type NewSlot = { key: string; category: Category; weekday: number; start: string; end: string; capacity: number; count: number };
export type OverCapacity = { key: string; category: Category; weekday: number; start: string; capacity: number; total: number };

export type Analysis = {
  sheets: { name: string; columns: { field: Field; header: string }[]; rows: number; skipped?: string }[];
  rows: ParsedRow[];
  newSlots: NewSlot[];
  overCapacity: OverCapacity[];
  error?: string;
};

const CLASS_MINUTES: Record<Category, number> = { adultos: 120, adolescentes: 120, ninos: 75 };
const DEFAULT_CAPACITY: Record<Category, number> = { adultos: 10, adolescentes: 10, ninos: 8 };
const DAY_NAMES = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

export function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9@.]+/g, " ")
    .trim();
}

// ---------- Columnas ----------

const HEADER_RULES: [Field, RegExp][] = [
  ["contact", /^(responsable|adulto responsable|tutor|tutora|madre|padre|mama|papa|nombre (del |de la )?(responsable|adulto|adulta|tutor|tutora|mama|papa)|contacto nombre|familia)\b/],
  ["lastName", /^apellidos?$/],
  ["name", /^(nombre|nombres|nombre y apellido|nombre completo|apellido y nombre|alumn[oa]s?|alumn[oa] ?\/? ?[oa]?|nombre (del |de la )?alumn[oa])\b/],
  ["phone", /\b(telefono|tel|telefonos|celular|cel|whatsapp|wsp|wpp|whats app|movil|numero|contacto)\b/],
  ["email", /\b(e ?mail|mail|correo)\b/],
  ["category", /^(grupo|categoria|edad|tipo|nivel|taller)\b/],
  ["day", /^dias?$/],
  ["time", /^(hora|horas|hora de inicio|hora inicio|inicio|desde)$/],
  ["turno", /\b(turno|turnos|horario|horarios|clase|clases|dia y hora|dia y horario)\b/],
  ["notes", /\b(nota|notas|observacion|observaciones|obs|comentario|comentarios)\b/],
];

function detectColumns(header: Cell[]): { field: Field; header: string; index: number }[] {
  const found: { field: Field; header: string; index: number }[] = [];
  header.forEach((cell, index) => {
    const h = norm(cellText(cell));
    if (!h) return;
    for (const [field, re] of HEADER_RULES) {
      if (re.test(h) && !found.some((f) => f.field === field)) {
        found.push({ field, header: cellText(cell), index });
        break;
      }
    }
  });
  // "Horario" con columna "Día" aparte = hora
  const day = found.find((f) => f.field === "day");
  const turno = found.find((f) => f.field === "turno");
  if (day && turno && !found.some((f) => f.field === "time") && /^horarios?$/.test(norm(turno.header))) turno.field = "time";
  return found;
}

// ---------- Valores ----------

export function cellText(c: Cell): string {
  if (c === null || c === undefined) return "";
  if (c instanceof Date) return timeFromDate(c) ?? c.toISOString().slice(0, 10);
  if (typeof c === "number") return Number.isInteger(c) ? String(c) : String(c);
  return String(c).replace(/\s+/g, " ").trim();
}

function timeFromDate(d: Date): string | null {
  if (isNaN(d.getTime())) return null;
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  if (h === 0 && m === 0) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Celda de hora suelta: Date, fracción de día (0.75) u hora (18 / 18.5 / "18:30") */
function timeCell(c: Cell): string {
  if (c instanceof Date) return timeFromDate(c) ?? "";
  if (typeof c === "number") {
    if (c > 0 && c < 1) {
      const mins = Math.round(c * 24 * 60);
      return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
    }
    if (c >= 6 && c < 24) {
      const h = Math.floor(c);
      const m = Math.round((c - h) * 60);
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }
  return cellText(c);
}

export function parseCategory(s: string): Category | null {
  const n = norm(s);
  if (!n) return null;
  if (/^\d{1,2}( anos)?$/.test(n)) {
    const age = parseInt(n, 10);
    return age < 13 ? "ninos" : age < 18 ? "adolescentes" : "adultos";
  }
  if (/(nin[oa]s?|chic[oa]s|infant|kids|peques)/.test(n)) return "ninos";
  if (/(adolesc|adole|teen|adol|jovenes)/.test(n)) return "adolescentes";
  if (/(adult|mayores|grandes)/.test(n)) return "adultos";
  return null;
}

const DAY_RE: [number, RegExp][] = [
  [1, /\blun(es)?\b/],
  [2, /\bmar(tes)?\b/],
  [3, /\b(mie|mier|miercoles|mi)\b/],
  [4, /\bjue(ves)?\b/],
  [5, /\bvie(rnes)?\b/],
  [6, /\bsab(ado|ados)?\b/],
  [7, /\bdom(ingo)?\b/],
];

/** "Martes 18:30" / "mar 18.30hs" / "martes de 18 a 20" -> [{weekday: 2, start: "18:30"}] */
export function parseTurnos(text: string): { weekday: number; start: string | null }[] {
  const out: { weekday: number; start: string | null }[] = [];
  const n = text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9:.]+/g, " ")
    .replace(/(\d)\s*(hs|h|hrs|horas)\b/g, "$1")
    .trim();
  if (!n) return out;
  // Partir por cada mención de día
  const marks: { weekday: number; at: number }[] = [];
  for (const [wd, re] of DAY_RE) {
    const g = new RegExp(re.source, "g");
    let m: RegExpExecArray | null;
    while ((m = g.exec(n))) marks.push({ weekday: wd, at: m.index });
  }
  marks.sort((a, b) => a.at - b.at);
  marks.forEach((mk, i) => {
    const chunk = n.slice(mk.at, marks[i + 1]?.at ?? n.length);
    const t = /(?:^|\D)(\d{1,2})(?:\s*[:.]\s*(\d{2}))?(?!\d)/.exec(chunk.replace(/^\S+/, ""));
    let start: string | null = null;
    if (t) {
      const h = Number(t[1]);
      const m = Number(t[2] ?? 0);
      if (h >= 6 && h <= 23 && m < 60) start = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
    out.push({ weekday: mk.weekday, start });
  });
  // "mar y jue 10hs": la hora del final vale para los días anteriores
  for (let i = out.length - 2; i >= 0; i--) if (!out[i].start) out[i].start = out[i + 1].start;
  return out;
}

function cleanName(raw: string): string {
  let s = raw.replace(/\s+/g, " ").trim();
  const comma = /^([^,]+),\s*(.+)$/.exec(s); // "Pérez, Ana" -> "Ana Pérez"
  if (comma) s = `${comma[2]} ${comma[1]}`;
  const letters = s.replace(/[^\p{L}]/gu, "");
  if (letters && (letters === letters.toUpperCase() || letters === letters.toLowerCase())) {
    s = s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  }
  return s;
}

function parsePhone(raw: string): { phone: string | null; bad: boolean } {
  if (!raw) return { phone: null, bad: false };
  for (const part of raw.split(/[\/,;|]|\s+y\s+|\s+o\s+/)) {
    const p = normalizePhone(part);
    if (p) return { phone: p, bad: false };
  }
  return { phone: null, bad: true };
}

function addMinutes(hhmm: string, minutes: number) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

export function slotText(t: { weekday: number; start: string }) {
  const d = DAY_NAMES[t.weekday];
  return `${d.charAt(0).toUpperCase()}${d.slice(1)} ${t.start}`;
}

// ---------- Análisis ----------

export function analyze(
  sheets: { name: string; data: Cell[][] }[],
  existingSlots: ExistingSlot[],
  existingStudents: ExistingStudent[],
): Analysis {
  const result: Analysis = { sheets: [], rows: [], newSlots: [], overCapacity: [] };
  const seen = new Set<string>();
  const existingKeys = new Set(existingStudents.map((s) => norm(s.name)));
  const existingWithPhone = new Set(existingStudents.filter((s) => s.phone).map((s) => `${norm(s.name)}|${s.phone}`));

  for (const sheet of sheets) {
    const data = sheet.data.filter((r) => Array.isArray(r));
    // Fila de títulos: la que más columnas conocidas tiene entre las primeras 10
    let headerIdx = -1;
    let columns: ReturnType<typeof detectColumns> = [];
    for (let i = 0; i < Math.min(10, data.length); i++) {
      const cols = detectColumns(data[i]);
      if (cols.some((c) => c.field === "name") && cols.length > columns.length) {
        headerIdx = i;
        columns = cols;
      }
    }
    if (headerIdx < 0) {
      result.sheets.push({ name: sheet.name, columns: [], rows: 0, skipped: "No encontramos una columna de nombre" });
      continue;
    }
    // Si no hay columna de turno, ¿el nombre de la hoja es un turno? (ej. hoja "Martes 18hs")
    const sheetTurno = !columns.some((c) => c.field === "turno" || c.field === "day") ? parseTurnos(sheet.name) : [];
    const sheetCategory = parseCategory(sheet.name);

    const col = (f: Field) => columns.find((c) => c.field === f)?.index;
    const get = (row: Cell[], f: Field) => {
      const i = col(f);
      return i === undefined ? "" : cellText(row[i]);
    };
    let count = 0;

    for (let r = headerIdx + 1; r < data.length; r++) {
      const row = data[r];
      if (!row.some((c) => cellText(c))) continue;
      count++;
      const messages: string[] = [];
      const line = r + 1;
      let name = get(row, "name");
      const last = get(row, "lastName");
      if (last && name && !norm(name).includes(norm(last))) name = `${name} ${last}`;
      else if (last && !name) name = last;
      name = cleanName(name);

      const base: ParsedRow = {
        sheet: sheet.name, line, name, category: "adultos", phone: null, email: null,
        contactName: null, notes: null, turnos: [], status: "ok", messages,
      };
      if (!name) {
        result.rows.push({ ...base, status: "error", messages: ["Falta el nombre"] });
        continue;
      }

      // Contacto
      const phoneRaw = get(row, "phone");
      const { phone, bad } = parsePhone(phoneRaw);
      if (bad) messages.push(`Teléfono no reconocido: "${phoneRaw}"`);
      let email: string | null = get(row, "email").toLowerCase().replace(/\s/g, "") || null;
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        messages.push(`Email no válido: "${email}"`);
        email = null;
      }
      if (!phone && !email) messages.push("Sin teléfono ni email: no va a poder entrar a la app hasta que lo completes");
      const contactName = get(row, "contact") || null;
      const notes = get(row, "notes") || null;

      // Grupo
      const catRaw = get(row, "category");
      let category = parseCategory(catRaw) ?? sheetCategory;
      if (catRaw && !parseCategory(catRaw)) messages.push(`Grupo no reconocido: "${catRaw}"`);

      // Turnos
      let turnoText = get(row, "turno");
      if (!turnoText && col("day") !== undefined) {
        const t = col("time") !== undefined ? timeCell(row[col("time")!]) : "";
        turnoText = `${get(row, "day")} ${t}`.trim();
      }
      let parsed = turnoText ? parseTurnos(turnoText) : sheetTurno;
      if (turnoText && parsed.length === 0) messages.push(`Turno no reconocido: "${turnoText}"`);

      // Completar horas faltantes con el único turno de ese día (si hay uno solo)
      parsed = parsed.filter((p) => {
        if (p.start) return true;
        const sameDay = existingSlots.filter((s) => s.weekday === p.weekday && (!category || s.category === category));
        if (sameDay.length === 1) {
          p.start = sameDay[0].start;
          return true;
        }
        messages.push(`Falta la hora del turno del ${DAY_NAMES[p.weekday]}: no se asignó`);
        return false;
      });

      // Inferir grupo por el turno existente
      if (!category) {
        for (const p of parsed) {
          const matches = existingSlots.filter((s) => s.weekday === p.weekday && s.start === p.start);
          const cats = [...new Set(matches.map((m) => m.category))];
          if (cats.length === 1) {
            category = cats[0];
            break;
          }
        }
      }
      if (!category) {
        category = contactName ? "ninos" : "adultos";
        messages.push(`Grupo no indicado: se asumió ${category === "ninos" ? "Niños" : "Adultos"}`);
      }

      const turnos: RowTurno[] = parsed.map((p) => {
        const slot = existingSlots.find((s) => s.weekday === p.weekday && s.start === p.start && s.category === category);
        return { weekday: p.weekday, start: p.start!, category: category!, slotId: slot?.id ?? null, key: `${category}|${p.weekday}|${p.start}` };
      });
      if (!turnos.length && !messages.some((m) => m.startsWith("Turno") || m.startsWith("Falta la hora")))
        messages.push("Sin turno fijo");

      const row_: ParsedRow = { ...base, name, category, phone, email, contactName, notes, turnos };

      // Duplicados
      const k = `${norm(name)}|${phone ?? ""}`;
      if (seen.has(k)) {
        row_.status = "duplicado";
        row_.messages = ["Repetida en la planilla"];
      } else if (existingWithPhone.has(`${norm(name)}|${phone}`) || (existingKeys.has(norm(name)) && !phone)) {
        row_.status = "duplicado";
        row_.messages = ["Ya existe en el sistema"];
      } else if (existingKeys.has(norm(name))) {
        messages.push("Hay otra alumna con el mismo nombre (con otro teléfono)");
      }
      seen.add(k);
      if (row_.status === "ok" && messages.length) row_.status = "aviso";
      result.rows.push(row_);
    }
    result.sheets.push({ name: sheet.name, columns: columns.map(({ field, header }) => ({ field, header })), rows: count });
  }

  // Turnos nuevos y cupos
  const counts = new Map<string, number>();
  for (const r of result.rows) {
    if (r.status === "error" || r.status === "duplicado") continue;
    for (const t of r.turnos) counts.set(t.key, (counts.get(t.key) ?? 0) + 1);
  }
  for (const [key, n] of counts) {
    const [category, wd, start] = key.split("|") as [Category, string, string];
    const weekday = Number(wd);
    const slot = existingSlots.find((s) => s.category === category && s.weekday === weekday && s.start === start);
    const capacity = slot?.capacity ?? DEFAULT_CAPACITY[category];
    const total = (slot?.enrolled ?? 0) + n;
    if (!slot)
      result.newSlots.push({ key, category, weekday, start, end: addMinutes(start, CLASS_MINUTES[category]), capacity, count: n });
    if (total > capacity) result.overCapacity.push({ key, category, weekday, start, capacity, total });
  }
  result.newSlots.sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start));
  if (!result.rows.length && !result.error)
    result.error = result.sheets.some((s) => s.skipped)
      ? "No encontramos la columna con los nombres. Revisá que la primera fila tenga títulos como “Nombre”, “Teléfono”, “Turno”."
      : "La planilla está vacía.";
  return result;
}

// ---------- CSV ----------

export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const delim = [";", ",", "\t"].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) {
      row.push(cur);
      cur = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else cur += ch;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

export function decodeText(buf: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^﻿/, "");
  } catch {
    return new TextDecoder("windows-1252").decode(buf);
  }
}
