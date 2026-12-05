import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { patients, visits } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { listDoctors } from "@/lib/doctors";
import { fmtDate } from "@/lib/format";
import { Card, PageHeader } from "@/components/ui";
import { VisitForm } from "../visit-form";
import { PatientBanner } from "../patient-banner";

export default async function NewVisit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ appointment?: string }> }) {
  const user = await requireUser("clinical:write");
  const { t, locale } = await getT();
  const { id } = await params;
  const { appointment } = await searchParams;
  const patient = await db.query.patients.findFirst({ where: eq(patients.id, Number(id)) });
  if (!patient) notFound();
  const [doctors, last] = await Promise.all([
    listDoctors(),
    db.query.visits.findFirst({
      where: eq(visits.patientId, patient.id),
      orderBy: desc(visits.visitDate),
      with: { prescriptions: { with: { items: true } } },
    }),
  ]);
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title={t.visits.new} />
      <PatientBanner patient={patient} t={t} locale={locale} />
      <div className="grid gap-4 xl:grid-cols-4">
        <div className="xl:col-span-3">
          <VisitForm t={t} patientId={patient.id} appointmentId={appointment ? Number(appointment) : undefined} doctors={doctors} currentUserId={user.id} readOnly={false} />
        </div>
        {last && (
          <Card title={`${t.patients.lastVisit}: ${fmtDate(last.visitDate, locale)}`} className="self-start">
            <dl className="space-y-3 text-sm">
              {last.complaint && (
                <div>
                  <dt className="text-xs text-slate-500">{t.visits.complaint}</dt>
                  <dd>{last.complaint}</dd>
                </div>
              )}
              {last.diagnosis && (
                <div>
                  <dt className="text-xs text-slate-500">{t.visits.diagnosis}</dt>
                  <dd className="font-semibold">{last.diagnosis}</dd>
                </div>
              )}
              {last.plan && (
                <div>
                  <dt className="text-xs text-slate-500">{t.visits.plan}</dt>
                  <dd className="whitespace-pre-wrap">{last.plan}</dd>
                </div>
              )}
              {last.prescriptions.flatMap((rx) => rx.items).length > 0 && (
                <div>
                  <dt className="text-xs text-slate-500">{t.rx.title}</dt>
                  <dd>
                    <ul className="list-disc ps-4">
                      {last.prescriptions.flatMap((rx) => rx.items).map((it) => (
                        <li key={it.id}>
                          {it.drugName} {it.dose}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
          </Card>
        )}
      </div>
    </div>
  );
}
