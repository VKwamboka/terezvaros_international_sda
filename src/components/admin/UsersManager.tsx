"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { Card, inputClass, primaryButton, secondaryButton } from "./ui";

type User = { id: string; email: string; name: string; isActive: boolean; invitePending: boolean; lastLoginAt: string | null; roles: string[] };
type Role = { key: string; name: string; description: string | null };

const when = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Budapest", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) : "Never";

function InviteLink({ url, emailed }: { url: string; emailed: boolean }) {
  return (
    <div role="status" className="mt-4 rounded-md bg-gold-300/25 p-4 text-[0.9375rem]">
      <p>{emailed ? "Invitation sent by email. You can also pass on this one-time link:" : "Email isn't set up yet, so send this one-time link yourself (valid for 7 days):"}</p>
      <input readOnly value={url} onFocus={(e) => e.target.select()} className={`${inputClass} font-mono text-sm`} aria-label="Invitation link" />
    </div>
  );
}

export function UsersManager({ users, roles, currentUserId }: { users: User[]; roles: Role[]; currentUserId: string }) {
  const router = useRouter();
  const [invite, setInvite] = useState<{ url: string; emailed: boolean } | null>(null);
  const [error, setError] = useState<{ text: string; fields?: Record<string, string> } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError(null);
    setInvite(null);
    try {
      const res = await api<{ inviteUrl: string; emailed: boolean }>("POST", "/admin/users", {
        name: data.get("name"),
        email: data.get("email"),
        roles: [data.get("role")],
      });
      setInvite({ url: res.inviteUrl, emailed: res.emailed });
      form.reset();
      router.refresh();
    } catch (err) {
      setError({ text: err instanceof ApiError ? err.message : "Something went wrong.", fields: err instanceof ApiError ? err.fields : undefined });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="font-display text-2xl font-medium">Invite someone</h2>
        <p className="mt-1 text-[0.9375rem] text-muted">They get a link to choose their own password. There&apos;s no public sign-up.</p>
        <form onSubmit={onInvite} className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr_12rem_auto] sm:items-end">
          <label className="text-[0.9375rem] font-semibold">
            Name
            <input name="name" required className={inputClass} />
            {error?.fields?.name ? <span className="mt-1 block text-sm text-red-800">{error.fields.name}</span> : null}
          </label>
          <label className="text-[0.9375rem] font-semibold">
            Email
            <input name="email" type="email" required className={inputClass} />
            {error?.fields?.email ? <span className="mt-1 block text-sm text-red-800">{error.fields.email}</span> : null}
          </label>
          <label className="text-[0.9375rem] font-semibold">
            Role
            <select name="role" className={inputClass} defaultValue="editor">
              {roles.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <button className={primaryButton} disabled={busy}>
            {busy ? "Inviting…" : "Send invitation"}
          </button>
        </form>
        {error ? (
          <p role="alert" className="mt-3 text-[0.9375rem] font-medium text-red-800">
            {error.text}
          </p>
        ) : null}
        {invite ? <InviteLink {...invite} /> : null}
        <ul className="mt-5 space-y-1 text-sm text-muted">
          {roles.map((r) => (
            <li key={r.key}>
              <strong className="text-ink">{r.name}:</strong> {r.description}
            </li>
          ))}
        </ul>
      </Card>

      <ul className="space-y-3">
        {users.map((u) => (
          <UserRow key={u.id} user={u} roles={roles} isMe={u.id === currentUserId} />
        ))}
      </ul>
    </div>
  );
}

function UserRow({ user, roles, isMe }: { user: User; roles: Role[]; isMe: boolean }) {
  const router = useRouter();
  const [role, setRole] = useState(user.roles[0] ?? "editor");
  const [note, setNote] = useState("");
  const [invite, setInvite] = useState<{ url: string; emailed: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  async function act(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setNote("");
    try {
      await fn();
      setNote(ok);
      router.refresh();
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <li className="rounded-lg bg-white p-5 shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-semibold">
            {user.name} {isMe ? <span className="font-normal text-muted">(you)</span> : null}
          </p>
          <p className="text-sm text-muted">
            {user.email} · {user.invitePending ? "Invitation not accepted yet" : `Last sign-in: ${when(user.lastLoginAt)}`}
            {user.isActive ? "" : " · Deactivated"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label={`Role for ${user.name}`} className={`${inputClass} mt-0 w-40`} value={role} onChange={(e) => setRole(e.target.value)} disabled={busy}>
            {roles.map((r) => (
              <option key={r.key} value={r.key}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={secondaryButton}
            disabled={busy || role === user.roles[0]}
            onClick={() => act(() => api("PATCH", `/admin/users/${user.id}`, { roles: [role] }), "Role changed. They'll need to sign in again.")}
          >
            Change role
          </button>
          {user.invitePending ? (
            <button
              type="button"
              className={secondaryButton}
              disabled={busy}
              onClick={() =>
                act(async () => {
                  const res = await api<{ inviteUrl: string; emailed: boolean }>("POST", `/admin/users/${user.id}/invite`);
                  setInvite({ url: res.inviteUrl, emailed: res.emailed });
                }, "New invitation created.")
              }
            >
              Resend invitation
            </button>
          ) : null}
          {!isMe ? (
            <button
              type="button"
              className={secondaryButton}
              disabled={busy}
              onClick={() => act(() => api("PATCH", `/admin/users/${user.id}`, { isActive: !user.isActive }), user.isActive ? "Deactivated and signed out." : "Reactivated.")}
            >
              {user.isActive ? "Deactivate" : "Reactivate"}
            </button>
          ) : null}
        </div>
      </div>
      {note ? (
        <p role="status" className="mt-2 text-sm">
          {note}
        </p>
      ) : null}
      {invite ? <InviteLink {...invite} /> : null}
    </li>
  );
}
