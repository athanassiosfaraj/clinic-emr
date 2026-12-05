import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { PageHeader } from "@/components/ui";
import { PatientForm } from "../patient-form";

export default async function NewPatient() {
  const user = await requireUser("patients");
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t.patients.new} />
      <PatientForm t={t} clinical={can(user.role, "clinical:write")} />
    </div>
  );
}
