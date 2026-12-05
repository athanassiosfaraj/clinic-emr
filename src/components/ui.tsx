import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className = "", bodyClass = "card-body" }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          {title && <h2 className="section-title">{title}</h2>}
          {actions && <div className="no-print flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-5 py-10 text-center text-sm text-slate-400">{children}</div>;
}

export function Stat({ label, value, tone = "brand", href }: { label: string; value: ReactNode; tone?: "brand" | "amber" | "sky" | "rose" | "violet"; href?: string }) {
  const tones = {
    brand: "bg-brand-50 text-brand-700",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
    rose: "bg-rose-50 text-rose-700",
    violet: "bg-violet-50 text-violet-700",
  };
  const body = (
    <div className="card card-body h-full transition hover:shadow-md">
      <div className="text-sm text-slate-500">{label}</div>
      <div className={`mt-2 inline-flex rounded-lg px-2 text-2xl font-bold ${tones[tone]}`}>{value}</div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

const statusTones: Record<string, string> = {
  scheduled: "bg-slate-100 text-slate-700",
  arrived: "bg-amber-100 text-amber-800",
  in_progress: "bg-sky-100 text-sky-800",
  done: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-slate-100 text-slate-400 line-through",
  no_show: "bg-rose-100 text-rose-700",
  paid: "bg-emerald-100 text-emerald-800",
  partial: "bg-amber-100 text-amber-800",
  unpaid: "bg-rose-100 text-rose-700",
  void: "bg-slate-100 text-slate-400 line-through",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <span className={`badge ${statusTones[status] ?? "bg-slate-100 text-slate-700"}`}>{label}</span>;
}

export function Field({ label, name, children, className = "", hint }: { label: string; name?: string; children: ReactNode; className?: string; hint?: string }) {
  return (
    <div className={`field ${className}`}>
      <label htmlFor={name}>{label}</label>
      {children}
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </div>
  );
}

export function Alert({ tone = "info", children }: { tone?: "info" | "error" | "warn" | "success"; children: ReactNode }) {
  const c = {
    info: "bg-sky-50 text-sky-800 border-sky-200",
    error: "bg-red-50 text-red-800 border-red-200",
    warn: "bg-amber-50 text-amber-900 border-amber-200",
    success: "bg-emerald-50 text-emerald-800 border-emerald-200",
  }[tone];
  return <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${c}`}>{children}</div>;
}
