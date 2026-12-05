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
  };
}

export async function saveSetting(key: string, value: string) {
  await sql`insert into settings (key, value) values (${key}, ${value})
            on conflict (key) do update set value = excluded.value`;
}
