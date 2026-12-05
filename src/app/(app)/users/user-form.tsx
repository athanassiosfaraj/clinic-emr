"use client";

import { useActionState } from "react";
import { saveUser } from "@/app/actions/settings";
import type { Dictionary } from "@/lib/i18n/en";

const ROLES = ["admin", "doctor", "reception", "nurse"] as const;

export function UserForm({ t, user }: { t: Dictionary; user?: { id: number; name: string; username: string; role: (typeof ROLES)[number]; active: boolean } }) {
  const [state, action, pending] = useActionState(saveUser, undefined);
  const u = t.users;
  const err =
    state?.error === "taken" ? u.usernameTaken : state?.error === "self" ? u.cannotDisableSelf : state?.error === "short" ? `${u.password}: 8+` : state?.error ? t.common.required : null;
  return (
    <form action={action} className="flex flex-col gap-3">
      {user && <input type="hidden" name="id" value={user.id} />}
      <div className="field">
        <label htmlFor="name">{u.name}</label>
        <input id="name" name="name" defaultValue={user?.name} required />
      </div>
      <div className="field">
        <label htmlFor="username">{u.username}</label>
        <input id="username" name="username" defaultValue={user?.username} required dir="ltr" pattern="[a-zA-Z0-9._\-]{3,}" />
      </div>
      <div className="field">
        <label htmlFor="role">{u.role}</label>
        <select id="role" name="role" defaultValue={user?.role ?? "reception"}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {t.roles[r]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="password">{user ? u.resetPassword : u.password}</label>
        <input id="password" name="password" type="password" minLength={8} required={!user} dir="ltr" autoComplete="new-password" />
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="active" defaultChecked={user?.active ?? true} /> {t.common.active}
      </label>
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={pending}>
          {t.common.save}
        </button>
        {user && (
          <a href="/users" className="btn-secondary">
            {t.common.cancel}
          </a>
        )}
      </div>
    </form>
  );
}
