import "server-only";
import { db } from "@/db";

export async function getSettings() {
  const s = await db.query.clinicSettings.findFirst();
  if (!s) throw new Error("Clinic settings missing; run migrations");
  return s;
}
