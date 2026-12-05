import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { invoices } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { fileNo, fmtDate, fmtDateTime, fmtMoney } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { invoiceStatus, statusKey } from "@/lib/billing";
import { addPayment, voidInvoice } from "@/app/actions/billing";
import { PrintButton } from "@/components/print-button";
import { Card, StatusBadge } from "@/components/ui";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("billing");
  const { t, locale } = await getT();
  const { id } = await params;
  const inv = await db.query.invoices.findFirst({
    where: eq(invoices.id, Number(id)),
    with: { items: true, payments: true, patient: { columns: { id: true, fullName: true, phone: true } } },
  });
  if (!inv) notFound();
  const s = await getSettings();
  const st = invoiceStatus(inv);
  const due = inv.total - inv.paid;
  const m = (n: number) => fmtMoney(n, s.currency, locale);
  const b = t.billing;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <PrintButton label={b.printInvoice} />
        <Link href={`/patients/${inv.patientId}?tab=invoices`} className="btn-secondary">
          {t.common.back}
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <article className="card card-body lg:col-span-2 print:border-0 print:shadow-none">
          <header className="mb-4 flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <div className="text-lg font-bold text-brand-800">{locale === "ar" ? s.nameAr : s.name}</div>
              <div className="text-xs text-slate-500">{[s.address, s.phone].filter(Boolean).join(" · ")}</div>
            </div>
            <div className="text-end">
              <div className="text-sm text-slate-500">{b.invoice}</div>
              <div className="font-mono text-xl font-bold">#{fileNo(inv.id)}</div>
              <div className="text-xs text-slate-500">{fmtDate(inv.issuedAt, locale)}</div>
              <div className="mt-1">
                <StatusBadge status={st} label={b[statusKey(st)]} />
              </div>
            </div>
          </header>
          <div className="mb-4 text-sm">
            {b.patient}:{" "}
            <Link href={`/patients/${inv.patient.id}`} className="font-semibold">
              {inv.patient.fullName}
            </Link>{" "}
            <span className="text-slate-500">#{fileNo(inv.patient.id)}</span>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>{b.description}</th>
                <th>{b.quantity}</th>
                <th>{b.unitPrice}</th>
                <th className="text-end">{b.total}</th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((it) => (
                <tr key={it.id}>
                  <td>{it.description}</td>
                  <td>{it.quantity}</td>
                  <td>{m(it.unitPrice)}</td>
                  <td className="text-end">{m(it.quantity * it.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="ms-auto mt-4 w-full max-w-xs space-y-1 text-sm">
            <div className="flex justify-between">
              <dt>{b.subtotal}</dt>
              <dd>{m(inv.subtotal)}</dd>
            </div>
            {inv.discount > 0 && (
              <div className="flex justify-between">
                <dt>{b.discount}</dt>
                <dd>- {m(inv.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-1 text-base font-bold">
              <dt>{b.total}</dt>
              <dd>{m(inv.total)}</dd>
            </div>
            <div className="flex justify-between text-emerald-700">
              <dt>{b.paid}</dt>
              <dd>{m(inv.paid)}</dd>
            </div>
            {due > 0 && !inv.voided && (
              <div className="flex justify-between font-semibold text-rose-700">
                <dt>{b.due}</dt>
                <dd>{m(due)}</dd>
              </div>
            )}
          </dl>
          {inv.notes && <p className="mt-4 text-sm text-slate-600">{inv.notes}</p>}
        </article>

        <div className="no-print flex flex-col gap-4">
          {due > 0 && !inv.voided && (
            <Card title={b.recordPayment}>
              <form action={addPayment} className="flex flex-col gap-3">
                <input type="hidden" name="invoiceId" value={inv.id} />
                <div className="field">
                  <label htmlFor="amount">{b.amount}</label>
                  <input id="amount" name="amount" type="number" min={0.01} step="0.01" max={due} defaultValue={due} required />
                </div>
                <div className="field">
                  <label htmlFor="method">{b.method}</label>
                  <select id="method" name="method">
                    {(Object.keys(b.methods) as (keyof typeof b.methods)[]).map((k) => (
                      <option key={k} value={k}>
                        {b.methods[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="btn-primary">{b.recordPayment}</button>
              </form>
            </Card>
          )}
          <Card title={b.payments} bodyClass="">
            <ul className="divide-y divide-slate-100 text-sm">
              {inv.payments.map((p) => (
                <li key={p.id} className="flex justify-between px-5 py-2.5">
                  <span>
                    {b.methods[p.method]} <span className="text-xs text-slate-400">{fmtDateTime(p.paidAt, locale)}</span>
                  </span>
                  <b>{m(p.amount)}</b>
                </li>
              ))}
              {inv.payments.length === 0 && <li className="px-5 py-4 text-slate-400">{t.common.none}</li>}
            </ul>
          </Card>
          {can(user.role, "reports") && !inv.voided && (
            <details className="text-sm text-slate-400">
              <summary className="cursor-pointer">{b.voidInvoice}</summary>
              <form action={voidInvoice} className="mt-2">
                <input type="hidden" name="id" value={inv.id} />
                <button className="btn-danger btn-sm">{b.voidInvoice}</button>
              </form>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
