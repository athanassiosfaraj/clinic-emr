"use server";

import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { clinicSettings, users } from "@/db/schema";
import { audit } from "@/lib/auth";
import { str } from "@/lib/forms";
import { getLocale, LOCALE_COOKIE } from "@/lib/i18n";
import { SESSION_COOKIE, SESSION_HOURS, signSession } from "@/lib/session";

export async function firstRunSetup(_prev: { error?: string } | undefined, fd: FormData) {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(users);
  if (count > 0) redirect("/login");

  const name = str(fd, "name");
  const username = str(fd, "username")?.toLowerCase();
  const password = (fd.get("password") as string) ?? "";
  const clinicName = str(fd, "clinicName");
  if (!name || !username || !clinicName) return { error: "missing" };
  if (!/^[a-z0-9._-]{3,}$/.test(username)) return { error: "username" };
  if (password.length < 8) return { error: "password" };

  const locale = await getLocale();
  const [user] = await db
    .insert(users)
    .values({ name, username, passwordHash: await bcrypt.hash(password, 12), role: "admin", locale })
    .returning();
  await db
    .insert(clinicSettings)
    .values({ id: 1, name: clinicName, nameAr: clinicName, doctorName: name, specialty: str(fd, "specialty") ?? "" })
    .onConflictDoUpdate({
      target: clinicSettings.id,
      set: { name: clinicName, nameAr: clinicName, doctorName: name, specialty: str(fd, "specialty") ?? "" },
    });
  await audit(user.id, "setup", "clinic", 1);

  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession({ uid: user.id, role: user.role, name: user.name }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  store.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 365 * 86400 });
  redirect("/");
}
