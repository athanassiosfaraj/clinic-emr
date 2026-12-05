import Link from "next/link";
import { desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { patients, visits } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { ageFrom, fileNo, fmtDate } from "@/lib/format";
import { arabicILike } from "@/lib/search";
import { Card, Empty, PageHeader } from "@/components/ui";
import { Icon } from "@/components/icon";

const PAGE = 25;

export default async function PatientsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireUser("patients");
  const { t, locale } = await getT();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);

  const digits = q.replace(/\D/g, "");
  const where = q
    ? or(
        arabicILike(patients.fullName, q),
        digits ? sql`regexp_replace(coalesce(${patients.phone},''), '\\D', '', 'g') like ${"%" + digits + "%"}` : undefined,
        digits ? sql`${patients.nationalId} like ${digits + "%"}` : undefined,
        digits && digits.length <= 7 ? eq(patients.id, Number(digits)) : undefined,
      )
    : undefined;

  const lastVisit = sql<Date | null>`(select max(${visits.visitDate}) from ${visits} where ${visits.patientId} = ${patients.id})`;
  const rows = await db
    .select({
      id: patients.id,
      fullName: patients.fullName,
      phone: patients.phone,
      gender: patients.gender,
      dateOfBirth: patients.dateOfBirth,
      createdAt: patients.createdAt,
      lastVisit,
    })
    .from(patients)
    .where(where)
    .orderBy(desc(patients.id))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  const hasNext = rows.length > PAGE;
  const list = rows.slice(0, PAGE);
  const qs = (p: number) => `/patients?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={t.patients.title}
        actions={
          <Link href="/patients/new" className="btn-primary">
            <Icon name="plus" /> {t.patients.new}
          </Link>
        }
      />
      <form className="mb-4 flex gap-2" role="search">
        <div className="relative flex-1">
          <input name="q" defaultValue={q} placeholder={t.patients.searchPlaceholder} className="ps-10" autoFocus />
          <Icon name="search" className="pointer-events-none absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        </div>
        <button className="btn-secondary">{t.common.search}</button>
      </form>
      <Card bodyClass="overflow-x-auto">
        {list.length === 0 ? (
          <Empty>{t.common.noResults}</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{t.patients.fileNo}</th>
                <th>{t.patients.fullName}</th>
                <th>{t.patients.phone}</th>
                <th>{t.patients.age}</th>
                <th>{t.patients.lastVisit}</th>
                <th>{t.patients.registered}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const age = ageFrom(p.dateOfBirth);
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="font-mono text-xs text-slate-500">{fileNo(p.id)}</td>
                    <td>
                      <Link href={`/patients/${p.id}`} className="font-semibold text-slate-900 hover:text-brand-700">
                        {p.fullName}
                      </Link>
                      {p.gender && <span className="ms-2 text-xs text-slate-400">{t.patients[p.gender]}</span>}
                    </td>
                    <td dir="ltr" className="text-start">
                      {p.phone}
                    </td>
                    <td>{age !== null ? `${age} ${t.common.years}` : ""}</td>
                    <td>{p.lastVisit ? fmtDate(new Date(p.lastVisit), locale) : "—"}</td>
                    <td className="text-slate-500">{fmtDate(p.createdAt, locale)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
      {(page > 1 || hasNext) && (
        <div className="mt-4 flex justify-between">
          {page > 1 ? (
            <Link className="btn-secondary" href={qs(page - 1)}>
              {t.common.previous}
            </Link>
          ) : (
            <span />
          )}
          {hasNext && (
            <Link className="btn-secondary" href={qs(page + 1)}>
              {t.common.next}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
