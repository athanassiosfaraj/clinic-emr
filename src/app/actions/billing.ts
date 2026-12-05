"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { invoiceItems, invoices, paymentMethodEnum, payments } from "@/db/schema";
import { audit, requireUser } from "@/lib/auth";
import { int, num, str } from "@/lib/forms";

type Method = (typeof paymentMethodEnum.enumValues)[number];
const round = (n: number) => Math.round(n * 100) / 100;

export type InvoiceInput = {
  patientId: number;
  visitId: number | null;
  items: { description: string; quantity: number; unitPrice: number }[];
  discount: number;
  paidNow: number;
  method: Method;
  notes: string;
};

export async function createInvoice(input: InvoiceInput) {
  const user = await requireUser("billing");
  const items = input.items
    .map((i) => ({ description: i.description.trim(), quantity: Math.max(1, Math.trunc(i.quantity || 1)), unitPrice: round(Math.max(0, i.unitPrice || 0)) }))
    .filter((i) => i.description);
  if (!input.patientId) return { error: "patient" as const };
  if (items.length === 0) return { error: "items" as const };
  const subtotal = round(items.reduce((s, i) => s + i.quantity * i.unitPrice, 0));
  const discount = round(Math.min(Math.max(0, input.discount || 0), subtotal));
  const total = round(subtotal - discount);
  const paidNow = round(Math.min(Math.max(0, input.paidNow || 0), total));
  const method = paymentMethodEnum.enumValues.includes(input.method) ? input.method : "cash";

  const id = await db.transaction(async (tx) => {
    const [inv] = await tx
      .insert(invoices)
      .values({ patientId: input.patientId, visitId: input.visitId, subtotal, discount, total, paid: paidNow, notes: input.notes.trim() || null, createdBy: user.id })
      .returning({ id: invoices.id });
    await tx.insert(invoiceItems).values(items.map((i) => ({ ...i, invoiceId: inv.id })));
    if (paidNow > 0) await tx.insert(payments).values({ invoiceId: inv.id, amount: paidNow, method, receivedBy: user.id });
    return inv.id;
  });
  await audit(user.id, "create", "invoice", id, `total=${total}`);
  revalidatePath("/billing");
  return { id };
}

export async function addPayment(fd: FormData) {
  const user = await requireUser("billing");
  const invoiceId = int(fd, "invoiceId")!;
  const amount = round(num(fd, "amount") ?? 0);
  const method = (str(fd, "method") ?? "cash") as Method;
  const inv = await db.query.invoices.findFirst({ where: eq(invoices.id, invoiceId) });
  if (!inv || inv.voided || amount <= 0) redirect(`/billing/${invoiceId}`);
  const due = round(inv.total - inv.paid);
  const pay = Math.min(amount, due);
  if (pay > 0) {
    await db.transaction(async (tx) => {
      await tx.insert(payments).values({ invoiceId, amount: pay, method: paymentMethodEnum.enumValues.includes(method) ? method : "cash", receivedBy: user.id });
      await tx.update(invoices).set({ paid: sql`${invoices.paid} + ${pay}` }).where(eq(invoices.id, invoiceId));
    });
    await audit(user.id, "payment", "invoice", invoiceId, `amount=${pay}`);
  }
  revalidatePath(`/billing/${invoiceId}`);
  redirect(`/billing/${invoiceId}`);
}

export async function voidInvoice(fd: FormData) {
  const user = await requireUser("reports"); // doctors/admins only
  const id = int(fd, "id")!;
  await db.update(invoices).set({ voided: true }).where(eq(invoices.id, id));
  await audit(user.id, "void", "invoice", id);
  revalidatePath(`/billing/${id}`);
  redirect(`/billing/${id}`);
}
