export function money(n: number): string {
  return "$" + Math.round(n).toLocaleString("es-AR");
}

export const CATEGORY_LABEL: Record<string, string> = {
  adultos: "Adultos",
  adolescentes: "Adolescentes",
  ninos: "Niños",
};
export const CATEGORIES = ["adultos", "adolescentes", "ninos"] as const;
export type Category = (typeof CATEGORIES)[number];

export const METHOD_LABEL: Record<string, string> = {
  transferencia: "Transferencia",
  efectivo: "Efectivo",
};

export function timesPerWeek(n: number): string {
  return n === 1 ? "1 vez por semana" : `${n} veces por semana`;
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Duración típica de la clase por grupo, en minutos */
export const CLASS_MINUTES: Record<Category, number> = { adultos: 120, adolescentes: 120, ninos: 75 };
/** Cupo típico por grupo */
export const DEFAULT_CAPACITY: Record<Category, number> = { adultos: 10, adolescentes: 10, ninos: 8 };

/** "18:00" + 75 min -> "19:15" */
export function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const t = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
