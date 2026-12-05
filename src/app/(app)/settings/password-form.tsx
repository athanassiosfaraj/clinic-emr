"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/actions/settings";
import type { Dictionary } from "@/lib/i18n/en";

export function PasswordForm({ t }: { t: Dictionary }) {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="grid max-w-xl gap-4 sm:grid-cols-2">
      <div className="field">
        <label htmlFor="current">{t.settings.currentPassword}</label>
        <input id="current" name="current" type="password" required autoComplete="current-password" dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="next">{t.settings.newPassword}</label>
        <input id="next" name="next" type="password" required minLength={8} autoComplete="new-password" dir="ltr" />
      </div>
      {state?.error && <p className="text-sm text-red-700 sm:col-span-2">{state.error === "wrong" ? t.settings.wrongPassword : "8+"}</p>}
      {state?.ok && <p className="text-sm text-emerald-700 sm:col-span-2">{t.common.saved}</p>}
      <div>
        <button className="btn-primary" disabled={pending}>
          {t.settings.changePassword}
        </button>
      </div>
    </form>
  );
}
