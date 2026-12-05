import Link from "next/link";
import { setAppointmentStatus } from "@/app/actions/appointments";
import type { Dictionary, Locale } from "@/lib/i18n";
import { fileNo, fmtDate, fmtTime, waNumber } from "@/lib/format";
import { Empty, StatusBadge } from "./ui";

export type ApptRow = {
  id: number;
  startsAt: Date;
  status: "scheduled" | "arrived" | "in_progress" | "done" | "cancelled" | "no_show";
  type: "new" | "follow_up" | "procedure" | "consultation";
  notes: string | null;
  patient: { id: number; fullName: string; phone: string | null };
  doctor: { name: string } | null;
};

function StatusButton({ id, status, label, primary }: { id: number; status: string; label: string; primary?: boolean }) {
  return (
    <form action={setAppointmentStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={`${primary ? "btn-primary" : "btn-secondary"} btn-sm`}>{label}</button>
    </form>
  );
}

export function AppointmentList({
  rows,
  t,
  locale,
  clinicName,
  canStartVisit,
}: {
  rows: ApptRow[];
  t: Dictionary;
  locale: Locale;
  clinicName: string;
  canStartVisit: boolean;
}) {
  if (rows.length === 0) return <Empty>{t.appointments.noneToday}</Empty>;
  return (
    <ul className="divide-y divide-slate-100">
      {rows.map((a, i) => {
        const wa = waNumber(a.patient.phone);
        const msg = t.appointments.reminderText
          .replace("{name}", a.patient.fullName)
          .replace("{clinic}", clinicName)
          .replace("{date}", fmtDate(a.startsAt, locale))
          .replace("{time}", fmtTime(a.startsAt, locale));
        return (
          <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">{i + 1}</div>
            <div className="w-16 shrink-0 text-sm font-semibold text-slate-700" dir="ltr">
              {fmtTime(a.startsAt, locale)}
            </div>
            <div className="min-w-0 flex-1">
              <Link href={`/patients/${a.patient.id}`} className="font-semibold text-slate-900 hover:text-brand-700">
                {a.patient.fullName}
              </Link>
              <div className="text-xs text-slate-500">
                #{fileNo(a.patient.id)} · {t.appointments.types[a.type]}
                {a.doctor ? ` · ${a.doctor.name}` : ""}
                {a.notes ? ` · ${a.notes}` : ""}
              </div>
            </div>
            <StatusBadge status={a.status} label={t.appointments.statuses[a.status]} />
            <div className="no-print flex flex-wrap items-center gap-1.5">
              {a.status === "scheduled" && <StatusButton id={a.id} status="arrived" label={t.appointments.markArrived} primary />}
              {(a.status === "arrived" || a.status === "scheduled") && canStartVisit && (
                <StatusButton id={a.id} status="in_progress" label={t.appointments.startVisit} primary={a.status === "arrived"} />
              )}
              {a.status === "in_progress" && <StatusButton id={a.id} status="done" label={t.appointments.markDone} primary />}
              {a.status === "scheduled" && <StatusButton id={a.id} status="no_show" label={t.appointments.markNoShow} />}
              {(a.status === "scheduled" || a.status === "arrived") && <StatusButton id={a.id} status="cancelled" label={t.appointments.cancelAppt} />}
              {a.status === "scheduled" && wa && (
                <a className="btn-secondary btn-sm" target="_blank" rel="noreferrer" href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`}>
                  {t.appointments.remind}
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
