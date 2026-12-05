"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export function LoginForm({ labels }: { labels: Record<"username" | "password" | "submit" | "invalid" | "locked", string> }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="field">
        <label htmlFor="username">{labels.username}</label>
        <input id="username" name="username" autoComplete="username" required autoFocus dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="password">{labels.password}</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required dir="ltr" />
      </div>
      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error === "locked" ? labels.locked : labels.invalid}</p>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {labels.submit}
      </button>
    </form>
  );
}
