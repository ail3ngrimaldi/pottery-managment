// Carga datos ficticios para probar la app. ¡Borra alumnas y pagos! Uso: npm run db:demo
import postgres from "postgres";
import { loadDemo } from "../src/lib/demo.ts";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, onnotice: () => {} });
const r = await loadDemo(sql);
console.log(`Demo cargada: ${r.students} alumnas, ${r.slots} turnos, ${r.payments} pagos.`);
console.log("Dueña:  tel 11 1111 1111  ·  contraseña kirkira123");
console.log("Alumna: tel 11 2222 2222  ·  contraseña kirkira123");
console.log("Familia (2 niñas): tel 11 3333 3333  ·  contraseña kirkira123");
await sql.end();
