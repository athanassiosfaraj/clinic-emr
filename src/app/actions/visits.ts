"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { appointments, drugs, prescriptionItems, prescriptions, visits, type Vitals } from "@/db/schema";
import { audit, requireUser } from "@/lib/auth";
import { int, num, str } from "@/lib/forms";

const VITAL_KEYS: (keyof Vitals)[] = ["bpSystolic", "bpDiastolic", "pulse", "temperature", "respiratoryRate", "spo2", "weight", "height", "bloodSugar"];

export async function saveVisit(fd: FormData) {
  const user = await requireUser("clinical:write");
  const patientId = int(fd, "patientId")!;
  const visitId = int(fd, "visitId");
  const appointmentId = int(fd, "appointmentId");
  const vitals: Vitals = {};
  for (const k of VITAL_KEYS) {
    const v = num(fd, k);
    if (v !== null) vitals[k] = v;
  }
  const visitDateRaw = str(fd, "visitDate");
  const data = {
    patientId,
    doctorId: int(fd, "doctorId") ?? user.id,
    visitDate: visitDateRaw ? new Date(visitDateRaw) : new Date(),
    complaint: str(fd, "complaint"),
    presentIllness: str(fd, "presentIllness"),
    examination: str(fd, "examination"),
    vitals,
    investigations: str(fd, "investigations"),
    diagnosis: str(fd, "diagnosis"),
    icdCodes: str(fd, "icdCodes"),
    plan: str(fd, "plan"),
    notes: str(fd, "notes"),
    followUpDate: str(fd, "followUpDate"),
  };
  let id = visitId;
  if (visitId) {
    await db.update(visits).set(data).where(eq(visits.id, visitId));
    await audit(user.id, "update", "visit", visitId);
  } else {
    const [v] = await db.insert(visits).values({ ...data, appointmentId }).returning({ id: visits.id });
    id = v.id;
    await audit(user.id, "create", "visit", v.id);
    if (appointmentId) await db.update(appointments).set({ status: "done" }).where(eq(appointments.id, appointmentId));
  }
  revalidatePath(`/patients/${patientId}`);
  revalidatePath("/");
  if (str(fd, "then") === "rx") redirect(`/prescriptions/new?visit=${id}`);
  redirect(`/patients/${patientId}/visits/${id}?saved=1`);
}

export async function deleteVisit(fd: FormData) {
  const user = await requireUser("clinical:write");
  const id = int(fd, "id")!;
  const v = await db.query.visits.findFirst({ where: eq(visits.id, id) });
  if (!v) return;
  await db.delete(visits).where(eq(visits.id, id));
  await audit(user.id, "delete", "visit", id);
  redirect(`/patients/${v.patientId}?tab=visits`);
}

export type RxItemInput = { drugName: string; dose?: string; frequency?: string; duration?: string; instructions?: string };

export async function savePrescription(input: { patientId: number; visitId: number | null; notes: string; items: RxItemInput[]; replaceId?: number | null }) {
  const user = await requireUser("clinical:write");
  const items = input.items.map((i) => ({ ...i, drugName: i.drugName.trim() })).filter((i) => i.drugName);
  if (items.length === 0) return { error: "empty" as const };
  const id = await db.transaction(async (tx) => {
    const [rx] = await tx
      .insert(prescriptions)
      .values({ patientId: input.patientId, visitId: input.visitId, doctorId: user.id, notes: input.notes.trim() || null })
      .returning({ id: prescriptions.id });
    await tx.insert(prescriptionItems).values(
      items.map((i, position) => ({
        prescriptionId: rx.id,
        drugName: i.drugName,
        dose: i.dose?.trim() || null,
        frequency: i.frequency?.trim() || null,
        duration: i.duration?.trim() || null,
        instructions: i.instructions?.trim() || null,
        position,
      })),
    );
    // Remember every prescribed drug so it autocompletes next time.
    await tx
      .insert(drugs)
      .values(
        items.map((i) => ({
          name: i.drugName,
          defaultDose: i.dose?.trim() || null,
          defaultFrequency: i.frequency?.trim() || null,
          defaultDuration: i.duration?.trim() || null,
          defaultInstructions: i.instructions?.trim() || null,
        })),
      )
      .onConflictDoNothing({ target: drugs.name });
    if (input.replaceId) {
      const old = await tx.query.prescriptions.findFirst({ where: eq(prescriptions.id, input.replaceId) });
      if (old && old.patientId === input.patientId) await tx.delete(prescriptions).where(eq(prescriptions.id, old.id));
    }
    return rx.id;
  });
  await audit(user.id, "create", "prescription", id);
  revalidatePath(`/patients/${input.patientId}`);
  return { id };
}

export async function deletePrescription(fd: FormData) {
  const user = await requireUser("clinical:write");
  const id = int(fd, "id")!;
  const [rx] = await db.delete(prescriptions).where(eq(prescriptions.id, id)).returning();
  await audit(user.id, "delete", "prescription", id);
  if (rx?.visitId) redirect(`/patients/${rx.patientId}/visits/${rx.visitId}`);
  redirect(`/patients/${rx?.patientId}?tab=prescriptions`);
}

