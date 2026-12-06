// Carga datos ficticios para probar la app. ¡Borra alumnas y pagos! Uso: npm run db:demo
import postgres from "postgres";
import { loadDemo } from "../src/lib/demo.ts";
import { DEMO_PASSWORD } from "../src/lib/demo-mode.ts";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, onnotice: () => {} });
const r = await loadDemo(sql);
console.log(`Demo cargada: ${r.students} alumnas, ${r.slots} turnos, ${r.payments} pagos.`);
console.log(`Dueña:  tel 11 1111 1111  ·  contraseña ${DEMO_PASSWORD}`);
console.log(`Alumna: tel 11 2222 2222  ·  contraseña ${DEMO_PASSWORD}`);
console.log(`Familia (2 niñas): tel 11 3333 3333  ·  contraseña ${DEMO_PASSWORD}`);
await sql.end();
