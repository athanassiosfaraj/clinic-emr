import Link from "next/link";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { invoices, patients, payments } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { dayRange, fileNo, fmtDate, fmtMoney, isoDay } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { invoiceStatus, statusKey } from "@/lib/billing";
import { Card, Empty, PageHeader, Stat, StatusBadge } from "@/components/ui";
import { DateJump } from "@/components/date-jump";
import { PrintButton } from "@/components/print-button";
import { Icon } from "@/components/icon";

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ day?: string; view?: string }> }) {
  await requireUser("billing");
  const { t, locale } = await getT();
  const sp = await searchParams;
  const day = sp.day && /^\d{4}-\d{2}-\d{2}$/.test(sp.day) ? sp.day : isoDay();
  const outstandingView = sp.view === "outstanding";
  const { start, end } = dayRange(day);
  const s = await getSettings();
  const m = (n: number) => fmtMoney(n, s.currency, locale);
  const b = t.billing;

  const [byMethod, dayInvoices, [outstanding]] = await Promise.all([
    db
      .select({ method: payments.method, total: sql<number>`sum(${payments.amount})::float`, count: sql<number>`count(*)::int` })
      .from(payments)
      .where(and(gte(payments.paidAt, start), lt(payments.paidAt, end)))
      .groupBy(payments.method),
    db
      .select({ inv: invoices, patientName: patients.fullName })
      .from(invoices)
      .innerJoin(patients, eq(patients.id, invoices.patientId))
      .where(
        outstandingView
          ? and(eq(invoices.voided, false), sql`${invoices.total} > ${invoices.paid}`)
          : and(gte(invoices.issuedAt, start), lt(invoices.issuedAt, end)),
      )
      .orderBy(desc(invoices.issuedAt))
      .limit(500),
    db
      .select({ total: sql<number>`coalesce(sum(${invoices.total} - ${invoices.paid}),0)::float`, count: sql<number>`count(*)::int` })
      .from(invoices)
      .where(and(eq(invoices.voided, false), sql`${invoices.total} > ${invoices.paid}`)),
  ]);
  const collected = byMethod.reduce((a, r) => a + r.total, 0);
  const invoiced = dayInvoices.filter((r) => !r.inv.voided).reduce((a, r) => a + r.inv.total, 0);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={b.title}
        subtitle={outstandingView ? b.outstanding : `${b.dailyReport} · ${fmtDate(start, locale)}`}
        actions={
          <>
            <Link href="/billing/new" className="btn-primary">
              <Icon name="plus" /> {b.newInvoice}
            </Link>
            <PrintButton label={t.common.print} />
          </>
        }
      />
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <DateJump value={day} basePath="/billing" />
        <Link href="/billing" className={`btn-sm ${!outstandingView ? "btn-primary" : "btn-secondary"}`}>
          {b.dailyReport}
        </Link>
        <Link href="/billing?view=outstanding" className={`btn-sm ${outstandingView ? "btn-primary" : "btn-secondary"}`}>
          {b.outstanding} ({outstanding.count})
        </Link>
      </div>
      {!outstandingView && (
        <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label={b.collected} value={m(collected)} />
          <Stat label={t.reports.invoiced} value={m(invoiced)} tone="sky" />
          <Stat label={b.outstanding} value={m(outstanding.total)} tone="rose" href="/billing?view=outstanding" />
          <div className="card card-body">
            <div className="mb-2 text-sm text-slate-500">{b.byMethod}</div>
            {byMethod.length === 0 ? (
              <div className="text-sm text-slate-400">—</div>
            ) : (
              <ul className="space-y-0.5 text-sm">
                {byMethod.map((r) => (
                  <li key={r.method} className="flex justify-between">
                    <span>{b.methods[r.method]}</span>
                    <b>{m(r.total)}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      <Card bodyClass="overflow-x-auto">
        {dayInvoices.length === 0 ? (
          <Empty>{t.common.noResults}</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{b.invoiceNo}</th>
                <th>{b.patient}</th>
                {outstandingView && <th>{t.common.date}</th>}
                <th>{b.total}</th>
                <th>{b.paid}</th>
                <th>{b.due}</th>
                <th>{t.common.status}</th>
              </tr>
            </thead>
            <tbody>
              {dayInvoices.map(({ inv, patientName }) => {
                const st = invoiceStatus(inv);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td>
                      <Link href={`/billing/${inv.id}`} className="font-mono font-semibold text-brand-700">
                        {fileNo(inv.id)}
                      </Link>
                    </td>
                    <td>
                      <Link href={`/patients/${inv.patientId}`}>{patientName}</Link>
                    </td>
                    {outstandingView && <td>{fmtDate(inv.issuedAt, locale)}</td>}
                    <td>{m(inv.total)}</td>
                    <td>{m(inv.paid)}</td>
                    <td className={inv.total - inv.paid > 0 && !inv.voided ? "font-semibold text-rose-700" : ""}>{m(inv.voided ? 0 : inv.total - inv.paid)}</td>
                    <td>
                      <StatusBadge status={st} label={b[statusKey(st)]} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
