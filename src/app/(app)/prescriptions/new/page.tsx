import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { drugs, patients, prescriptions, visits } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { PageHeader } from "@/components/ui";
import { PatientBanner } from "../../patients/[id]/visits/patient-banner";
import { RxEditor } from "./rx-editor";

export default async function NewPrescription({ searchParams }: { searchParams: Promise<{ visit?: string; patient?: string; from?: string }> }) {
  await requireUser("clinical:write");
  const { t, locale } = await getT();
  const sp = await searchParams;
  const visit = sp.visit ? await db.query.visits.findFirst({ where: eq(visits.id, Number(sp.visit)) }) : undefined;
  const patientId = visit?.patientId ?? Number(sp.patient);
  const patient = patientId ? await db.query.patients.findFirst({ where: eq(patients.id, patientId) }) : undefined;
  if (!patient) notFound();
  const from = sp.from ? await db.query.prescriptions.findFirst({ where: eq(prescriptions.id, Number(sp.from)), with: { items: true } }) : undefined;
  const saved = await db.select().from(drugs).orderBy(asc(drugs.name));
  const initial = from?.patientId === patient.id ? from.items.sort((a, b) => a.position - b.position) : [];
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t.rx.new} />
      <PatientBanner patient={patient} t={t} locale={locale} />
      <RxEditor
        t={t}
        patientId={patient.id}
        visitId={visit?.id ?? null}
        replaceId={from && from.visitId === visit?.id ? from.id : null}
        initialNotes={from?.notes ?? ""}
        initialItems={initial.map((i) => ({
          drugName: i.drugName,
          dose: i.dose ?? "",
          frequency: i.frequency ?? "",
          duration: i.duration ?? "",
          instructions: i.instructions ?? "",
        }))}
        savedDrugs={saved.map((d) => ({
          name: d.name,
          dose: d.defaultDose ?? "",
          frequency: d.defaultFrequency ?? "",
          duration: d.defaultDuration ?? "",
          instructions: d.defaultInstructions ?? "",
        }))}
      />
    </div>
  );
}
