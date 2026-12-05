"use client";

import { useActionState } from "react";
import { createAppointment } from "@/app/actions/appointments";
import type { Dictionary } from "@/lib/i18n/en";
import { PatientPicker } from "@/components/patient-picker";
import type { PatientHit } from "@/app/actions/search";

function localInput(iso: string) {
  const d = new Date(iso);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function AppointmentForm({
  t,
  doctors,
  defaultDoctor,
  patient,
  start,
  minutes,
  walkIn,
}: {
  t: Dictionary;
  doctors: { id: number; name: string }[];
  defaultDoctor?: number;
  patient: PatientHit | null;
  start: string;
  minutes: number;
  walkIn: boolean;
}) {
  const [state, action, pending] = useActionState(createAppointment, undefined);
  const a = t.appointments;
  return (
    <form action={action} className="card card-body flex flex-col gap-4">
      {walkIn && <input type="hidden" name="walkIn" value="1" />}
      <div className="field">
        <label>{a.patient} *</label>
        <PatientPicker initial={patient} placeholder={a.selectPatient} newLabel={t.patients.new} />
        {state?.error === "patient" && <span className="text-xs text-red-600">{t.common.required}</span>}
      </div>
      {!walkIn && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="field">
            <label htmlFor="startsAt">{a.startsAt} *</label>
            <input id="startsAt" name="startsAt" type="datetime-local" required defaultValue={localInput(start)} step={300} />
          </div>
          <div className="field">
            <label htmlFor="durationMinutes">{a.duration}</label>
            <input id="durationMinutes" name="durationMinutes" type="number" min={5} step={5} defaultValue={minutes} />
          </div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="type">{a.type}</label>
          <select id="type" name="type" defaultValue="new">
            {(Object.keys(a.types) as (keyof typeof a.types)[]).map((k) => (
              <option key={k} value={k}>
                {a.types[k]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="doctorId">{a.doctor}</label>
          <select id="doctorId" name="doctorId" defaultValue={defaultDoctor}>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="notes">{t.common.notes}</label>
        <input id="notes" name="notes" />
      </div>
      <div>
        <button className="btn-primary" disabled={pending}>
          {t.common.save}
        </button>
      </div>
    </form>
  );
}
