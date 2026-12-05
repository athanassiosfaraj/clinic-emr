"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { savePrescription } from "@/app/actions/visits";
import type { Dictionary } from "@/lib/i18n/en";

type Item = { drugName: string; dose: string; frequency: string; duration: string; instructions: string };
const blank = (): Item => ({ drugName: "", dose: "", frequency: "", duration: "", instructions: "" });

const FREQ = ["مرة يومياً", "مرتين يومياً", "٣ مرات يومياً", "كل ٨ ساعات", "كل ١٢ ساعة", "عند اللزوم", "قبل النوم", "Once daily", "Twice daily", "TDS", "PRN"];
const DUR = ["٣ أيام", "٥ أيام", "أسبوع", "أسبوعين", "شهر", "مستمر", "3 days", "5 days", "1 week", "2 weeks", "1 month"];
const INSTR = ["بعد الأكل", "قبل الأكل", "على الريق", "Before meals", "After meals"];

export function RxEditor({
  t,
  patientId,
  visitId,
  replaceId,
  initialItems,
  initialNotes,
  savedDrugs,
}: {
  t: Dictionary;
  patientId: number;
  visitId: number | null;
  replaceId: number | null;
  initialItems: Item[];
  initialNotes: string;
  savedDrugs: { name: string; dose: string; frequency: string; duration: string; instructions: string }[];
}) {
  const [items, setItems] = useState<Item[]>(initialItems.length ? initialItems : [blank()]);
  const [notes, setNotes] = useState(initialNotes);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  const update = (i: number, patch: Partial<Item>) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const onDrug = (i: number, name: string) => {
    const fav = savedDrugs.find((d) => d.name === name);
    const cur = items[i];
    update(
      i,
      fav
        ? {
            drugName: name,
            dose: cur.dose || fav.dose,
            frequency: cur.frequency || fav.frequency,
            duration: cur.duration || fav.duration,
            instructions: cur.instructions || fav.instructions,
          }
        : { drugName: name },
    );
  };

  const addFav = (name: string) => {
    const fav = savedDrugs.find((d) => d.name === name);
    if (!fav) return;
    setItems((xs) => [...xs.filter((x) => x.drugName.trim()), { drugName: fav.name, dose: fav.dose, frequency: fav.frequency, duration: fav.duration, instructions: fav.instructions }]);
  };

  const save = (print: boolean) =>
    start(async () => {
      setError("");
      const res = await savePrescription({ patientId, visitId, notes, items, replaceId });
      if ("error" in res) {
        setError(t.rx.emptyItems);
        return;
      }
      router.push(print ? `/prescriptions/${res.id}/print` : visitId ? `/patients/${patientId}/visits/${visitId}` : `/patients/${patientId}?tab=prescriptions`);
    });

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      <div className="card card-body lg:col-span-3">
        <datalist id="drug-list">
          {savedDrugs.map((d) => (
            <option key={d.name} value={d.name} />
          ))}
        </datalist>
        <datalist id="freq-list">{FREQ.map((x) => <option key={x} value={x} />)}</datalist>
        <datalist id="dur-list">{DUR.map((x) => <option key={x} value={x} />)}</datalist>
        <datalist id="instr-list">{INSTR.map((x) => <option key={x} value={x} />)}</datalist>

        <div className="flex flex-col gap-3">
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3 md:grid-cols-12">
              <div className="col-span-2 flex items-center gap-2 md:col-span-4">
                <span className="text-lg font-bold text-brand-600">{i + 1}</span>
                <input list="drug-list" placeholder={t.rx.drug} value={it.drugName} onChange={(e) => onDrug(i, e.target.value)} dir="auto" autoFocus={i === items.length - 1 && !it.drugName} />
              </div>
              <input className="md:col-span-2" placeholder={t.rx.dose} value={it.dose} onChange={(e) => update(i, { dose: e.target.value })} dir="auto" />
              <input className="md:col-span-2" list="freq-list" placeholder={t.rx.frequency} value={it.frequency} onChange={(e) => update(i, { frequency: e.target.value })} dir="auto" />
              <input className="md:col-span-2" list="dur-list" placeholder={t.rx.duration} value={it.duration} onChange={(e) => update(i, { duration: e.target.value })} dir="auto" />
              <div className="flex gap-2 md:col-span-2">
                <input list="instr-list" placeholder={t.rx.instructions} value={it.instructions} onChange={(e) => update(i, { instructions: e.target.value })} dir="auto" />
                <button type="button" className="btn-danger btn-sm" onClick={() => setItems((xs) => (xs.length > 1 ? xs.filter((_, j) => j !== i) : [blank()]))} aria-label={t.rx.remove}>
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn-secondary mt-3" onClick={() => setItems((xs) => [...xs, blank()])}>
          + {t.rx.addDrug}
        </button>
        <div className="field mt-4">
          <label htmlFor="rxnotes">{t.common.notes}</label>
          <textarea id="rxnotes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </div>
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" disabled={pending} onClick={() => save(true)}>
            {t.common.save} + {t.common.print}
          </button>
          <button type="button" className="btn-secondary" disabled={pending} onClick={() => save(false)}>
            {t.common.save}
          </button>
        </div>
      </div>
      <div className="card card-body self-start">
        <h3 className="section-title mb-3">{t.rx.favourites}</h3>
        {savedDrugs.length === 0 ? (
          <p className="text-sm text-slate-400">{t.common.noResults}</p>
        ) : (
          <div className="flex max-h-[28rem] flex-wrap gap-1.5 overflow-y-auto">
            {savedDrugs.map((d) => (
              <button key={d.name} type="button" className="badge cursor-pointer bg-brand-50 text-brand-800 hover:bg-brand-100" onClick={() => addFav(d.name)}>
                + {d.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
