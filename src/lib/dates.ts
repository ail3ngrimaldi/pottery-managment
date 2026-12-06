// Todo el sistema razona en hora de Argentina.
export const TZ = "America/Argentina/Buenos_Aires";

export const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
export const WEEKDAYS = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

/** Fecha de hoy en Argentina como "YYYY-MM-DD" */
export function todayAR(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

/** "2026-12" del mes actual en Argentina */
export function currentMonthKey(now: Date = new Date()): string {
  return todayAR(now).slice(0, 7);
}

/** Valida "YYYY-MM" y devuelve el primer día "YYYY-MM-01" */
export function monthKeyToPeriod(key: string | undefined | null): string | null {
  if (!key || !/^\d{4}-(0[1-9]|1[0-2])$/.test(key)) return null;
  return `${key}-01`;
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string, withYear = true): string {
  const [y, m] = key.split("-").map(Number);
  return withYear ? `${MONTHS[m - 1]} ${y}` : MONTHS[m - 1];
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "2026-12-05" -> "5/12" */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d}/${m}`;
}

/** Fecha de vencimiento de la cuota de un mes */
export function dueDate(monthKey: string, dueDay: number): string {
  return `${monthKey}-${String(dueDay).padStart(2, "0")}`;
}

export function timeLabel(t: string): string {
  // "18:00:00" -> "18" ; "18:30:00" -> "18:30"
  const [h, m] = t.split(":");
  return m === "00" ? `${Number(h)}` : `${Number(h)}:${m}`;
}

export const WEEKDAYS_SHORT = ["", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function slotLabel(s: { weekday: number; start_time: string }, long = false): string {
  return `${(long ? WEEKDAYS : WEEKDAYS_SHORT)[s.weekday]} ${s.start_time.slice(0, 5)}`;
}

export function slotRange(s: { start_time: string; end_time: string }): string {
  return `${s.start_time.slice(0, 5)} a ${s.end_time.slice(0, 5)}`;
}

/** Suma días a una fecha "YYYY-MM-DD" */
export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Día de la semana de una fecha: 1 = lunes … 7 = domingo */
export function isoWeekday(iso: string): number {
  const d = new Date(iso + "T12:00:00Z").getUTCDay();
  return d === 0 ? 7 : d;
}

/** Lunes de la semana de una fecha */
export function mondayOf(iso: string): string {
  return addDays(iso, 1 - isoWeekday(iso));
}

export function isIsoDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return new Date(s + "T12:00:00Z").toISOString().slice(0, 10) === s;
}

/** Momento exacto en que empieza una clase (Argentina es UTC-3 todo el año) */
export function classStartsAt(date: string, startTime: string): Date {
  return new Date(`${date}T${startTime.slice(0, 5)}:00-03:00`);
}

/** Horas que faltan para que empiece una clase (negativo si ya empezó) */
export function hoursUntil(date: string, startTime: string, now: Date = new Date()): number {
  return (classStartsAt(date, startTime).getTime() - now.getTime()) / 3_600_000;
}

/** "2026-12-09" -> "martes 9/12" (o "Mar 9/12" en corto) */
export function dayLabel(iso: string, short = false): string {
  const w = isoWeekday(iso);
  return short ? `${WEEKDAYS_SHORT[w]} ${shortDate(iso)}` : `${WEEKDAYS[w].toLowerCase()} ${shortDate(iso)}`;
}

/** "hoy", "mañana" o "martes 9/12" */
export function relativeDay(iso: string, today: string): string {
  if (iso === today) return "hoy";
  if (iso === addDays(today, 1)) return "mañana";
  return dayLabel(iso);
}
