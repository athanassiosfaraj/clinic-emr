import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { prescriptions } from "@/db/schema";
import { audit, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { ageFrom, fileNo, fmtDate } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { PrintButton } from "@/components/print-button";

export default async function PrintRx({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("clinical:read");
  const { t, locale } = await getT();
  const { id } = await params;
  const rx = await db.query.prescriptions.findFirst({
    where: eq(prescriptions.id, Number(id)),
    with: { items: true, patient: true, doctor: { columns: { name: true } }, visit: { columns: { diagnosis: true } } },
  });
  if (!rx) notFound();
  const s = await getSettings();
  await audit(user.id, "print", "prescription", rx.id);
  const age = ageFrom(rx.patient.dateOfBirth);
  const items = rx.items.sort((a, b) => a.position - b.position);

  return (
    <div className="mx-auto max-w-[148mm]">
      <style>{`@media print { @page { size: A5; margin: 8mm; } }`}</style>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <PrintButton label={t.rx.printRx} />
        <Link className="btn-secondary" href={rx.visitId ? `/patients/${rx.patientId}/visits/${rx.visitId}` : `/patients/${rx.patientId}?tab=prescriptions`}>
          {t.common.back}
        </Link>
      </div>
      <article className="flex min-h-[190mm] flex-col bg-white p-6 shadow-sm ring-1 ring-slate-200 print:min-h-[190mm] print:p-0 print:shadow-none print:ring-0">
        <header className="flex items-start justify-between gap-4 border-b-2 border-brand-600 pb-3">
          <div dir="rtl" className="text-right">
            <div className="text-lg font-bold text-brand-800">{s.nameAr}</div>
            {s.doctorName && <div className="font-semibold">{s.doctorName}</div>}
            {s.specialty && <div className="text-xs text-slate-600">{s.specialty}</div>}
          </div>
          <div className="text-3xl text-brand-600">✚</div>
          <div dir="ltr" className="text-left">
            <div className="text-lg font-bold text-brand-800">{s.name}</div>
            {rx.doctor?.name && <div className="text-xs text-slate-600">{rx.doctor.name}</div>}
          </div>
        </header>
        <section className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs print:bg-white print:border print:border-slate-300">
          <div className="col-span-2">
            {t.rx.patientName}: <b className="text-sm">{rx.patient.fullName}</b>
          </div>
          <div>
            {t.common.date}: <b>{fmtDate(rx.createdAt, locale)}</b>
          </div>
          <div>
            {t.patients.fileNo}: <b className="font-mono">{fileNo(rx.patientId)}</b>
          </div>
          <div>{age !== null && <>{t.patients.age}: <b>{age} {t.common.years}</b></>}</div>
          <div>{rx.patient.allergies && <span className="font-bold text-red-700">⚠ {rx.patient.allergies}</span>}</div>
          {rx.visit?.diagnosis && (
            <div className="col-span-3">
              {t.visits.diagnosis}: <b>{rx.visit.diagnosis}</b>
            </div>
          )}
        </section>
        <div className="mt-4 font-serif text-3xl font-bold italic text-brand-700" dir="ltr">
          R<sub className="text-xl">x</sub>
        </div>
        <ol className="mt-2 flex-1 space-y-3">
          {items.map((it, i) => (
            <li key={it.id} className="flex gap-3">
              <span className="font-bold text-brand-700">{i + 1}.</span>
              <div>
                <div className="font-bold" dir="auto">
                  {it.drugName}
                </div>
                <div className="text-sm text-slate-700" dir="auto">
                  {[it.dose, it.frequency, it.duration].filter(Boolean).join(" — ")}
                </div>
                {it.instructions && (
                  <div className="text-xs text-slate-500" dir="auto">
                    {it.instructions}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
        {rx.notes && <p className="mt-4 whitespace-pre-wrap text-sm">{rx.notes}</p>}
        <div className="mt-8 flex justify-end">
          <div className="w-40 border-t border-slate-400 pt-1 text-center text-xs text-slate-500">{t.rx.signature}</div>
        </div>
        <footer className="mt-4 border-t border-slate-300 pt-2 text-center text-[11px] text-slate-600">
          {[s.address, s.phone].filter(Boolean).join(" · ")}
          {s.rxFooter && <div className="whitespace-pre-wrap">{s.rxFooter}</div>}
        </footer>
      </article>
    </div>
  );
}
