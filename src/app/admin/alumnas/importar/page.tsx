import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { ImportWizard } from "./wizard";

export const metadata: Metadata = { title: "Importar alumnas" };

export default function ImportarPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/admin/alumnas" className="text-sm text-ink-3 hover:text-ink">
        ← Alumnas
      </Link>
      <PageTitle title="Importar desde Excel" />
      <ImportWizard />
    </div>
  );
}
