"use server";

import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { attachments, patients } from "@/db/schema";
import { audit, requireUser } from "@/lib/auth";
import { str } from "@/lib/forms";
import { can } from "@/lib/permissions";
import { uploadDir } from "@/lib/uploads";

function readPatient(fd: FormData, clinical: boolean) {
  const gender = str(fd, "gender");
  const base = {
    fullName: str(fd, "fullName") ?? "",
    nationalId: str(fd, "nationalId"),
    phone: str(fd, "phone"),
    phone2: str(fd, "phone2"),
    gender: gender === "male" || gender === "female" ? gender : null,
    dateOfBirth: str(fd, "dateOfBirth"),
    address: str(fd, "address"),
    occupation: str(fd, "occupation"),
    maritalStatus: str(fd, "maritalStatus"),
    notes: str(fd, "notes"),
  } as const;
  if (!clinical) return base;
  return {
    ...base,
    bloodType: str(fd, "bloodType"),
    allergies: str(fd, "allergies"),
    chronicConditions: str(fd, "chronicConditions"),
    medicalHistory: str(fd, "medicalHistory"),
    surgicalHistory: str(fd, "surgicalHistory"),
    familyHistory: str(fd, "familyHistory"),
    currentMedications: str(fd, "currentMedications"),
  };
}

export type PatientFormState = { error?: "name" | "nationalId" } | undefined;

export async function savePatient(_prev: PatientFormState, fd: FormData): Promise<PatientFormState> {
  const user = await requireUser("patients");
  const id = Number(fd.get("id")) || null;
  const data = readPatient(fd, can(user.role, "clinical:write"));
  if (!data.fullName) return { error: "name" };
  if (data.nationalId) {
    const dup = await db.query.patients.findFirst({
      where: id ? and(eq(patients.nationalId, data.nationalId), ne(patients.id, id)) : eq(patients.nationalId, data.nationalId),
      columns: { id: true },
    });
    if (dup) return { error: "nationalId" };
  }
  let patientId = id;
  if (id) {
    await db.update(patients).set({ ...data, updatedAt: new Date() }).where(eq(patients.id, id));
    await audit(user.id, "update", "patient", id);
  } else {
    const [p] = await db.insert(patients).values(data).returning({ id: patients.id });
    patientId = p.id;
    await audit(user.id, "create", "patient", p.id);
  }
  revalidatePath("/patients");
  const next = str(fd, "next");
  if (next === "appointment") redirect(`/appointments/new?patient=${patientId}`);
  redirect(`/patients/${patientId}`);
}

export async function deletePatient(fd: FormData) {
  const user = await requireUser("users");
  const id = Number(fd.get("id"));
  if (!id) return;
  try {
    await db.delete(patients).where(eq(patients.id, id));
  } catch {
    // Patients with invoices are protected (financial records must be kept).
    redirect(`/patients/${id}?error=hasInvoices`);
  }
  await audit(user.id, "delete", "patient", id);
  redirect("/patients");
}

const MAX_UPLOAD = 15 * 1024 * 1024;
const ALLOWED = /^(image\/(png|jpeg|webp|gif|heic)|application\/pdf)$/;

export async function uploadAttachment(fd: FormData) {
  const user = await requireUser("patients");
  const patientId = Number(fd.get("patientId"));
  const file = fd.get("file");
  if (!patientId || !(file instanceof File) || file.size === 0) return;
  if (file.size > MAX_UPLOAD || !ALLOWED.test(file.type)) redirect(`/patients/${patientId}?tab=files&error=file`);
  const dir = path.join(uploadDir(), String(patientId));
  await mkdir(dir, { recursive: true });
  const ext = path.extname(file.name).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 6);
  const storageName = `${randomUUID()}${ext}`;
  await writeFile(path.join(dir, storageName), Buffer.from(await file.arrayBuffer()));
  const [a] = await db
    .insert(attachments)
    .values({
      patientId,
      title: str(fd, "title") ?? file.name,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      storagePath: path.join(String(patientId), storageName),
      uploadedBy: user.id,
    })
    .returning({ id: attachments.id });
  await audit(user.id, "upload", "attachment", a.id);
  revalidatePath(`/patients/${patientId}`);
}

export async function deleteAttachment(fd: FormData) {
  const user = await requireUser("clinical:write");
  const id = Number(fd.get("id"));
  const a = await db.query.attachments.findFirst({ where: eq(attachments.id, id) });
  if (!a) return;
  await db.delete(attachments).where(eq(attachments.id, id));
  await unlink(path.join(uploadDir(), a.storagePath)).catch(() => {});
  await audit(user.id, "delete", "attachment", id);
  revalidatePath(`/patients/${a.patientId}`);
}
