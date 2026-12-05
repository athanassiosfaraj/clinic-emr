import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/format";
import { backupDir } from "@/lib/uploads";
import { Card, Empty, PageHeader } from "@/components/ui";

async function listBackups() {
  const dir = backupDir();
  const names = await readdir(dir).catch(() => [] as string[]);
  const files = await Promise.all(
    names
      .filter((n) => /\.(gz|tar|tgz|sql)$/.test(n))
      .map(async (n) => {
        const s = await stat(path.join(dir, n));
        return { name: n, size: s.size, mtime: s.mtime };
      }),
  );
  return files.sort((a, b) => b.mtime.getTime() - a.mtime.getTime());
}

export default async function BackupPage() {
  await requireUser("users");
  const { t, locale } = await getT();
  const files = await listBackups();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.backup.title} />
      <Card className="mb-6">
        <p className="mb-4 text-sm text-slate-600">{t.backup.intro}</p>
        <a href="/api/backup" className="btn-primary">
          ⬇ {t.backup.downloadNow}
        </a>
        <p className="mt-4 text-xs text-slate-500">{t.backup.restoreHelp}</p>
      </Card>
      <Card bodyClass="">
        {files.length === 0 ? (
          <Empty>{t.common.noResults}</Empty>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {files.map((f) => (
              <li key={f.name} className="flex items-center justify-between px-5 py-2.5">
                <span>
                  <span className="font-mono">{f.name}</span>
                  <span className="ms-3 text-xs text-slate-400">
                    {fmtDateTime(f.mtime, locale)} · {(f.size / 1024 / 1024).toFixed(1)} MB
                  </span>
                </span>
                <a className="btn-secondary btn-sm" href={`/api/backup?file=${encodeURIComponent(f.name)}`}>
                  ⬇
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
