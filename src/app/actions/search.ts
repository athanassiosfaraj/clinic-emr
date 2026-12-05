"use server";

import { desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { patients } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { arabicILike } from "@/lib/search";

export type PatientHit = { id: number; fullName: string; phone: string | null };

export async function searchPatients(q: string): Promise<PatientHit[]> {
  await requireUser("patients");
  const term = q.trim();
  if (term.length < 2) return [];
  const digits = term.replace(/\D/g, "");
  return db
    .select({ id: patients.id, fullName: patients.fullName, phone: patients.phone })
    .from(patients)
    .where(
      or(
        arabicILike(patients.fullName, term),
        digits.length >= 3 ? sql`regexp_replace(coalesce(${patients.phone},''), '\\D', '', 'g') like ${"%" + digits + "%"}` : undefined,
        digits.length >= 3 ? sql`${patients.nationalId} like ${digits + "%"}` : undefined,
        digits && digits.length <= 7 ? eq(patients.id, Number(digits)) : undefined,
      ),
    )
    .orderBy(desc(patients.id))
    .limit(10);
}
