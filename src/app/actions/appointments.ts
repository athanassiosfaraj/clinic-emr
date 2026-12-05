"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { appointments, appointmentStatusEnum, appointmentTypeEnum } from "@/db/schema";
import { audit, requireUser } from "@/lib/auth";
import { int, str } from "@/lib/forms";
import { isoDay } from "@/lib/format";

type Status = (typeof appointmentStatusEnum.enumValues)[number];
type ApptType = (typeof appointmentTypeEnum.enumValues)[number];

export async function setAppointmentStatus(fd: FormData) {
  const user = await requireUser("appointments");
  const id = int(fd, "id");
  const status = str(fd, "status") as Status | null;
  if (!id || !status || !appointmentStatusEnum.enumValues.includes(status)) return;
  const [appt] = await db.update(appointments).set({ status }).where(eq(appointments.id, id)).returning();
  await audit(user.id, `appointment:${status}`, "appointment", id);
  revalidatePath("/");
  revalidatePath("/appointments");
  if (status === "in_progress" && appt) {
    redirect(`/patients/${appt.patientId}/visits/new?appointment=${appt.id}`);
  }
}

export async function createAppointment(_prev: { error?: string } | undefined, fd: FormData) {
  const user = await requireUser("appointments");
  const patientId = int(fd, "patientId");
  const walkIn = str(fd, "walkIn") === "1";
  const startsRaw = str(fd, "startsAt");
  if (!patientId) return { error: "patient" };
  const startsAt = walkIn ? new Date() : startsRaw ? new Date(startsRaw) : null;
  if (!startsAt || isNaN(startsAt.getTime())) return { error: "date" };
  const type = (str(fd, "type") ?? "new") as ApptType;
  const [appt] = await db
    .insert(appointments)
    .values({
      patientId,
      doctorId: int(fd, "doctorId"),
      startsAt,
      durationMinutes: int(fd, "durationMinutes") ?? 15,
      type: appointmentTypeEnum.enumValues.includes(type) ? type : "new",
      status: walkIn ? "arrived" : "scheduled",
      notes: str(fd, "notes"),
      createdBy: user.id,
    })
    .returning();
  await audit(user.id, "create", "appointment", appt.id);
  revalidatePath("/appointments");
  redirect(`/appointments?day=${isoDay(startsAt)}`);
}

export async function deleteAppointment(fd: FormData) {
  const user = await requireUser("appointments");
  const id = int(fd, "id");
  if (!id) return;
  await db.delete(appointments).where(and(eq(appointments.id, id)));
  await audit(user.id, "delete", "appointment", id);
  revalidatePath("/appointments");
}
