export type InvoiceStatus = "paid" | "partial" | "unpaid" | "void";

export function invoiceStatus(inv: { total: number; paid: number; voided: boolean }): InvoiceStatus {
  if (inv.voided) return "void";
  if (inv.paid >= inv.total - 0.001) return "paid";
  if (inv.paid > 0) return "partial";
  return "unpaid";
}

export function statusKey(s: InvoiceStatus) {
  return ({ paid: "statusPaid", partial: "statusPartial", unpaid: "statusUnpaid", void: "statusVoid" } as const)[s];
}
