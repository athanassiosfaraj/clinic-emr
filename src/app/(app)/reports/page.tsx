import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { appointments, invoiceItems, invoices, patients, payments, visits } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { fmtMoney, isoDay } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { Card, Empty, PageHeader, Stat, StatusBadge } from "@/components/ui";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireUser("reports");
  const { t, locale } = await getT();
  const sp = await searchParams;
  const now = new Date();
  const re = /^\d{4}-\d{2}-\d{2}$/;
  const from = sp.from && re.test(sp.from) ? sp.from : isoDay(new Date(now.getFullYear(), now.getMonth(), 1));
  const to = sp.to && re.test(sp.to) ? sp.to : isoDay(now);
  const start = new Date(from + "T00:00:00");
  const end = new Date(to + "T00:00:00");
  end.setDate(end.getDate() + 1);
  const s = await getSettings();
  const m = (n: number) => fmtMoney(n, s.currency, locale);
  const r = t.reports;

  const [[collected], [invoiced], [visitCount], [newPatients], topDx, topSvc, apptStatus, daily] = await Promise.all([
    db.select({ v: sql<number>`coalesce(sum(${payments.amount}),0)::float` }).from(payments).where(and(gte(payments.paidAt, start), lt(payments.paidAt, end))),
    db
      .select({ v: sql<number>`coalesce(sum(${invoices.total}),0)::float` })
      .from(invoices)
      .where(and(gte(invoices.issuedAt, start), lt(invoices.issuedAt, end), eq(invoices.voided, false))),
    db.select({ v: sql<number>`count(*)::int` }).from(visits).where(and(gte(visits.visitDate, start), lt(visits.visitDate, end))),
    db.select({ v: sql<number>`count(*)::int` }).from(patients).where(and(gte(patients.createdAt, start), lt(patients.createdAt, end))),
    db
      .select({ name: sql<string>`trim(${visits.diagnosis})`, n: sql<number>`count(*)::int` })
      .from(visits)
      .where(and(gte(visits.visitDate, start), lt(visits.visitDate, end), sql`coalesce(trim(${visits.diagnosis}),'') <> ''`))
      .groupBy(sql`trim(${visits.diagnosis})`)
      .orderBy(desc(sql`count(*)`))
      .limit(10),
    db
      .select({ name: invoiceItems.description, n: sql<number>`sum(${invoiceItems.quantity})::int`, total: sql<number>`sum(${invoiceItems.quantity} * ${invoiceItems.unitPrice})::float` })
      .from(invoiceItems)
      .innerJoin(invoices, eq(invoices.id, invoiceItems.invoiceId))
      .where(and(gte(invoices.issuedAt, start), lt(invoices.issuedAt, end), eq(invoices.voided, false)))
      .groupBy(invoiceItems.description)
      .orderBy(desc(sql`sum(${invoiceItems.quantity} * ${invoiceItems.unitPrice})`))
      .limit(10),
    db
      .select({ status: appointments.status, n: sql<number>`count(*)::int` })
      .from(appointments)
      .where(and(gte(appointments.startsAt, start), lt(appointments.startsAt, end)))
      .groupBy(appointments.status),
    db
      .select({ day: sql<string>`to_char(${payments.paidAt} at time zone ${process.env.TZ ?? "Africa/Cairo"}, 'YYYY-MM-DD')`, v: sql<number>`sum(${payments.amount})::float` })
      .from(payments)
      .where(and(gte(payments.paidAt, start), lt(payments.paidAt, end)))
      .groupBy(sql`1`)
      .orderBy(sql`1`),
  ]);
  const maxDaily = Math.max(1, ...daily.map((d) => d.v));

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={r.title} />
      <form className="no-print mb-4 flex flex-wrap items-end gap-2">
        <div className="field">
          <label htmlFor="from">{t.common.from}</label>
          <input id="from" type="date" name="from" defaultValue={from} />
        </div>
        <div className="field">
          <label htmlFor="to">{t.common.to}</label>
          <input id="to" type="date" name="to" defaultValue={to} />
        </div>
        <button className="btn-secondary">{t.common.filter}</button>
      </form>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={r.revenue} value={m(collected.v)} />
        <Stat label={r.invoiced} value={m(invoiced.v)} tone="sky" />
        <Stat label={r.visits} value={visitCount.v} tone="amber" />
        <Stat label={r.newPatients} value={newPatients.v} tone="violet" />
      </div>
      <Card title={r.revenue} className="mb-6">
        {daily.length === 0 ? (
          <Empty>{t.common.noResults}</Empty>
        ) : (
          <div className="flex h-48 items-end gap-1" dir="ltr">
            {daily.map((d) => (
              <div key={d.day} className="group relative flex flex-1 flex-col items-center justify-end" title={`${d.day}: ${m(d.v)}`}>
                <div className="w-full rounded-t bg-brand-500 transition group-hover:bg-brand-700" style={{ height: `${(d.v / maxDaily) * 100}%`, minHeight: 2 }} />
                <div className="mt-1 text-[10px] text-slate-400">{d.day.slice(8)}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={r.topDiagnoses} bodyClass="">
          <RankList rows={topDx.map((x) => ({ name: x.name, value: String(x.n) }))} empty={t.common.noResults} />
        </Card>
        <Card title={r.topServices} bodyClass="">
          <RankList rows={topSvc.map((x) => ({ name: `${x.name} ×${x.n}`, value: m(x.total) }))} empty={t.common.noResults} />
        </Card>
        <Card title={r.appointmentsByStatus} bodyClass="">
          <ul className="divide-y divide-slate-100 text-sm">
            {apptStatus.map((a) => (
              <li key={a.status} className="flex items-center justify-between px-5 py-2.5">
                <StatusBadge status={a.status} label={t.appointments.statuses[a.status]} />
                <b>{a.n}</b>
              </li>
            ))}
            {apptStatus.length === 0 && <Empty>{t.common.noResults}</Empty>}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function RankList({ rows, empty }: { rows: { name: string; value: string }[]; empty: string }) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return (
    <ol className="divide-y divide-slate-100 text-sm">
      {rows.map((x, i) => (
        <li key={i} className="flex justify-between gap-3 px-5 py-2.5">
          <span className="truncate">
            <span className="me-2 text-slate-400">{i + 1}.</span>
            {x.name}
          </span>
          <b className="whitespace-nowrap">{x.value}</b>
        </li>
      ))}
    </ol>
  );
}
