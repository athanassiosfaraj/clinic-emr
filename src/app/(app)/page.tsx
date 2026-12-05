import Link from "next/link";
import { and, asc, between, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { appointments, patients, payments, visits } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { dayRange, fileNo, fmtDate, fmtMoney, isoDay } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { AppointmentList } from "@/components/appointment-list";
import { Alert, Card, Empty, PageHeader, Stat } from "@/components/ui";
import { Icon } from "@/components/icon";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { t, locale } = await getT();
  const { denied } = await searchParams;
  const settings = await getSettings();
  const today = isoDay();
  const { start, end } = dayRange(today);
  const monthStart = new Date(start.getFullYear(), start.getMonth(), 1);
  const in7 = new Date(start);
  in7.setDate(in7.getDate() + 7);

  const [todayAppts, [income], [newPatients], followUps] = await Promise.all([
    db.query.appointments.findMany({
      where: and(gte(appointments.startsAt, start), lt(appointments.startsAt, end)),
      orderBy: asc(appointments.startsAt),
      with: { patient: { columns: { id: true, fullName: true, phone: true } }, doctor: { columns: { name: true } } },
    }),
    db
      .select({ total: sql<number>`coalesce(sum(${payments.amount}),0)::float` })
      .from(payments)
      .where(and(gte(payments.paidAt, start), lt(payments.paidAt, end))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(patients)
      .where(gte(patients.createdAt, monthStart)),
    can(user.role, "clinical:read")
      ? db
          .select({ id: patients.id, fullName: patients.fullName, phone: patients.phone, followUpDate: visits.followUpDate })
          .from(visits)
          .innerJoin(patients, eq(patients.id, visits.patientId))
          .where(between(visits.followUpDate, today, isoDay(in7)))
          .orderBy(asc(visits.followUpDate))
          .limit(10)
      : Promise.resolve([]),
  ]);

  const count = (s: string) => todayAppts.filter((a) => a.status === s).length;
  const active = todayAppts.filter((a) => a.status !== "cancelled");
  const clinicName = locale === "ar" ? settings.nameAr : settings.name;

  return (
    <div className="mx-auto max-w-7xl">
      {denied && <Alert tone="warn">{t.common.denied}</Alert>}
      <PageHeader
        title={`${t.dashboard.welcome}${locale === "ar" ? "، " : ", "}${user.name}`}
        subtitle={fmtDate(new Date(), locale)}
        actions={
          <>
            {can(user.role, "appointments") && (
              <Link href="/appointments/new" className="btn-primary">
                <Icon name="plus" /> {t.appointments.new}
              </Link>
            )}
            {can(user.role, "patients") && (
              <Link href="/patients/new" className="btn-secondary">
                <Icon name="plus" /> {t.patients.new}
              </Link>
            )}
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label={t.dashboard.todayAppointments} value={active.length} href="/appointments" />
        <Stat label={t.dashboard.waiting} value={count("arrived")} tone="amber" />
        <Stat label={t.dashboard.seenToday} value={count("done")} tone="sky" />
        <Stat label={t.dashboard.noShows} value={count("no_show")} tone="rose" />
        {can(user.role, "billing") ? (
          <Stat label={t.dashboard.incomeToday} value={fmtMoney(income.total, settings.currency, locale)} tone="violet" href="/billing" />
        ) : (
          <Stat label={t.dashboard.newPatientsMonth} value={newPatients.count} tone="violet" />
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={t.dashboard.queue} className="lg:col-span-2" bodyClass="">
          <AppointmentList rows={todayAppts} t={t} locale={locale} clinicName={clinicName} canStartVisit={can(user.role, "clinical:write")} />
        </Card>
        <div className="flex flex-col gap-6">
          {can(user.role, "clinical:read") && (
            <Card title={t.dashboard.upcomingFollowUps} bodyClass="">
              {followUps.length === 0 ? (
                <Empty>{t.common.noResults}</Empty>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {followUps.map((f, i) => (
                    <li key={i} className="flex items-center justify-between px-5 py-2.5 text-sm">
                      <Link href={`/patients/${f.id}`} className="font-medium hover:text-brand-700">
                        {f.fullName} <span className="text-xs text-slate-400">#{fileNo(f.id)}</span>
                      </Link>
                      <span className="text-slate-500">{fmtDate(f.followUpDate, locale)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
          <Card title={t.dashboard.newPatientsMonth}>
            <div className="text-3xl font-bold text-brand-700">{newPatients.count}</div>
          </Card>
        </div>
      </div>
    </div>
  );
}
