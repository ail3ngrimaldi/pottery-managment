// Genera public/plantilla-alumnas.xlsx. Uso: npm run plantilla
import writeExcelFile from "write-excel-file/node";
import { join } from "node:path";

const H = (value: string) => ({ value, fontWeight: "bold" as const });
const data = [
  [H("Nombre y apellido"), H("Grupo"), H("Turno"), H("Teléfono"), H("Email"), H("Responsable (niños)"), H("Notas")],
  ["Sofía Romero", "Adultos", "Martes 18:30", "11 2345-6789", "sofia@mail.com", "", ""],
  ["Mateo Luna", "Niños", "Miércoles 17:00", "11 5555-4444", "", "Carla (mamá)", "Hermano de Juana"],
  ["Juana Luna", "Niños", "Sábado 9:30", "11 5555-4444", "", "Carla (mamá)", ""],
  ["Martina Ríos", "Adolescentes", "Viernes 16:00", "351 456-7890", "", "", ""],
];
await writeExcelFile(data, {
  columns: [{ width: 26 }, { width: 14 }, { width: 18 }, { width: 16 }, { width: 24 }, { width: 22 }, { width: 24 }],
  sheet: "Alumnas",
  stickyRowsCount: 1,
}).toFile(join(import.meta.dirname, "..", "public", "plantilla-alumnas.xlsx"));
console.log("Plantilla generada en public/plantilla-alumnas.xlsx");
