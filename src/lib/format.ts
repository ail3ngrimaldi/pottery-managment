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
