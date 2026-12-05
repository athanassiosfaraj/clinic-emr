"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { searchPatients, type PatientHit } from "@/app/actions/search";

export function PatientPicker({
  name = "patientId",
  initial,
  placeholder,
  newLabel,
}: {
  name?: string;
  initial?: PatientHit | null;
  placeholder: string;
  newLabel: string;
}) {
  const [selected, setSelected] = useState<PatientHit | null>(initial ?? null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<PatientHit[]>([]);
  const [, start] = useTransition();

  useEffect(() => {
    if (q.trim().length < 2) return;
    const id = setTimeout(() => start(async () => setHits(await searchPatients(q))), 200);
    return () => clearTimeout(id);
  }, [q]);

  if (selected) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm">
        <input type="hidden" name={name} value={selected.id} />
        <div>
          <b>{selected.fullName}</b> <span className="text-slate-500" dir="ltr">{selected.phone}</span>
        </div>
        <button type="button" className="text-slate-500 hover:text-red-600" onClick={() => setSelected(null)} aria-label="clear">
          ✕
        </button>
      </div>
    );
  }
  return (
    <div className="relative">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoFocus />
      {q.trim().length >= 2 && (
        <ul className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {hits.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between px-3 py-2 text-start text-sm hover:bg-brand-50"
                onClick={() => {
                  setSelected(h);
                  setHits([]);
                  setQ("");
                }}
              >
                <span className="font-medium">{h.fullName}</span>
                <span className="text-slate-500" dir="ltr">
                  {h.phone}
                </span>
              </button>
            </li>
          ))}
          <li className="border-t border-slate-100">
            <Link href="/patients/new" className="block px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50">
              + {newLabel}
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}
