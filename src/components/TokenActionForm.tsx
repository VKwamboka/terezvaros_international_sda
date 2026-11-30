"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions/forms";

/** A single-button form that posts a token from an email link to a server action. */
export function TokenActionForm({
  action,
  token,
  label,
  pendingLabel,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  token: string;
  label: string;
  pendingLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle", message: "" } as FormState);

  if (state.status === "success") {
    return (
      <p role="status" className="font-display text-[1.9rem] leading-tight font-medium text-navy-800">
        {state.message}
      </p>
    );
  }
  return (
    <form action={formAction}>
      <input type="hidden" name="token" value={token} />
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-full bg-navy-800 px-8 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-navy-950 disabled:opacity-60"
      >
        {pending ? pendingLabel : label}
      </button>
      <p role="status" aria-live="polite" className="mt-4 font-medium text-red-800">
        {state.status === "error" ? state.message : ""}
      </p>
    </form>
  );
}
