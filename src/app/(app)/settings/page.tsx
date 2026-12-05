import { asc } from "drizzle-orm";
import { db } from "@/db";
import { drugs, services } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";
import { deleteDrug, saveClinicSettings, saveDrug, saveService, toggleService } from "@/app/actions/settings";
import { Alert, Card, PageHeader } from "@/components/ui";
import { PasswordForm } from "./password-form";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await requireUser();
  const { t } = await getT();
  const { saved } = await searchParams;
  const st = t.settings;
  const canSettings = can(user.role, "settings");
  const canDrugs = can(user.role, "clinical:write");
  const [s, svc, drugList] = await Promise.all([
    getSettings(),
    canSettings ? db.select().from(services).orderBy(asc(services.name)) : Promise.resolve([]),
    canDrugs ? db.select().from(drugs).orderBy(asc(drugs.name)) : Promise.resolve([]),
  ]);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={st.title} />
      {saved && <Alert tone="success">{t.common.saved}</Alert>}
      <div className="flex flex-col gap-6">
        {canSettings && (
          <Card title={st.clinic}>
            <form action={saveClinicSettings} className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["nameAr", st.clinicNameAr, s.nameAr],
                  ["name", st.clinicName, s.name],
                  ["doctorName", st.doctorName, s.doctorName],
                  ["specialty", st.specialty, s.specialty],
                  ["address", st.address, s.address],
                  ["phone", st.phone, s.phone],
                  ["currency", st.currency, s.currency],
                  ["defaultAppointmentMinutes", st.defaultMinutes, String(s.defaultAppointmentMinutes)],
                ] as const
              ).map(([k, label, val]) => (
                <div className="field" key={k}>
                  <label htmlFor={k}>{label}</label>
                  <input id={k} name={k} defaultValue={val} type={k === "defaultAppointmentMinutes" ? "number" : "text"} />
                </div>
              ))}
              <div className="field sm:col-span-2">
                <label htmlFor="rxFooter">{st.rxFooter}</label>
                <textarea id="rxFooter" name="rxFooter" defaultValue={s.rxFooter} rows={2} />
              </div>
              <div>
                <button className="btn-primary">{t.common.save}</button>
              </div>
            </form>
          </Card>
        )}

        {canSettings && (
          <Card title={st.services} bodyClass="">
            <table className="table">
              <thead>
                <tr>
                  <th>{st.serviceName}</th>
                  <th className="w-40">{st.price}</th>
                  <th className="w-48" />
                </tr>
              </thead>
              <tbody>
                {svc.map((x) => (
                  <tr key={x.id} className={x.active ? "" : "opacity-50"}>
                    <td colSpan={3} className="!p-0">
                      <div className="flex items-center gap-2 px-4 py-2">
                        <form action={saveService} className="flex flex-1 items-center gap-2">
                          <input type="hidden" name="id" value={x.id} />
                          <input name="name" defaultValue={x.name} className="flex-1" />
                          <input name="price" type="number" step="0.01" defaultValue={x.price} className="!w-32" />
                          <button className="btn-secondary btn-sm">{t.common.save}</button>
                        </form>
                        <form action={toggleService}>
                          <input type="hidden" name="id" value={x.id} />
                          <button className="btn-secondary btn-sm">{x.active ? t.common.inactive : t.common.active}</button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={3} className="!p-0">
                    <form action={saveService} className="flex items-center gap-2 bg-slate-50 px-4 py-3">
                      <input name="name" placeholder={st.serviceName} className="flex-1" required />
                      <input name="price" type="number" step="0.01" placeholder={st.price} className="!w-32" required />
                      <button className="btn-primary btn-sm">+ {t.common.add}</button>
                    </form>
                  </td>
                </tr>
              </tbody>
            </table>
          </Card>
        )}

        {canDrugs && (
          <Card title={st.drugs} bodyClass="">
            <form action={saveDrug} className="grid grid-cols-2 gap-2 border-b border-slate-100 bg-slate-50 p-4 md:grid-cols-6">
              <input name="name" placeholder={st.drugName} required className="col-span-2" dir="auto" />
              <input name="defaultDose" placeholder={t.rx.dose} dir="auto" />
              <input name="defaultFrequency" placeholder={t.rx.frequency} dir="auto" />
              <input name="defaultDuration" placeholder={t.rx.duration} dir="auto" />
              <button className="btn-primary btn-sm">+ {t.common.add}</button>
            </form>
            <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto text-sm">
              {drugList.map((d) => (
                <li key={d.id} className="flex items-center justify-between px-4 py-2">
                  <span>
                    <b dir="auto">{d.name}</b>{" "}
                    <span className="text-slate-500">{[d.defaultDose, d.defaultFrequency, d.defaultDuration].filter(Boolean).join(" · ")}</span>
                  </span>
                  <form action={deleteDrug}>
                    <input type="hidden" name="id" value={d.id} />
                    <button className="text-slate-400 hover:text-red-600">✕</button>
                  </form>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card title={`${st.myAccount} · ${st.changePassword}`}>
          <PasswordForm t={t} />
        </Card>
      </div>
    </div>
  );
}
