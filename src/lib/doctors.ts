import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { DOCTOR_ROLES } from "./permissions";

export function listDoctors() {
  return db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(and(inArray(users.role, DOCTOR_ROLES), eq(users.active, true)))
    .orderBy(asc(users.name));
}
