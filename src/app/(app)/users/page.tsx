import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { Card, PageHeader } from "@/components/ui";
import { UserForm } from "./user-form";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireUser("users");
  const { t, locale } = await getT();
  const { edit } = await searchParams;
  const list = await db.select().from(users).orderBy(asc(users.id));
  const editing = edit ? await db.query.users.findFirst({ where: eq(users.id, Number(edit)) }) : undefined;
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t.users.title} />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3" bodyClass="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>{t.users.name}</th>
                <th>{t.users.username}</th>
                <th>{t.users.role}</th>
                <th>{t.common.status}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id}>
                  <td className="font-semibold">
                    {u.name}
                    <div className="text-xs font-normal text-slate-400">{fmtDate(u.createdAt, locale)}</div>
                  </td>
                  <td dir="ltr" className="text-start font-mono text-xs">
                    {u.username}
                  </td>
                  <td>{t.roles[u.role]}</td>
                  <td>
                    <span className={`badge ${u.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>{u.active ? t.common.active : t.common.inactive}</span>
                  </td>
                  <td>
                    <a href={`/users?edit=${u.id}`} className="btn-secondary btn-sm">
                      {t.common.edit}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title={editing ? `${t.common.edit}: ${editing.name}` : t.users.new} className="self-start lg:col-span-2">
          <UserForm key={editing?.id ?? "new"} t={t} user={editing ? { id: editing.id, name: editing.name, username: editing.username, role: editing.role, active: editing.active } : undefined} />
        </Card>
      </div>
    </div>
  );
}
