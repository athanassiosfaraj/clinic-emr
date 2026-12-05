import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { patients, services } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/ui";
import { InvoiceEditor } from "./invoice-editor";

export default async function NewInvoice({ searchParams }: { searchParams: Promise<{ patient?: string; visit?: string }> }) {
  await requireUser("billing");
  const { t } = await getT();
  const sp = await searchParams;
  const [svc, settings, patient] = await Promise.all([
    db.select().from(services).where(eq(services.active, true)).orderBy(asc(services.name)),
    getSettings(),
    sp.patient ? db.query.patients.findFirst({ where: eq(patients.id, Number(sp.patient)), columns: { id: true, fullName: true, phone: true } }) : null,
  ]);
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t.billing.newInvoice} />
      <InvoiceEditor t={t} services={svc.map((s) => ({ id: s.id, name: s.name, price: s.price }))} patient={patient ?? null} visitId={sp.visit ? Number(sp.visit) : null} currency={settings.currency} />
    </div>
  );
}
