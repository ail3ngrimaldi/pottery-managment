import "server-only";
import { sql } from "./db";

export type Settings = {
  vencimientoDia: number;
  recargoPorcentaje: number;
  precioSueltaAdultos: number;
  precioSueltaNinos: number;
  transferenciaAlias: string;
  transferenciaCbu: string;
  transferenciaTitular: string;
  whatsappTaller: string;
  /** Horas de anticipación para avisar una falta y ganar el crédito (y para cancelar una recuperación) */
  avisoHoras: number;
  maxRecuperacionesMes: number;
  /** Días que dura un crédito para recuperar, desde la fecha de la clase perdida */
  creditoDias: number;
  /** Cuántas semanas hacia adelante se puede reservar */
  semanasReserva: number;
  /** Código para que las alumnas creen su contraseña solas la primera vez (vacío = desactivado) */
  codigoTaller: string;
};

export async function getSettings(): Promise<Settings> {
  const rows = await sql<{ key: string; value: string }[]>`select key, value from settings`;
  const m = new Map(rows.map((r) => [r.key, r.value]));
  return {
    vencimientoDia: Number(m.get("vencimiento_dia") ?? 10) || 10,
    recargoPorcentaje: Number(m.get("recargo_porcentaje") ?? 0) || 0,
    precioSueltaAdultos: Number(m.get("precio_clase_suelta_adultos") ?? 0) || 0,
    precioSueltaNinos: Number(m.get("precio_clase_suelta_ninos") ?? 0) || 0,
    transferenciaAlias: m.get("transferencia_alias") ?? "",
    transferenciaCbu: m.get("transferencia_cbu") ?? "",
    transferenciaTitular: m.get("transferencia_titular") ?? "",
    whatsappTaller: m.get("whatsapp_taller") ?? "",
    avisoHoras: num(m.get("aviso_horas"), 2),
    maxRecuperacionesMes: num(m.get("max_recuperaciones_mes"), 2),
    creditoDias: num(m.get("credito_dias"), 30),
    semanasReserva: num(m.get("semanas_reserva"), 3) || 3,
    codigoTaller: m.get("codigo_taller") ?? "",
  };
}

function num(v: string | undefined, def: number): number {
  const n = Number(v);
  return v === undefined || v === "" || !Number.isFinite(n) ? def : n;
}

export async function saveSetting(key: string, value: string) {
  await sql`insert into settings (key, value) values (${key}, ${value})
            on conflict (key) do update set value = excluded.value`;
}
