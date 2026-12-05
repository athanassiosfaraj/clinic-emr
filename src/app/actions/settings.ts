"use server";

import bcrypt from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { clinicSettings, drugs, roleEnum, services, users, type Role } from "@/db/schema";
import { audit, requireUser } from "@/lib/auth";
import { int, num, str } from "@/lib/forms";

export async function saveClinicSettings(fd: FormData) {
  const user = await requireUser("settings");
  await db
    .update(clinicSettings)
    .set({
      name: str(fd, "name") ?? "Clinic",
      nameAr: str(fd, "nameAr") ?? str(fd, "name") ?? "عيادة",
      doctorName: str(fd, "doctorName") ?? "",
      specialty: str(fd, "specialty") ?? "",
      address: str(fd, "address") ?? "",
      phone: str(fd, "phone") ?? "",
      currency: str(fd, "currency") ?? "EGP",
      rxFooter: str(fd, "rxFooter") ?? "",
      defaultAppointmentMinutes: int(fd, "defaultAppointmentMinutes") ?? 15,
      updatedAt: new Date(),
    })
    .where(eq(clinicSettings.id, 1));
  await audit(user.id, "update", "settings", 1);
  revalidatePath("/", "layout");
  redirect("/settings?saved=1");
}

export async function saveService(fd: FormData) {
  const user = await requireUser("settings");
  const id = int(fd, "id");
  const name = str(fd, "name");
  if (!name) return;
  const price = num(fd, "price") ?? 0;
  if (id) await db.update(services).set({ name, price }).where(eq(services.id, id));
  else await db.insert(services).values({ name, price });
  await audit(user.id, id ? "update" : "create", "service", id);
  revalidatePath("/settings");
}

export async function toggleService(fd: FormData) {
  await requireUser("settings");
  const id = int(fd, "id")!;
  const s = await db.query.services.findFirst({ where: eq(services.id, id) });
  if (s) await db.update(services).set({ active: !s.active }).where(eq(services.id, id));
  revalidatePath("/settings");
}

export async function saveDrug(fd: FormData) {
  await requireUser("clinical:write");
  const name = str(fd, "name");
  if (!name) return;
  const values = {
    name,
    form: str(fd, "form"),
    defaultDose: str(fd, "defaultDose"),
    defaultFrequency: str(fd, "defaultFrequency"),
    defaultDuration: str(fd, "defaultDuration"),
    defaultInstructions: str(fd, "defaultInstructions"),
  };
  await db.insert(drugs).values(values).onConflictDoUpdate({ target: drugs.name, set: values });
  revalidatePath("/settings");
}

export async function deleteDrug(fd: FormData) {
  await requireUser("clinical:write");
  await db.delete(drugs).where(eq(drugs.id, int(fd, "id")!));
  revalidatePath("/settings");
}

export async function changePassword(_prev: { error?: string; ok?: boolean } | undefined, fd: FormData) {
  const user = await requireUser();
  const current = (fd.get("current") as string) ?? "";
  const next = (fd.get("next") as string) ?? "";
  if (!(await bcrypt.compare(current, user.passwordHash))) return { error: "wrong" };
  if (next.length < 8) return { error: "short" };
  await db.update(users).set({ passwordHash: await bcrypt.hash(next, 12) }).where(eq(users.id, user.id));
  await audit(user.id, "change_password", "user", user.id);
  return { ok: true };
}

export async function saveUser(_prev: { error?: string } | undefined, fd: FormData) {
  const admin = await requireUser("users");
  const id = int(fd, "id");
  const name = str(fd, "name");
  const username = str(fd, "username")?.toLowerCase();
  const role = str(fd, "role") as Role;
  const password = (fd.get("password") as string) ?? "";
  const active = fd.get("active") === "on";
  if (!name || !username || !roleEnum.enumValues.includes(role)) return { error: "missing" };
  if (!/^[a-z0-9._-]{3,}$/.test(username)) return { error: "username" };
  const taken = await db.query.users.findFirst({ where: id ? and(eq(users.username, username), ne(users.id, id)) : eq(users.username, username) });
  if (taken) return { error: "taken" };
  if (id) {
    if (id === admin.id && (!active || role !== "admin")) return { error: "self" };
    const patch: Partial<typeof users.$inferInsert> = { name, username, role, active };
    if (password) {
      if (password.length < 8) return { error: "short" };
      patch.passwordHash = await bcrypt.hash(password, 12);
    }
    await db.update(users).set(patch).where(eq(users.id, id));
    await audit(admin.id, "update", "user", id, `role=${role} active=${active}`);
  } else {
    if (password.length < 8) return { error: "short" };
    const [u] = await db.insert(users).values({ name, username, role, passwordHash: await bcrypt.hash(password, 12) }).returning({ id: users.id });
    await audit(admin.id, "create", "user", u.id, `role=${role}`);
  }
  revalidatePath("/users");
  redirect("/users");
}
