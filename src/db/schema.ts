import { relations, sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const money = (name: string) => numeric(name, { precision: 12, scale: 2, mode: "number" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const roleEnum = pgEnum("role", ["admin", "doctor", "reception", "nurse"]);
export const genderEnum = pgEnum("gender", ["male", "female"]);
export const appointmentStatusEnum = pgEnum("appointment_status", [
  "scheduled",
  "arrived",
  "in_progress",
  "done",
  "cancelled",
  "no_show",
]);
export const appointmentTypeEnum = pgEnum("appointment_type", ["new", "follow_up", "procedure", "consultation"]);
export const paymentMethodEnum = pgEnum("payment_method", ["cash", "card", "instapay", "wallet", "insurance", "other"]);

/** Single-row table holding the clinic's own details (letterhead, currency, etc.). */
export const clinicSettings = pgTable("clinic_settings", {
  id: integer("id").primaryKey().default(1),
  name: text("name").notNull().default("My Clinic"),
  nameAr: text("name_ar").notNull().default("عيادتي"),
  doctorName: text("doctor_name").notNull().default(""),
  specialty: text("specialty").notNull().default(""),
  address: text("address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  currency: text("currency").notNull().default("EGP"),
  rxFooter: text("rx_footer").notNull().default(""),
  defaultAppointmentMinutes: integer("default_appointment_minutes").notNull().default(15),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  locale: text("locale").notNull().default("ar"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const patients = pgTable(
  "patients",
  {
    id: serial("id").primaryKey(),
    fullName: text("full_name").notNull(),
    nationalId: text("national_id"),
    phone: text("phone"),
    phone2: text("phone2"),
    gender: genderEnum("gender"),
    dateOfBirth: date("date_of_birth"),
    address: text("address"),
    occupation: text("occupation"),
    maritalStatus: text("marital_status"),
    bloodType: text("blood_type"),
    allergies: text("allergies"),
    chronicConditions: text("chronic_conditions"),
    medicalHistory: text("medical_history"),
    surgicalHistory: text("surgical_history"),
    familyHistory: text("family_history"),
    currentMedications: text("current_medications"),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("patients_name_idx").on(t.fullName),
    index("patients_phone_idx").on(t.phone),
    uniqueIndex("patients_national_id_idx").on(t.nationalId).where(sql`${t.nationalId} is not null`),
  ],
);

export const appointments = pgTable(
  "appointments",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    doctorId: integer("doctor_id").references(() => users.id),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(15),
    type: appointmentTypeEnum("type").notNull().default("new"),
    status: appointmentStatusEnum("status").notNull().default("scheduled"),
    notes: text("notes"),
    createdBy: integer("created_by").references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [index("appointments_starts_idx").on(t.startsAt)],
);

export type Vitals = {
  bpSystolic?: number;
  bpDiastolic?: number;
  pulse?: number;
  temperature?: number;
  respiratoryRate?: number;
  spo2?: number;
  weight?: number;
  height?: number;
  bloodSugar?: number;
};

export const visits = pgTable(
  "visits",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    doctorId: integer("doctor_id").references(() => users.id),
    appointmentId: integer("appointment_id").references(() => appointments.id, { onDelete: "set null" }),
    visitDate: timestamp("visit_date", { withTimezone: true }).notNull().defaultNow(),
    complaint: text("complaint"),
    presentIllness: text("present_illness"),
    examination: text("examination"),
    vitals: jsonb("vitals").$type<Vitals>().notNull().default({}),
    investigations: text("investigations"),
    diagnosis: text("diagnosis"),
    icdCodes: text("icd_codes"),
    plan: text("plan"),
    notes: text("notes"),
    followUpDate: date("follow_up_date"),
    createdAt: createdAt(),
  },
  (t) => [index("visits_patient_idx").on(t.patientId)],
);

export const prescriptions = pgTable("prescriptions", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  visitId: integer("visit_id").references(() => visits.id, { onDelete: "set null" }),
  doctorId: integer("doctor_id").references(() => users.id),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const prescriptionItems = pgTable("prescription_items", {
  id: serial("id").primaryKey(),
  prescriptionId: integer("prescription_id")
    .notNull()
    .references(() => prescriptions.id, { onDelete: "cascade" }),
  drugName: text("drug_name").notNull(),
  dose: text("dose"),
  frequency: text("frequency"),
  duration: text("duration"),
  instructions: text("instructions"),
  position: integer("position").notNull().default(0),
});

/** Doctor's saved drugs for quick prescribing. */
export const drugs = pgTable("drugs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  form: text("form"),
  defaultDose: text("default_dose"),
  defaultFrequency: text("default_frequency"),
  defaultDuration: text("default_duration"),
  defaultInstructions: text("default_instructions"),
  createdAt: createdAt(),
});

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  price: money("price").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const invoices = pgTable(
  "invoices",
  {
    id: serial("id").primaryKey(),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "restrict" }),
    visitId: integer("visit_id").references(() => visits.id, { onDelete: "set null" }),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    subtotal: money("subtotal").notNull().default(0),
    discount: money("discount").notNull().default(0),
    total: money("total").notNull().default(0),
    paid: money("paid").notNull().default(0),
    notes: text("notes"),
    voided: boolean("voided").notNull().default(false),
    createdBy: integer("created_by").references(() => users.id),
  },
  (t) => [index("invoices_issued_idx").on(t.issuedAt)],
);

export const invoiceItems = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: money("unit_price").notNull().default(0),
});

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    invoiceId: integer("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    amount: money("amount").notNull(),
    method: paymentMethodEnum("method").notNull().default("cash"),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
    receivedBy: integer("received_by").references(() => users.id),
  },
  (t) => [index("payments_paid_idx").on(t.paidAt)],
);

export const attachments = pgTable("attachments", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  storagePath: text("storage_path").notNull(),
  uploadedBy: integer("uploaded_by").references(() => users.id),
  createdAt: createdAt(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: integer("entity_id"),
    details: text("details"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);

export const patientsRelations = relations(patients, ({ many }) => ({
  appointments: many(appointments),
  visits: many(visits),
  prescriptions: many(prescriptions),
  invoices: many(invoices),
  attachments: many(attachments),
}));
export const appointmentsRelations = relations(appointments, ({ one }) => ({
  patient: one(patients, { fields: [appointments.patientId], references: [patients.id] }),
  doctor: one(users, { fields: [appointments.doctorId], references: [users.id] }),
}));
export const visitsRelations = relations(visits, ({ one, many }) => ({
  patient: one(patients, { fields: [visits.patientId], references: [patients.id] }),
  doctor: one(users, { fields: [visits.doctorId], references: [users.id] }),
  prescriptions: many(prescriptions),
}));
export const prescriptionsRelations = relations(prescriptions, ({ one, many }) => ({
  patient: one(patients, { fields: [prescriptions.patientId], references: [patients.id] }),
  visit: one(visits, { fields: [prescriptions.visitId], references: [visits.id] }),
  doctor: one(users, { fields: [prescriptions.doctorId], references: [users.id] }),
  items: many(prescriptionItems),
}));
export const prescriptionItemsRelations = relations(prescriptionItems, ({ one }) => ({
  prescription: one(prescriptions, { fields: [prescriptionItems.prescriptionId], references: [prescriptions.id] }),
}));
export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  patient: one(patients, { fields: [invoices.patientId], references: [patients.id] }),
  items: many(invoiceItems),
  payments: many(payments),
}));
export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, { fields: [invoiceItems.invoiceId], references: [invoices.id] }),
}));
export const paymentsRelations = relations(payments, ({ one }) => ({
  invoice: one(invoices, { fields: [payments.invoiceId], references: [invoices.id] }),
}));
export const attachmentsRelations = relations(attachments, ({ one }) => ({
  patient: one(patients, { fields: [attachments.patientId], references: [patients.id] }),
}));

export type Role = (typeof roleEnum.enumValues)[number];
export type Patient = typeof patients.$inferSelect;
export type User = typeof users.$inferSelect;
