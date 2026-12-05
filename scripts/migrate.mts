// Aplica las migraciones de db/migrations que falten. Uso: npm run db:migrate
import postgres from "postgres";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL");
  process.exit(1);
}
const sql = postgres(url, { prepare: false, onnotice: () => {} });
const dir = join(import.meta.dirname, "..", "db", "migrations");

await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz default now())`;
const done = new Set((await sql<{ name: string }[]>`select name from schema_migrations`).map((r) => r.name));

for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(file)) continue;
  console.log(`Aplicando ${file}…`);
  await sql.begin(async (tx) => {
    await tx.unsafe(readFileSync(join(dir, file), "utf8"));
    await tx`insert into schema_migrations (name) values (${file})`;
  });
}
// Endurecimiento de permisos (RLS y API pública de Supabase), siempre
await sql.unsafe(readFileSync(join(import.meta.dirname, "..", "db", "seguridad.sql"), "utf8"));
console.log("Base de datos al día ✔");
await sql.end();
