"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { api } from "@/lib/api/browser";
import { ApiError } from "@/lib/api/errors";
import { inputClass } from "./ui";

const button =
  "min-h-12 w-full rounded-full bg-navy-800 px-6 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-navy-950 disabled:opacity-60";

type State = { status: "idle" | "pending" | "success" | "error"; message: string; fields?: Record<string, string> };

function Label({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-[0.9375rem] font-semibold text-ink">
      {children}
    </label>
  );
}

function Status({ state }: { state: State }) {
  return (
    <p role="status" aria-live="polite" className={`text-[0.9375rem] ${state.status === "error" ? "font-medium text-red-800" : "text-navy-800"}`}>
      {state.status === "error" || state.status === "success" ? state.message : ""}
    </p>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-sm font-medium text-red-800">{message}</p> : null;
}

function useSubmit(run: (data: FormData) => Promise<string | void>) {
  const [state, setState] = useState<State>({ status: "idle", message: "" });
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState({ status: "pending", message: "" });
    try {
      const message = await run(new FormData(e.currentTarget));
      setState({ status: "success", message: message ?? "" });
    } catch (error) {
      setState({
        status: "error",
        message: error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
        fields: error instanceof ApiError ? error.fields : undefined,
      });
    }
  }
  return { state, onSubmit, pending: state.status === "pending" };
}

export function SignInForm() {
  const router = useRouter();
  const { state, onSubmit, pending } = useSubmit(async (data) => {
    await api("POST", "/auth/login", { email: data.get("email"), password: data.get("password") });
    router.replace("/admin");
    router.refresh();
  });
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <Label htmlFor="email">Email address</Label>
        <input id="email" name="email" type="email" autoComplete="username" required className={inputClass} />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      <button type="submit" disabled={pending} className={button}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      {state.status === "error" ? <Status state={state} /> : null}
      <p className="text-center text-sm">
        <Link href="/admin/forgot-password" className="link-underline text-navy-800">
          Forgot your password?
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const { state, onSubmit, pending } = useSubmit(async (data) => {
    const res = await api<{ message: string }>("POST", "/auth/password/forgot", { email: data.get("email") });
    return res.message;
  });
  if (state.status === "success") return <Status state={state} />;
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <Label htmlFor="email">Email address</Label>
        <input id="email" name="email" type="email" autoComplete="username" required className={inputClass} />
      </div>
      <button type="submit" disabled={pending} className={button}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
      <Status state={state} />
    </form>
  );
}

/** Choosing a password from an invitation or a reset link. */
export function SetPasswordForm({ token, kind }: { token: string; kind: "invite" | "reset" }) {
  const [mismatch, setMismatch] = useState(false);
  const { state, onSubmit, pending } = useSubmit(async (data) => {
    const res = await api<{ message: string }>("POST", kind === "invite" ? "/auth/invite/accept" : "/auth/password/reset", {
      token,
      password: data.get("password"),
    });
    return res.message;
  });
  if (state.status === "success") {
    return (
      <div className="space-y-6">
        <Status state={state} />
        <Link href="/admin/login" className={`${button} inline-flex items-center justify-center no-underline`}>
          Go to sign-in
        </Link>
      </div>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        const data = new FormData(e.currentTarget);
        if (data.get("password") !== data.get("confirm")) {
          e.preventDefault();
          setMismatch(true);
          return;
        }
        setMismatch(false);
        onSubmit(e);
      }}
      className="space-y-5"
    >
      <div>
        <Label htmlFor="password">{kind === "invite" ? "Choose a password" : "New password"}</Label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required className={inputClass} />
        <p className="mt-1 text-sm text-muted">At least 12 characters. A short sentence is easy to remember and hard to guess.</p>
        <FieldError message={state.fields?.password} />
      </div>
      <div>
        <Label htmlFor="confirm">Repeat the password</Label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={12} required className={inputClass} />
        <FieldError message={mismatch ? "The two passwords don't match." : undefined} />
      </div>
      <button type="submit" disabled={pending} className={button}>
        {pending ? "Saving…" : "Save password"}
      </button>
      <Status state={state} />
    </form>
  );
}
