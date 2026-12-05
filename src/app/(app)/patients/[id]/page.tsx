import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { appointments, attachments, invoices, patients, prescriptions, visits } from "@/db/schema";
import { audit, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { ageFrom, fileNo, fmtDate, fmtDateTime, fmtMoney, isoDay, waNumber } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { invoiceStatus, statusKey } from "@/lib/billing";
import { deleteAttachment, deletePatient, uploadAttachment } from "@/app/actions/patients";
import { Alert, Card, Empty, StatusBadge } from "@/components/ui";
import { Icon } from "@/components/icon";

type Tab = "overview" | "visits" | "prescriptions" | "invoices" | "appointments" | "files";

export default async function PatientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; error?: string }>;
}) {
  const user = await requireUser("patients");
  const { t, locale } = await getT();
  const { id } = await params;
  const sp = await searchParams;
  const patient = await db.query.patients.findFirst({ where: eq(patients.id, Number(id)) });
  if (!patient) notFound();
  const settings = await getSettings();
  await audit(user.id, "view", "patient", patient.id);

  const clinical = can(user.role, "clinical:read");
  const billing = can(user.role, "billing");
  const tabs: { key: Tab; label: string; show: boolean }[] = [
    { key: "overview", label: t.patients.overview, show: true },
    { key: "visits", label: t.patients.visits, show: clinical },
    { key: "prescriptions", label: t.patients.prescriptions, show: clinical },
    { key: "invoices", label: t.patients.invoices, show: billing },
    { key: "appointments", label: t.patients.appointments, show: true },
    { key: "files", label: t.patients.files, show: true },
  ];
  const visible = tabs.filter((x) => x.show);
  const tab: Tab = visible.some((x) => x.key === sp.tab) ? (sp.tab as Tab) : "overview";

  const [visitList, rxList, invoiceList, apptList, files] = await Promise.all([
    clinical
      ? db.query.visits.findMany({ where: eq(visits.patientId, patient.id), orderBy: desc(visits.visitDate), with: { doctor: { columns: { name: true } } } })
      : Promise.resolve([]),
    clinical && tab === "prescriptions"
      ? db.query.prescriptions.findMany({ where: eq(prescriptions.patientId, patient.id), orderBy: desc(prescriptions.createdAt), with: { items: true } })
      : Promise.resolve([]),
    billing ? db.query.invoices.findMany({ where: eq(invoices.patientId, patient.id), orderBy: desc(invoices.issuedAt) }) : Promise.resolve([]),
    db.query.appointments.findMany({ where: eq(appointments.patientId, patient.id), orderBy: desc(appointments.startsAt), limit: 50 }),
    db.query.attachments.findMany({ where: eq(attachments.patientId, patient.id), orderBy: desc(attachments.createdAt) }),
  ]);

  const age = ageFrom(patient.dateOfBirth);
  const wa = waNumber(patient.phone);
  const balance = invoiceList.filter((i) => !i.voided).reduce((s, i) => s + (i.total - i.paid), 0);

  return (
    <div className="mx-auto max-w-7xl">
      {sp.error === "hasInvoices" && <Alert tone="error">{locale === "ar" ? "لا يمكن حذف مريض له فواتير." : "A patient with invoices can't be deleted."}</Alert>}
      {sp.error === "file" && <Alert tone="error">{locale === "ar" ? "الملف كبير جداً أو نوعه غير مدعوم (صور أو PDF حتى ١٥ ميجا)." : "File too large or unsupported (images or PDF up to 15 MB)."}</Alert>}

      {/* Header */}
      <div className="card card-body mb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-700">
              {patient.fullName.trim().charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{patient.fullName}</h1>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                <span>
                  {t.patients.fileNo}: <b className="font-mono">{fileNo(patient.id)}</b>
                </span>
                {patient.gender && <span>{t.patients[patient.gender]}</span>}
                {age !== null && (
                  <span>
                    {age} {t.common.years}
                  </span>
                )}
                {patient.phone && (
                  <a href={`tel:${patient.phone}`} dir="ltr" className="hover:text-brand-700">
                    {patient.phone}
                  </a>
                )}
                {patient.bloodType && <span className="badge bg-red-50 text-red-700">{patient.bloodType}</span>}
              </div>
            </div>
          </div>
          <div className="no-print flex flex-wrap gap-2">
            {can(user.role, "clinical:write") && (
              <Link href={`/patients/${patient.id}/visits/new`} className="btn-primary">
                <Icon name="stethoscope" /> {t.patients.newVisit}
              </Link>
            )}
            <Link href={`/appointments/new?patient=${patient.id}`} className="btn-secondary">
              <Icon name="calendar" /> {t.patients.newAppointment}
            </Link>
            {billing && (
              <Link href={`/billing/new?patient=${patient.id}`} className="btn-secondary">
                <Icon name="wallet" /> {t.patients.newInvoice}
              </Link>
            )}
            {wa && (
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="btn-secondary">
                {t.patients.whatsapp}
              </a>
            )}
            <Link href={`/patients/${patient.id}/edit`} className="btn-secondary">
              {t.common.edit}
            </Link>
          </div>
        </div>
        {clinical && (
          <div className="mt-4 flex flex-wrap gap-2">
            <span className={`badge ${patient.allergies ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-600"}`}>
              <Icon name="alert" className="me-1 h-3.5 w-3.5" />
              {t.patients.allergies}: {patient.allergies || t.patients.noAllergies}
            </span>
            {patient.chronicConditions && (
              <span className="badge bg-amber-100 text-amber-900">
                {t.patients.chronicConditions}: {patient.chronicConditions}
              </span>
            )}
            {billing && balance > 0 && (
              <span className="badge bg-rose-100 text-rose-800">
                {t.patients.balance}: {fmtMoney(balance, settings.currency, locale)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <nav className="no-print mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {visible.map((x) => (
          <Link
            key={x.key}
            href={`/patients/${patient.id}?tab=${x.key}`}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${
              tab === x.key ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {x.label}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card title={t.patients.basicInfo}>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {(
                [
                  [t.patients.dateOfBirth, fmtDate(patient.dateOfBirth, locale)],
                  [t.patients.nationalId, patient.nationalId],
                  [t.patients.phone2, patient.phone2],
                  [t.patients.occupation, patient.occupation],
                  [t.patients.maritalStatus, patient.maritalStatus],
                  [t.patients.address, patient.address],
                  [t.patients.registered, fmtDate(patient.createdAt, locale)],
                ] as const
              ).map(([k, val]) => (
                <div key={k}>
                  <dt className="text-xs text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-800">{val || "—"}</dd>
                </div>
              ))}
            </dl>
            {patient.notes && <p className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm">{patient.notes}</p>}
          </Card>
          {clinical && (
            <Card title={t.patients.medicalInfo} className="lg:col-span-2">
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                {(["currentMedications", "medicalHistory", "surgicalHistory", "familyHistory"] as const).map((k) => (
                  <div key={k}>
                    <dt className="text-xs text-slate-500">{t.patients[k]}</dt>
                    <dd className="whitespace-pre-wrap font-medium text-slate-800">{patient[k] || "—"}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}
          {clinical && (
            <Card title={t.patients.visits} className="lg:col-span-3" bodyClass="">
              <VisitTable rows={visitList.slice(0, 5)} t={t} locale={locale} patientId={patient.id} />
            </Card>
          )}
        </div>
      )}

      {tab === "visits" && (
        <Card bodyClass="">
          <VisitTable rows={visitList} t={t} locale={locale} patientId={patient.id} />
        </Card>
      )}

      {tab === "prescriptions" && (
        <div className="grid gap-4 md:grid-cols-2">
          {rxList.length === 0 && (
            <Card>
              <Empty>{t.common.noResults}</Empty>
            </Card>
          )}
          {rxList.map((rx) => (
            <Card
              key={rx.id}
              title={fmtDate(rx.createdAt, locale)}
              actions={
                <Link href={`/prescriptions/${rx.id}/print`} className="btn-secondary btn-sm">
                  <Icon name="printer" /> {t.common.print}
                </Link>
              }
            >
              <ol className="list-decimal space-y-1 ps-5 text-sm">
                {rx.items.map((it) => (
                  <li key={it.id}>
                    <b>{it.drugName}</b> {[it.dose, it.frequency, it.duration].filter(Boolean).join(" · ")}
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>
      )}

      {tab === "invoices" && (
        <Card bodyClass="overflow-x-auto">
          {invoiceList.length === 0 ? (
            <Empty>{t.common.noResults}</Empty>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>{t.billing.invoiceNo}</th>
                  <th>{t.common.date}</th>
                  <th>{t.billing.total}</th>
                  <th>{t.billing.paid}</th>
                  <th>{t.common.status}</th>
                </tr>
              </thead>
              <tbody>
                {invoiceList.map((inv) => {
                  const st = invoiceStatus(inv);
                  return (
                    <tr key={inv.id}>
                      <td>
                        <Link href={`/billing/${inv.id}`} className="font-mono font-semibold text-brand-700">
                          {fileNo(inv.id)}
                        </Link>
                      </td>
                      <td>{fmtDate(inv.issuedAt, locale)}</td>
                      <td>{fmtMoney(inv.total, settings.currency, locale)}</td>
                      <td>{fmtMoney(inv.paid, settings.currency, locale)}</td>
                      <td>
                        <StatusBadge status={st} label={t.billing[statusKey(st)]} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {tab === "appointments" && (
        <Card bodyClass="overflow-x-auto">
          {apptList.length === 0 ? (
            <Empty>{t.common.noResults}</Empty>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>{t.appointments.startsAt}</th>
                  <th>{t.appointments.type}</th>
                  <th>{t.common.status}</th>
                  <th>{t.common.notes}</th>
                </tr>
              </thead>
              <tbody>
                {apptList.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link href={`/appointments?day=${isoDay(a.startsAt)}`} className="hover:text-brand-700">
                        {fmtDateTime(a.startsAt, locale)}
                      </Link>
                    </td>
                    <td>{t.appointments.types[a.type]}</td>
                    <td>
                      <StatusBadge status={a.status} label={t.appointments.statuses[a.status]} />
                    </td>
                    <td className="text-slate-500">{a.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {tab === "files" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card title={t.patients.uploadFile}>
            <form action={uploadAttachment} className="flex flex-col gap-3">
              <input type="hidden" name="patientId" value={patient.id} />
              <div className="field">
                <label htmlFor="title">{t.patients.fileTitle}</label>
                <input id="title" name="title" />
              </div>
              <div className="field">
                <label htmlFor="file">{t.patients.chooseFile}</label>
                <input id="file" name="file" type="file" accept="image/*,application/pdf" required className="text-sm" />
              </div>
              <button className="btn-primary">{t.patients.upload}</button>
            </form>
          </Card>
          <Card title={t.patients.files} className="lg:col-span-2" bodyClass="">
            {files.length === 0 ? (
              <Empty>{t.common.noResults}</Empty>
            ) : (
              <ul className="divide-y divide-slate-100">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                    <Icon name="file" className="h-5 w-5 text-slate-400" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{f.title}</div>
                      <div className="text-xs text-slate-500">
                        {fmtDate(f.createdAt, locale)} · {(f.sizeBytes / 1024).toFixed(0)} KB
                      </div>
                    </div>
                    <a href={`/api/files/${f.id}`} target="_blank" className="btn-secondary btn-sm">
                      {t.patients.download}
                    </a>
                    {can(user.role, "clinical:write") && (
                      <form action={deleteAttachment}>
                        <input type="hidden" name="id" value={f.id} />
                        <button className="btn-danger btn-sm">{t.common.delete}</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {can(user.role, "users") && (
        <details className="no-print mt-8 text-sm text-slate-400">
          <summary className="cursor-pointer">{t.common.delete}</summary>
          <form action={deletePatient} className="mt-2 flex items-center gap-2">
            <input type="hidden" name="id" value={patient.id} />
            <span>{locale === "ar" ? "سيتم حذف كل بيانات المريض نهائياً." : "This permanently deletes all of this patient's records."}</span>
            <button className="btn-danger btn-sm">{t.common.delete}</button>
          </form>
        </details>
      )}
    </div>
  );
}

function VisitTable({
  rows,
  t,
  locale,
  patientId,
}: {
  rows: { id: number; visitDate: Date; complaint: string | null; diagnosis: string | null; doctor: { name: string } | null }[];
  t: Awaited<ReturnType<typeof getT>>["t"];
  locale: "ar" | "en";
  patientId: number;
}) {
  if (rows.length === 0) return <Empty>{t.common.noResults}</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <thead>
          <tr>
            <th>{t.common.date}</th>
            <th>{t.visits.complaint}</th>
            <th>{t.visits.diagnosis}</th>
            <th>{t.visits.doctor}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((v) => (
            <tr key={v.id} className="hover:bg-slate-50">
              <td>
                <Link href={`/patients/${patientId}/visits/${v.id}`} className="font-semibold text-brand-700">
                  {fmtDate(v.visitDate, locale)}
                </Link>
              </td>
              <td className="max-w-xs truncate">{v.complaint}</td>
              <td className="max-w-xs truncate">{v.diagnosis}</td>
              <td className="text-slate-500">{v.doctor?.name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
