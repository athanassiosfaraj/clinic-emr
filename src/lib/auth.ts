import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { can, type Capability } from "./permissions";
import { SESSION_COOKIE, verifySession } from "./session";

export async function getSession() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

/** Returns the signed-in, active user or redirects to login. Optionally enforces a capability. */
export async function requireUser(cap?: Capability) {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = await db.query.users.findFirst({ where: eq(users.id, session.uid) });
  if (!user || !user.active) redirect("/login");
  if (cap && !can(user.role, cap)) redirect("/?denied=1");
  return user;
}

export async function audit(userId: number | null, action: string, entity: string, entityId?: number | null, details?: string) {
  await db.insert(auditLogs).values({ userId, action, entity, entityId: entityId ?? null, details: details ?? null });
}
