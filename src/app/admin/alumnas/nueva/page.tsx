import type { Metadata } from "next";
import Link from "next/link";
import { getPlans, getSlots } from "@/lib/data";
import { todayAR } from "@/lib/dates";
import { PageTitle } from "@/components/ui";
import { StudentForm } from "../student-form";

export const metadata: Metadata = { title: "Nueva alumna" };

export default async function NuevaAlumna() {
  const [plans, slots] = await Promise.all([getPlans(), getSlots()]);
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin/alumnas" className="text-sm text-ink-3 hover:text-ink">
        ← Alumnas
      </Link>
      <PageTitle title="Nueva alumna" />
      <StudentForm
        plans={plans}
        slots={slots}
        initial={{
          name: "",
          category: "adultos",
          planId: plans.find((p) => p.category === "adultos" && p.active)?.id ?? null,
          contactName: "",
          phone: "",
          email: "",
          notes: "",
          joinedOn: todayAR(),
          active: true,
          slotIds: [],
        }}
      />
    </div>
  );
}
