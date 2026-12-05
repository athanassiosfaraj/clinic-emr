"use client";

import { useActionState } from "react";
import { savePatient } from "@/app/actions/patients";
import type { Dictionary } from "@/lib/i18n/en";
import type { Patient } from "@/db/schema";

const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function PatientForm({ t, patient, clinical }: { t: Dictionary; patient?: Patient; clinical: boolean }) {
  const [state, action, pending] = useActionState(savePatient, undefined);
  const p = t.patients;
  const v = (k: keyof Patient) => (patient?.[k] as string | null | undefined) ?? "";
  return (
    <form action={action} className="flex flex-col gap-6">
      {patient && <input type="hidden" name="id" value={patient.id} />}
      {state?.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error === "nationalId" ? p.duplicateNationalId : `${p.fullName}: ${t.common.required}`}
        </div>
      )}
      <section className="card card-body">
        <h2 className="section-title mb-4">{p.basicInfo}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="field sm:col-span-2">
            <label htmlFor="fullName">{p.fullName} *</label>
            <input id="fullName" name="fullName" defaultValue={v("fullName")} required autoFocus />
          </div>
          <div className="field">
            <label htmlFor="gender">{p.gender}</label>
            <select id="gender" name="gender" defaultValue={v("gender")}>
              <option value="">—</option>
              <option value="male">{p.male}</option>
              <option value="female">{p.female}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="phone">{p.phone}</label>
            <input id="phone" name="phone" type="tel" dir="ltr" defaultValue={v("phone")} />
          </div>
          <div className="field">
            <label htmlFor="phone2">{p.phone2}</label>
            <input id="phone2" name="phone2" type="tel" dir="ltr" defaultValue={v("phone2")} />
          </div>
          <div className="field">
            <label htmlFor="dateOfBirth">{p.dateOfBirth}</label>
            <input id="dateOfBirth" name="dateOfBirth" type="date" defaultValue={v("dateOfBirth")} />
          </div>
          <div className="field">
            <label htmlFor="nationalId">{p.nationalId}</label>
            <input id="nationalId" name="nationalId" dir="ltr" inputMode="numeric" maxLength={14} defaultValue={v("nationalId")} />
          </div>
          <div className="field">
            <label htmlFor="occupation">{p.occupation}</label>
            <input id="occupation" name="occupation" defaultValue={v("occupation")} />
          </div>
          <div className="field">
            <label htmlFor="maritalStatus">{p.maritalStatus}</label>
            <input id="maritalStatus" name="maritalStatus" defaultValue={v("maritalStatus")} />
          </div>
          <div className="field sm:col-span-2 lg:col-span-3">
            <label htmlFor="address">{p.address}</label>
            <input id="address" name="address" defaultValue={v("address")} />
          </div>
          <div className="field sm:col-span-2 lg:col-span-3">
            <label htmlFor="notes">{t.common.notes}</label>
            <textarea id="notes" name="notes" defaultValue={v("notes")} />
          </div>
        </div>
      </section>

      {clinical && (
        <section className="card card-body">
          <h2 className="section-title mb-4">{p.medicalInfo}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field">
              <label htmlFor="bloodType">{p.bloodType}</label>
              <select id="bloodType" name="bloodType" defaultValue={v("bloodType")}>
                <option value="">—</option>
                {BLOOD.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="allergies" className="text-red-700">
                {p.allergies}
              </label>
              <input id="allergies" name="allergies" defaultValue={v("allergies")} className="border-red-200" />
            </div>
            {(["chronicConditions", "currentMedications", "medicalHistory", "surgicalHistory", "familyHistory"] as const).map((k) => (
              <div className="field" key={k}>
                <label htmlFor={k}>{p[k]}</label>
                <textarea id={k} name={k} defaultValue={v(k)} />
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={pending}>
          {t.common.save}
        </button>
        {!patient && (
          <button className="btn-secondary" name="next" value="appointment" disabled={pending}>
            {t.common.save} + {t.patients.newAppointment}
          </button>
        )}
      </div>
    </form>
  );
}
