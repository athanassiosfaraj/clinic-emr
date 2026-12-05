import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { attachments, users } from "@/db/schema";
import { audit, getSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { uploadDir } from "@/lib/uploads";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const user = await db.query.users.findFirst({ where: eq(users.id, session.uid) });
  if (!user?.active || !can(user.role, "patients")) return new Response("Forbidden", { status: 403 });
  const { id } = await ctx.params;
  const a = await db.query.attachments.findFirst({ where: eq(attachments.id, Number(id)) });
  if (!a) return new Response("Not found", { status: 404 });
  const full = path.resolve(uploadDir(), a.storagePath);
  if (!full.startsWith(uploadDir() + path.sep)) return new Response("Not found", { status: 404 });
  const data = await readFile(full).catch(() => null);
  if (!data) return new Response("Not found", { status: 404 });
  await audit(user.id, "view", "attachment", a.id);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": a.mimeType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(a.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
