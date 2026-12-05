"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createInvoice } from "@/app/actions/billing";
import type { Dictionary } from "@/lib/i18n/en";
import type { PatientHit } from "@/app/actions/search";
import { PatientPicker } from "@/components/patient-picker";

type Line = { description: string; quantity: number; unitPrice: number };
const METHODS = ["cash", "card", "instapay", "wallet", "insurance", "other"] as const;

export function InvoiceEditor({
  t,
  services,
  patient,
  visitId,
  currency,
}: {
  t: Dictionary;
  services: { id: number; name: string; price: number }[];
  patient: PatientHit | null;
  visitId: number | null;
  currency: string;
}) {
  const b = t.billing;
  const [lines, setLines] = useState<Line[]>([]);
  const [discount, setDiscount] = useState(0);
  const [paidNow, setPaidNow] = useState<number | null>(null);
  const [method, setMethod] = useState<(typeof METHODS)[number]>("cash");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  const subtotal = lines.reduce((s, l) => s + (l.quantity || 0) * (l.unitPrice || 0), 0);
  const total = Math.max(0, subtotal - (discount || 0));
  const paid = paidNow ?? total;
  const update = (i: number, patch: Partial<Line>) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const submit = (form: HTMLFormElement) =>
    start(async () => {
      setError("");
      const patientId = Number(new FormData(form).get("patientId"));
      const res = await createInvoice({ patientId, visitId, items: lines, discount, paidNow: paid, method, notes });
      if ("error" in res) {
        setError(res.error === "patient" ? `${b.patient}: ${t.common.required}` : `${b.items}: ${t.common.required}`);
        return;
      }
      router.push(`/billing/${res.id}`);
    });

  return (
    <form
      className="grid gap-4 lg:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
    >
      <div className="card card-body flex flex-col gap-4 lg:col-span-2">
        <div className="field">
          <label>{b.patient} *</label>
          <PatientPicker initial={patient} placeholder={t.appointments.selectPatient} newLabel={t.patients.new} />
        </div>
        {services.length > 0 && (
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">{b.addService}</div>
            <div className="flex flex-wrap gap-1.5">
              {services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="badge cursor-pointer bg-brand-50 py-1.5 text-brand-800 hover:bg-brand-100"
                  onClick={() => setLines((xs) => [...xs, { description: s.name, quantity: 1, unitPrice: s.price }])}
                >
                  + {s.name} · {s.price}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>{b.description}</th>
                <th className="w-20">{b.quantity}</th>
                <th className="w-32">{b.unitPrice}</th>
                <th className="w-28">{b.total}</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i}>
                  <td>
                    <input value={l.description} onChange={(e) => update(i, { description: e.target.value })} />
                  </td>
                  <td>
                    <input type="number" min={1} value={l.quantity} onChange={(e) => update(i, { quantity: Number(e.target.value) })} />
                  </td>
                  <td>
                    <input type="number" min={0} step="0.01" value={l.unitPrice} onChange={(e) => update(i, { unitPrice: Number(e.target.value) })} />
                  </td>
                  <td className="font-semibold">{(l.quantity * l.unitPrice).toLocaleString()}</td>
                  <td>
                    <button type="button" className="text-slate-400 hover:text-red-600" onClick={() => setLines((xs) => xs.filter((_, j) => j !== i))}>
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="btn-secondary self-start" onClick={() => setLines((xs) => [...xs, { description: "", quantity: 1, unitPrice: 0 }])}>
          + {b.addItem}
        </button>
        <div className="field">
          <label htmlFor="inotes">{t.common.notes}</label>
          <input id="inotes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>

      <div className="card card-body flex flex-col gap-3 self-start">
        <div className="flex justify-between text-sm">
          <span>{b.subtotal}</span>
          <b>
            {subtotal.toLocaleString()} {currency}
          </b>
        </div>
        <div className="field">
          <label htmlFor="discount">{b.discount}</label>
          <input id="discount" type="number" min={0} step="0.01" value={discount || ""} onChange={(e) => setDiscount(Number(e.target.value))} />
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-3 text-lg">
          <span>{b.total}</span>
          <b className="text-brand-700">
            {total.toLocaleString()} {currency}
          </b>
        </div>
        <div className="field">
          <label htmlFor="paidNow">{b.payNow}</label>
          <input id="paidNow" type="number" min={0} step="0.01" value={paid} onChange={(e) => setPaidNow(Number(e.target.value))} />
        </div>
        <div className="field">
          <label htmlFor="method">{b.method}</label>
          <select id="method" value={method} onChange={(e) => setMethod(e.target.value as (typeof METHODS)[number])}>
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {b.methods[m]}
              </option>
            ))}
          </select>
        </div>
        {total - paid > 0 && (
          <div className="flex justify-between text-sm text-rose-700">
            <span>{b.due}</span>
            <b>
              {(total - paid).toLocaleString()} {currency}
            </b>
          </div>
        )}
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button className="btn-primary" disabled={pending}>
          {t.common.save}
        </button>
      </div>
    </form>
  );
}
