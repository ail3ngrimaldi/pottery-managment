"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ImportError, analyzeUpload, commitImport, type ImportSummary } from "@/lib/import-db";
import type { Analysis } from "@/lib/importer";

export type ImportState =
  | { step: "idle"; error?: string }
  | { step: "preview"; analysis: Analysis; fileName: string }
  | { step: "done"; summary: ImportSummary };

export async function importAction(_prev: ImportState, form: FormData): Promise<ImportState> {
  await requireAdmin();
  const file = form.get("file");
  const mode = String(form.get("mode") ?? "preview");
  if (!(file instanceof File) || file.size === 0) return { step: "idle", error: "Elegí un archivo." };
  try {
    if (mode === "commit") {
      const summary = await commitImport(file, form.get("createSlots") === "on");
      revalidatePath("/admin", "layout");
      return { step: "done", summary };
    }
    const analysis = await analyzeUpload(file);
    if (analysis.error) return { step: "idle", error: analysis.error };
    return { step: "preview", analysis, fileName: file.name };
  } catch (e) {
    if (e instanceof ImportError) return { step: "idle", error: e.message };
    throw e;
  }
}
