import "server-only";
import postgres from "postgres";

declare global {
  var __kirkiraSql: postgres.Sql | undefined;
}

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta la variable DATABASE_URL");
  return postgres(url, {
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    // Necesario para los poolers en modo transacción (Supabase/Neon)
    prepare: false,
    types: {
      // Las fechas (date) se devuelven como texto "YYYY-MM-DD" para evitar corrimientos de zona horaria
      date: {
        to: 1082,
        from: [1082],
        serialize: (x: string) => x,
        parse: (x: string) => x,
      },
    },
  });
}

export const sql: postgres.Sql = globalThis.__kirkiraSql ?? createClient();
if (process.env.NODE_ENV !== "production") globalThis.__kirkiraSql = sql;
