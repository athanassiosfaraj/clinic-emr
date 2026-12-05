import Link from "next/link";
import { and, asc, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import { appointments } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { dayRange, fmtDate, isoDay } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { AppointmentList } from "@/components/appointment-list";
import { Card, PageHeader } from "@/components/ui";
import { Icon } from "@/components/icon";
import { DateJump } from "@/components/date-jump";

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const user = await requireUser("appointments");
  const { t, locale } = await getT();
  const sp = await searchParams;
  const day = sp.day && /^\d{4}-\d{2}-\d{2}$/.test(sp.day) ? sp.day : isoDay();
  const { start, end } = dayRange(day);
  const prev = new Date(start);
  prev.setDate(prev.getDate() - 1);
  const settings = await getSettings();

  // Week strip with counts
  const weekStart = new Date(start);
  weekStart.setDate(weekStart.getDate() - 3);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const [rows, week] = await Promise.all([
    db.query.appointments.findMany({
      where: and(gte(appointments.startsAt, start), lt(appointments.startsAt, end)),
      orderBy: asc(appointments.startsAt),
      with: { patient: { columns: { id: true, fullName: true, phone: true } }, doctor: { columns: { name: true } } },
    }),
    db
      .select({ startsAt: appointments.startsAt, status: appointments.status })
      .from(appointments)
      .where(and(gte(appointments.startsAt, weekStart), lt(appointments.startsAt, weekEnd))),
  ]);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    const key = isoDay(d);
    return { key, d, count: week.filter((w) => isoDay(w.startsAt) === key && w.status !== "cancelled").length };
  });
  const clinicName = locale === "ar" ? settings.nameAr : settings.name;
  const tag = locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB";

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={t.appointments.title}
        subtitle={fmtDate(start, locale)}
        actions={
          <>
            <Link href={`/appointments/new?day=${day}`} className="btn-primary">
              <Icon name="plus" /> {t.appointments.new}
            </Link>
            <Link href="/appointments/new?walkin=1" className="btn-secondary">
              {t.appointments.walkIn}
            </Link>
          </>
        }
      />
      <div className="no-print mb-4 flex items-center gap-2">
        <Link href={`/appointments?day=${isoDay(prev)}`} className="btn-secondary btn-sm" aria-label={t.common.previous}>
          <span className="rtl:rotate-180">‹</span>
        </Link>
        <div className="grid flex-1 grid-cols-7 gap-1.5">
          {days.map((d) => (
            <Link
              key={d.key}
              href={`/appointments?day=${d.key}`}
              className={`rounded-xl border px-1 py-2 text-center text-xs transition ${
                d.key === day ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white hover:border-brand-200"
              }`}
            >
              <div className="truncate font-medium">{d.d.toLocaleDateString(tag, { weekday: "short" })}</div>
              <div className="text-lg font-bold">{d.d.getDate()}</div>
              <div className={d.key === day ? "text-brand-100" : "text-slate-400"}>{d.count || "·"}</div>
            </Link>
          ))}
        </div>
        <Link href={`/appointments?day=${isoDay(end)}`} className="btn-secondary btn-sm" aria-label={t.common.next}>
          <span className="rtl:rotate-180">›</span>
        </Link>
        <div className="hidden sm:block">
          <DateJump value={day} basePath="/appointments" />
        </div>
        <Link href="/appointments" className="btn-secondary btn-sm">
          {t.common.today}
        </Link>
      </div>
      <Card bodyClass="">
        <AppointmentList rows={rows} t={t} locale={locale} clinicName={clinicName} canStartVisit={can(user.role, "clinical:write")} />
      </Card>
    </div>
  );
}
