import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { db } from "@/db";
import { logout } from "@/app/actions/auth";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { LanguageSwitch } from "@/components/language-switch";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { t, locale } = await getT();
  const settings = await db.query.clinicSettings.findFirst();
  const clinicName = settings ? (locale === "ar" ? settings.nameAr : settings.name) : t.appName;

  const items: NavItem[] = [
    { href: "/", label: t.nav.dashboard, icon: "home", show: true },
    { href: "/appointments", label: t.nav.appointments, icon: "calendar", show: can(user.role, "appointments") },
    { href: "/patients", label: t.nav.patients, icon: "users", show: can(user.role, "patients") },
    { href: "/billing", label: t.nav.billing, icon: "wallet", show: can(user.role, "billing") },
    { href: "/reports", label: t.nav.reports, icon: "chart", show: can(user.role, "reports") },
    { href: "/settings", label: t.nav.settings, icon: "cog", show: true },
    { href: "/users", label: t.nav.users, icon: "shield", show: can(user.role, "users") },
    { href: "/audit", label: t.nav.audit, icon: "list", show: can(user.role, "audit") },
    { href: "/backup", label: t.nav.backup, icon: "database", show: can(user.role, "users") },
  ].filter((i) => i.show) as NavItem[];

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-lg text-white">✚</div>
        <div className="min-w-0">
          <div className="truncate font-bold text-slate-900">{clinicName}</div>
          <div className="truncate text-xs text-slate-500">{settings?.specialty || t.appName}</div>
        </div>
      </div>
      <NavLinks items={items} />
      <div className="mt-auto border-t border-slate-200 p-4">
        <div className="mb-3">
          <div className="truncate text-sm font-semibold text-slate-800">{user.name}</div>
          <div className="text-xs text-slate-500">{t.roles[user.role]}</div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitch locale={locale} back="/" />
          <form action={logout}>
            <button className="btn-secondary btn-sm">{t.nav.logout}</button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print hidden w-64 shrink-0 border-e border-slate-200 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">{sidebar}</aside>
      <details className="no-print group border-b border-slate-200 bg-white lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3">
          <span className="font-bold text-slate-900">{clinicName}</span>
          <span className="text-2xl text-slate-500">☰</span>
        </summary>
        <div className="border-t border-slate-200">{sidebar}</div>
      </details>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
