import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { patients, prescriptions, visits } from "@/db/schema";
import { audit, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { listDoctors } from "@/lib/doctors";
import { fmtDate } from "@/lib/format";
import { deletePrescription, deleteVisit } from "@/app/actions/visits";
import { Alert, Card, Empty, PageHeader } from "@/components/ui";
import { Icon } from "@/components/icon";
import { VisitForm } from "../visit-form";
import { PatientBanner } from "../patient-banner";

export default async function VisitPage({ params, searchParams }: { params: Promise<{ id: string; visitId: string }>; searchParams: Promise<{ saved?: string }> }) {
  const user = await requireUser("clinical:read");
  const { t, locale } = await getT();
  const { id, visitId } = await params;
  const { saved } = await searchParams;
  const visit = await db.query.visits.findFirst({ where: and(eq(visits.id, Number(visitId)), eq(visits.patientId, Number(id))) });
  if (!visit) notFound();
  const patient = (await db.query.patients.findFirst({ where: eq(patients.id, visit.patientId) }))!;
  const [doctors, rxList] = await Promise.all([
    listDoctors(),
    db.query.prescriptions.findMany({ where: eq(prescriptions.visitId, visit.id), orderBy: desc(prescriptions.createdAt), with: { items: true } }),
  ]);
  await audit(user.id, "view", "visit", visit.id);
  const write = can(user.role, "clinical:write");

  return (
    <div className="mx-auto max-w-7xl">
      {saved && <Alert tone="success">{t.common.saved}</Alert>}
      <PageHeader
        title={`${t.visits.title} · ${fmtDate(visit.visitDate, locale)}`}
        actions={
          <>
            {write && (
              <Link href={`/prescriptions/new?visit=${visit.id}`} className="btn-primary">
                <Icon name="pill" /> {t.visits.addPrescription}
              </Link>
            )}
            {can(user.role, "billing") && (
              <Link href={`/billing/new?patient=${patient.id}&visit=${visit.id}`} className="btn-secondary">
                <Icon name="wallet" /> {t.patients.newInvoice}
              </Link>
            )}
          </>
        }
      />
      <PatientBanner patient={patient} t={t} locale={locale} />
      <div className="grid gap-4 xl:grid-cols-4">
        <div className="xl:col-span-3">
          <VisitForm t={t} patientId={patient.id} visit={visit} doctors={doctors} currentUserId={user.id} readOnly={!write} />
        </div>
        <div className="flex flex-col gap-4">
          <Card title={t.patients.prescriptions} bodyClass="">
            {rxList.length === 0 ? (
              <Empty>{t.common.noResults}</Empty>
            ) : (
              <ul className="divide-y divide-slate-100">
                {rxList.map((rx) => (
                  <li key={rx.id} className="px-5 py-3 text-sm">
                    <ol className="mb-2 list-decimal ps-5">
                      {rx.items.map((it) => (
                        <li key={it.id}>
                          <b>{it.drugName}</b> {it.dose}
                        </li>
                      ))}
                    </ol>
                    <div className="no-print flex gap-2">
                      <Link href={`/prescriptions/${rx.id}/print`} className="btn-secondary btn-sm">
                        <Icon name="printer" /> {t.common.print}
                      </Link>
                      {write && (
                        <Link href={`/prescriptions/new?visit=${visit.id}&from=${rx.id}`} className="btn-secondary btn-sm">
                          {t.common.edit}
                        </Link>
                      )}
                      {write && (
                        <form action={deletePrescription}>
                          <input type="hidden" name="id" value={rx.id} />
                          <button className="btn-danger btn-sm">{t.common.delete}</button>
                        </form>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {write && (
            <details className="no-print text-sm text-slate-400">
              <summary className="cursor-pointer">{t.common.delete}</summary>
              <form action={deleteVisit} className="mt-2">
                <input type="hidden" name="id" value={visit.id} />
                <button className="btn-danger btn-sm">{t.common.delete}</button>
              </form>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
