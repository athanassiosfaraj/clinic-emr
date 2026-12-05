import { spawn } from "node:child_process";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { createGzip } from "node:zlib";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { audit, getSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { isoDay } from "@/lib/format";
import { backupDir } from "@/lib/uploads";

export const dynamic = "force-dynamic";


export async function GET(req: Request) {
  const session = await getSession();
  const user = session ? await db.query.users.findFirst({ where: eq(users.id, session.uid) }) : null;
  if (!user?.active || !can(user.role, "users")) return new Response("Forbidden", { status: 403 });

  const file = new URL(req.url).searchParams.get("file");
  if (file) {
    // Download one of the nightly backups
    if (!/^[\w.-]+$/.test(file)) return new Response("Bad request", { status: 400 });
    const full = path.join(backupDir(), file);
    const st = await stat(full).catch(() => null);
    if (!st?.isFile()) return new Response("Not found", { status: 404 });
    await audit(user.id, "download_backup", "backup", null, file);
    return new Response(Readable.toWeb(createReadStream(full)) as ReadableStream, {
      headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${file}"`, "Content-Length": String(st.size) },
    });
  }

  // Fresh database dump, streamed as gzip-compressed SQL
  const url = process.env.DATABASE_URL;
  if (!url) return new Response("DATABASE_URL missing", { status: 500 });
  const dump = spawn("pg_dump", ["--no-owner", "--no-privileges", "--clean", "--if-exists", url], { stdio: ["ignore", "pipe", "pipe"] });
  dump.on("error", () => {});
  const gz = dump.stdout.pipe(createGzip());
  await audit(user.id, "download_backup", "backup", null, "live");
  return new Response(Readable.toWeb(gz) as ReadableStream, {
    headers: {
      "Content-Type": "application/gzip",
      "Content-Disposition": `attachment; filename="clinic-backup-${isoDay()}.sql.gz"`,
      "Cache-Control": "no-store",
    },
  });
}
