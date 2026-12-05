import type { Role } from "@/db/schema";

export type Capability =
  | "patients"
  | "appointments"
  | "clinical:read"
  | "clinical:write"
  | "billing"
  | "reports"
  | "settings"
  | "users"
  | "audit";

const matrix: Record<Role, Capability[]> = {
  admin: ["patients", "appointments", "clinical:read", "clinical:write", "billing", "reports", "settings", "users", "audit"],
  doctor: ["patients", "appointments", "clinical:read", "clinical:write", "billing", "reports", "settings"],
  nurse: ["patients", "appointments", "clinical:read"],
  reception: ["patients", "appointments", "billing"],
};

export function can(role: Role, cap: Capability) {
  return matrix[role].includes(cap);
}

/** Roles that can be selected as the treating doctor. */
export const DOCTOR_ROLES: Role[] = ["admin", "doctor"];
