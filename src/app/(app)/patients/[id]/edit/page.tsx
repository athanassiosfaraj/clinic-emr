import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { patients } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { PageHeader } from "@/components/ui";
import { PatientForm } from "../../patient-form";

export default async function EditPatient({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("patients");
  const { t } = await getT();
  const { id } = await params;
  const patient = await db.query.patients.findFirst({ where: eq(patients.id, Number(id)) });
  if (!patient) notFound();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={`${t.common.edit}: ${patient.fullName}`} />
      <PatientForm t={t} patient={patient} clinical={can(user.role, "clinical:write")} />
    </div>
  );
}
