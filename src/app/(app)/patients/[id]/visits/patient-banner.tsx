import Link from "next/link";
import type { Patient } from "@/db/schema";
import type { Dictionary, Locale } from "@/lib/i18n";
import { ageFrom, fileNo } from "@/lib/format";
import { Icon } from "@/components/icon";

export function PatientBanner({ patient, t }: { patient: Patient; t: Dictionary; locale: Locale }) {
  const age = ageFrom(patient.dateOfBirth);
  return (
    <div className="card card-body mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
      <Link href={`/patients/${patient.id}`} className="text-lg font-bold text-slate-900 hover:text-brand-700">
        {patient.fullName}
      </Link>
      <span className="text-sm text-slate-500">
        #{fileNo(patient.id)}
        {patient.gender ? ` · ${t.patients[patient.gender]}` : ""}
        {age !== null ? ` · ${age} ${t.common.years}` : ""}
      </span>
      <span className={`badge ${patient.allergies ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-600"}`}>
        <Icon name="alert" className="me-1 h-3.5 w-3.5" />
        {t.patients.allergies}: {patient.allergies || t.patients.noAllergies}
      </span>
      {patient.chronicConditions && <span className="badge bg-amber-100 text-amber-900">{patient.chronicConditions}</span>}
      {patient.currentMedications && (
        <span className="badge bg-sky-50 text-sky-800">
          {t.patients.currentMedications}: {patient.currentMedications}
        </span>
      )}
    </div>
  );
}
