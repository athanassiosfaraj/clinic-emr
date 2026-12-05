"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { audit, getSession } from "@/lib/auth";
import { str } from "@/lib/forms";
import { LOCALE_COOKIE } from "@/lib/i18n";
import { SESSION_COOKIE, SESSION_HOURS, signSession } from "@/lib/session";

// Simple in-memory brute-force protection per username.
const failures = new Map<string, { count: number; until: number }>();

export async function login(_prev: { error?: string } | undefined, fd: FormData) {
  const username = (str(fd, "username") ?? "").toLowerCase();
  const password = (fd.get("password") as string) ?? "";
  const f = failures.get(username);
  if (f && f.until > Date.now()) return { error: "locked" };

  const user = await db.query.users.findFirst({ where: eq(users.username, username) });
  const ok = user && user.active && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) {
    const count = (f?.count ?? 0) + 1;
    failures.set(username, { count, until: count >= 5 ? Date.now() + 5 * 60_000 : 0 });
    return { error: "invalid" };
  }
  failures.delete(username);

  const token = await signSession({ uid: user.id, role: user.role, name: user.name });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  store.set(LOCALE_COOKIE, user.locale, { path: "/", maxAge: 365 * 86400 });
  await audit(user.id, "login", "user", user.id);
  redirect("/");
}

export async function logout() {
  const session = await getSession();
  if (session) await audit(session.uid, "logout", "user", session.uid);
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

export async function setLanguage(fd: FormData) {
  const locale = str(fd, "locale") === "en" ? "en" : "ar";
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 365 * 86400 });
  const session = await getSession();
  if (session) await db.update(users).set({ locale }).where(eq(users.id, session.uid));
  const back = str(fd, "back");
  redirect(back && back.startsWith("/") ? back : "/");
}
