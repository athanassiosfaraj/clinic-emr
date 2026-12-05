import Link from "next/link";
import { desc, eq, lt } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/format";
import { Card, PageHeader } from "@/components/ui";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ before?: string }> }) {
  await requireUser("audit");
  const { t, locale } = await getT();
  const { before } = await searchParams;
  const rows = await db
    .select({ log: auditLogs, userName: users.name })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.userId))
    .where(before ? lt(auditLogs.id, Number(before)) : undefined)
    .orderBy(desc(auditLogs.id))
    .limit(100);
  const link = (entity: string, id: number | null) =>
    id && entity === "patient" ? `/patients/${id}` : id && entity === "invoice" ? `/billing/${id}` : null;
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t.audit.title} />
      <Card bodyClass="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>{t.audit.when}</th>
              <th>{t.audit.user}</th>
              <th>{t.audit.action}</th>
              <th>{t.audit.entity}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ log, userName }) => {
              const href = link(log.entity, log.entityId);
              return (
                <tr key={log.id}>
                  <td className="whitespace-nowrap text-slate-500">{fmtDateTime(log.createdAt, locale)}</td>
                  <td>{userName ?? "—"}</td>
                  <td className="font-mono text-xs">{log.action}</td>
                  <td className="font-mono text-xs">
                    {href ? <Link href={href} className="text-brand-700">{`${log.entity} #${log.entityId}`}</Link> : `${log.entity}${log.entityId ? ` #${log.entityId}` : ""}`}
                    {log.details && <span className="ms-2 text-slate-400">{log.details}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      {rows.length === 100 && (
        <div className="mt-4">
          <Link className="btn-secondary" href={`/audit?before=${rows[rows.length - 1].log.id}`}>
            {t.common.next}
          </Link>
        </div>
      )}
    </div>
  );
}
