"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { inputClass, primaryButton } from "./ui";

export function ChangePassword() {
  const [state, setState] = useState<{ ok?: boolean; text: string; fields?: Record<string, string> }>({ text: "" });
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    if (d.get("newPassword") !== d.get("confirm")) {
      setState({ ok: false, text: "The new passwords don't match.", fields: { confirm: "The new passwords don't match." } });
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ message: string }>("POST", "/auth/password/change", { currentPassword: d.get("currentPassword"), newPassword: d.get("newPassword") });
      setState({ ok: true, text: res.message });
      form.reset();
    } catch (err) {
      setState({ ok: false, text: err instanceof ApiError ? err.message : "Something went wrong.", fields: err instanceof ApiError ? err.fields : undefined });
    } finally {
      setBusy(false);
    }
  }
  const field = (name: string, label: string, auto: string, hint?: string) => (
    <label className="block text-[0.9375rem] font-semibold">
      {label}
      {hint ? <span className="block text-sm font-normal text-muted">{hint}</span> : null}
      <input name={name} type="password" autoComplete={auto} required minLength={name === "currentPassword" ? 1 : 12} className={inputClass} />
      {state.fields?.[name] ? <span className="mt-1 block text-sm text-red-800">{state.fields[name]}</span> : null}
    </label>
  );
  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4">
      {field("currentPassword", "Current password", "current-password")}
      {field("newPassword", "New password", "new-password", "At least 12 characters.")}
      {field("confirm", "Repeat the new password", "new-password")}
      <button className={primaryButton} disabled={busy}>
        {busy ? "Saving…" : "Change password"}
      </button>
      {state.text ? (
        <p role={state.ok ? "status" : "alert"} className={`text-[0.9375rem] ${state.ok ? "text-emerald-900" : "font-medium text-red-800"}`}>
          {state.text}
        </p>
      ) : null}
    </form>
  );
}
