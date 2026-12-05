"use client";

import { useActionState } from "react";
import { firstRunSetup } from "@/app/actions/setup";

type L = Record<"intro" | "clinicName" | "specialty" | "name" | "username" | "usernameHint" | "password" | "passwordHint" | "submit" | "missing" | "badUsername" | "badPassword", string>;

export function SetupForm({ l }: { l: L }) {
  const [state, action, pending] = useActionState(firstRunSetup, undefined);
  const err = state?.error === "missing" ? l.missing : state?.error === "username" ? l.badUsername : state?.error === "password" ? l.badPassword : null;
  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{l.intro}</p>
      <div className="field">
        <label htmlFor="clinicName">{l.clinicName}</label>
        <input id="clinicName" name="clinicName" required />
      </div>
      <div className="field">
        <label htmlFor="specialty">{l.specialty}</label>
        <input id="specialty" name="specialty" />
      </div>
      <div className="field">
        <label htmlFor="name">{l.name}</label>
        <input id="name" name="name" required />
      </div>
      <div className="field">
        <label htmlFor="username">{l.username}</label>
        <input id="username" name="username" required dir="ltr" autoComplete="username" />
        <span className="text-xs text-slate-500">{l.usernameHint}</span>
      </div>
      <div className="field">
        <label htmlFor="password">{l.password}</label>
        <input id="password" name="password" type="password" required minLength={8} dir="ltr" autoComplete="new-password" />
        <span className="text-xs text-slate-500">{l.passwordHint}</span>
      </div>
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {l.submit}
      </button>
    </form>
  );
}
