import type { Dictionary } from "@/lib/i18n/en";
import type { Vitals } from "@/db/schema";
import { saveVisit } from "@/app/actions/visits";
import { isoLocalDateTime } from "@/lib/format";

type VisitValues = {
  id?: number;
  visitDate?: Date;
  doctorId?: number | null;
  complaint?: string | null;
  presentIllness?: string | null;
  examination?: string | null;
  vitals?: Vitals;
  investigations?: string | null;
  diagnosis?: string | null;
  icdCodes?: string | null;
  plan?: string | null;
  notes?: string | null;
  followUpDate?: string | null;
};

export function VisitForm({
  t,
  patientId,
  appointmentId,
  visit,
  doctors,
  currentUserId,
  readOnly,
}: {
  t: Dictionary;
  patientId: number;
  appointmentId?: number;
  visit?: VisitValues;
  doctors: { id: number; name: string }[];
  currentUserId: number;
  readOnly: boolean;
}) {
  const v = t.visits;
  const vit = visit?.vitals ?? {};
  const bmi = vit.weight && vit.height ? (vit.weight / (vit.height / 100) ** 2).toFixed(1) : null;
  const num = (name: keyof Vitals, label: string, step = "1") => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type="number" step={step} inputMode="decimal" defaultValue={vit[name] ?? ""} dir="ltr" />
    </div>
  );
  const area = (name: keyof VisitValues & string, label: string, rows = 3) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <textarea id={name} name={name} rows={rows} defaultValue={(visit?.[name] as string | null) ?? ""} />
    </div>
  );

  return (
    <form action={saveVisit}>
      <fieldset disabled={readOnly} className="flex flex-col gap-4">
        <input type="hidden" name="patientId" value={patientId} />
        {visit?.id && <input type="hidden" name="visitId" value={visit.id} />}
        {appointmentId && <input type="hidden" name="appointmentId" value={appointmentId} />}

        <section className="card card-body grid gap-4 sm:grid-cols-3">
          <div className="field">
            <label htmlFor="visitDate">{t.common.date}</label>
            <input id="visitDate" name="visitDate" type="datetime-local" defaultValue={isoLocalDateTime(visit?.visitDate ?? new Date())} />
          </div>
          <div className="field">
            <label htmlFor="doctorId">{v.doctor}</label>
            <select id="doctorId" name="doctorId" defaultValue={visit?.doctorId ?? currentUserId}>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="followUpDate">{v.followUpDate}</label>
            <input id="followUpDate" name="followUpDate" type="date" defaultValue={visit?.followUpDate ?? ""} />
          </div>
        </section>

        <section className="card card-body">
          <h2 className="section-title mb-3">
            {v.vitals} {bmi && <span className="badge ms-2 bg-brand-50 text-brand-700">{v.bmi}: {bmi}</span>}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <div className="field col-span-2">
              <label>{v.bp}</label>
              <div className="flex items-center gap-1" dir="ltr">
                <input name="bpSystolic" type="number" inputMode="numeric" placeholder="120" defaultValue={vit.bpSystolic ?? ""} aria-label="Systolic" />
                <span className="text-slate-400">/</span>
                <input name="bpDiastolic" type="number" inputMode="numeric" placeholder="80" defaultValue={vit.bpDiastolic ?? ""} aria-label="Diastolic" />
              </div>
            </div>
            {num("pulse", v.pulse)}
            {num("temperature", v.temperature, "0.1")}
            {num("spo2", v.spo2)}
            {num("respiratoryRate", v.respiratoryRate)}
            {num("weight", v.weight, "0.1")}
            {num("height", v.height, "0.1")}
            {num("bloodSugar", v.bloodSugar)}
          </div>
        </section>

        <section className="card card-body grid gap-4 lg:grid-cols-2">
          {area("complaint", v.complaint, 2)}
          {area("presentIllness", v.presentIllness)}
          {area("examination", v.examination)}
          {area("investigations", v.investigations)}
          <div className="flex flex-col gap-4">
            {area("diagnosis", v.diagnosis, 2)}
            <div className="field">
              <label htmlFor="icdCodes">{v.icdCodes}</label>
              <input id="icdCodes" name="icdCodes" dir="ltr" placeholder="J06.9, I10" defaultValue={visit?.icdCodes ?? ""} />
            </div>
          </div>
          {area("plan", v.plan)}
          <div className="lg:col-span-2">{area("notes", t.common.notes, 2)}</div>
        </section>

        {!readOnly && (
          <div className="no-print flex flex-wrap gap-2">
            <button className="btn-primary">{t.common.save}</button>
            <button className="btn-secondary" name="then" value="rx">
              {v.saveAndPrescribe}
            </button>
          </div>
        )}
      </fieldset>
    </form>
  );
}
