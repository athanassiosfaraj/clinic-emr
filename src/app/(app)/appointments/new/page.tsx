import { eq } from "drizzle-orm";
import { db } from "@/db";
import { patients } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { listDoctors } from "@/lib/doctors";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/ui";
import { AppointmentForm } from "./appointment-form";

export default async function NewAppointment({ searchParams }: { searchParams: Promise<{ patient?: string; day?: string; walkin?: string }> }) {
  const user = await requireUser("appointments");
  const { t } = await getT();
  const sp = await searchParams;
  const [doctors, settings, patient] = await Promise.all([
    listDoctors(),
    getSettings(),
    sp.patient ? db.query.patients.findFirst({ where: eq(patients.id, Number(sp.patient)), columns: { id: true, fullName: true, phone: true } }) : null,
  ]);
  const now = new Date();
  const start = sp.day ? new Date(`${sp.day}T${String(Math.max(now.getHours() + 1, 9)).padStart(2, "0")}:00`) : new Date(now.getTime() + 3600_000);
  start.setMinutes(0, 0, 0);
  const defaultDoctor = doctors.find((d) => d.id === user.id)?.id ?? doctors[0]?.id;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={sp.walkin ? t.appointments.walkIn : t.appointments.new} />
      <AppointmentForm t={t} doctors={doctors} defaultDoctor={defaultDoctor} patient={patient ?? null} start={start.toISOString()} minutes={settings.defaultAppointmentMinutes} walkIn={!!sp.walkin} />
    </div>
  );
}
