import { dueDate, todayAR } from "./dates";

/** ¿La cuota de ese mes ya está vencida (pasado el día de vencimiento)? */
export function isLate(monthKey: string, dueDay: number, today: string = todayAR()): boolean {
  return today > dueDate(monthKey, dueDay);
}

/** Monto a pagar por una cuota, con recargo si corresponde. */
export function cuotaAmount(price: number, late: boolean, recargoPct: number): number {
  if (!late || recargoPct <= 0) return price;
  return Math.round(price * (1 + recargoPct / 100));
}
