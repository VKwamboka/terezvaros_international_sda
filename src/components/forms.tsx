"use client";

import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  submitContact,
  submitFollowUp,
  submitJoin,
  submitPrayer,
  submitTestimony,
  subscribeNewsletter,
  type FormState,
} from "@/app/actions/forms";
import { consentText } from "@/lib/consent";
import { Turnstile, type TurnstileHandle } from "./Turnstile";

type Action = (prev: FormState, data: FormData) => Promise<FormState>;
const initial: FormState = { status: "idle", message: "" };

/** Field errors from the server, shared with every field in the form. */
const ErrorsContext = createContext<Record<string, string>>({});

const inputClass =
  "mt-2 block w-full rounded-md border border-navy-800/20 bg-white px-4 py-3 text-base text-ink shadow-[inset_0_1px_2px_rgba(10,20,38,0.04)] transition-colors placeholder:text-muted/70 hover:border-navy-800/40 focus:border-navy-800 focus:ring-2 focus:ring-gold-500/60 focus:outline-none aria-invalid:border-red-700 aria-invalid:ring-red-700/20";

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-red-800">
      {message}
    </p>
  );
}

export function Field({
  label,
  name,
  type = "text",
  required = false,
  hint,
  autoComplete,
  rows,
  maxLength,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  hint?: string;
  autoComplete?: string;
  rows?: number;
  maxLength?: number;
}) {
  const id = useId();
  const errors = useContext(ErrorsContext);
  const error = errors[name];
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    name,
    required,
    maxLength,
    "aria-describedby": describedBy,
    "aria-invalid": error ? true : undefined,
    className: inputClass,
  };
  return (
    <div>
      <label htmlFor={id} className="block text-[0.9375rem] font-semibold text-ink">
        {label}
        {required ? null : <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="mt-0.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {rows ? <textarea rows={rows} {...common} /> : <input type={type} autoComplete={autoComplete} {...common} />}
      <ErrorText id={`${id}-err`} message={error} />
    </div>
  );
}

function Select({
  label,
  name,
  options,
  required = false,
  placeholder,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  const error = useContext(ErrorsContext)[name];
  return (
    <div>
      <label htmlFor={id} className="block text-[0.9375rem] font-semibold text-ink">
        {label}
        {required ? null : <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <select
        id={id}
        name={name}
        required={required}
        defaultValue=""
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        className={inputClass}
      >
        <option value="" disabled={required}>
          {placeholder ?? (required ? "Choose one" : "No preference")}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ErrorText id={`${id}-err`} message={error} />
    </div>
  );
}

function Consent({ name, children }: { name: string; children: ReactNode }) {
  const id = useId();
  const error = useContext(ErrorsContext)[name];
  return (
    <div>
      <div className="flex gap-3">
        <input
          id={id}
          name={name}
          type="checkbox"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className="mt-1 size-5 shrink-0 accent-navy-800"
        />
        <label htmlFor={id} className="text-[0.9375rem] leading-relaxed text-ink">
          {children}
        </label>
      </div>
      <ErrorText id={`${id}-err`} message={error} />
    </div>
  );
}

/**
 * Shared form shell: sends to a server action without clearing what the
 * person typed if something needs fixing, shows errors in a live region,
 * and replaces itself with a thank-you message after success.
 */
function FormShell({
  action,
  children,
  submitLabel,
  pendingLabel = "Sending…",
  label,
}: {
  action: Action;
  children: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  const turnstile = useRef<TurnstileHandle>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const data = new FormData(form);
    startTransition(() => formAction(data));
    turnstile.current?.reset();
  }

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-md border border-gold-500/60 bg-white p-8">
        <p className="font-display text-[1.9rem] leading-tight font-medium text-navy-800">Thank you</p>
        <p className="mt-3 text-lg text-ink/85">{state.message}</p>
      </div>
    );
  }

  return (
    <ErrorsContext.Provider value={state.errors ?? {}}>
      <form onSubmit={onSubmit} aria-label={label} className="space-y-6">
        {/* Honeypot: hidden from people and screen readers; bots fill it in */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        {children}
        <Turnstile ref={turnstile} />
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="min-h-12 rounded-full bg-navy-800 px-8 text-[0.9375rem] font-semibold text-white shadow-[0_10px_24px_-14px_rgba(15,29,54,0.8)] transition-all duration-300 hover:-translate-y-px hover:bg-navy-950 disabled:translate-y-0 disabled:opacity-60"
          >
            {pending ? pendingLabel : submitLabel}
          </button>
        </div>
        <p role="status" aria-live="polite" className={`text-[0.9375rem] ${state.status === "error" ? "font-medium text-red-800" : ""}`}>
          {state.status === "error" ? state.message : ""}
        </p>
      </form>
    </ErrorsContext.Provider>
  );
}

export function JoinForm() {
  const [status, setStatus] = useState<"" | "student" | "working">("");
  return (
    <FormShell action={submitJoin} submitLabel="Join our community" pendingLabel="Joining…" label="Join our community">
      <Field label="Full name" name="full_name" required autoComplete="name" maxLength={120} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Email address" name="email" type="email" required autoComplete="email" />
        <Field label="Phone number" name="phone" type="tel" required autoComplete="tel" hint="Include your country code, e.g. +36" />
      </div>
      <StatusChoice status={status} setStatus={setStatus} />
      {status === "student" ? <Field label="University or institution" name="institution" required maxLength={160} /> : null}
      {status === "working" ? <Field label="Workplace or occupation" name="workplace" maxLength={160} /> : null}
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Country of origin" name="country" autoComplete="country-name" maxLength={80} />
        <Select
          label="Preferred way to contact you"
          name="contact_method"
          options={[
            { value: "email", label: "Email" },
            { value: "phone", label: "Phone call" },
            { value: "whatsapp", label: "WhatsApp" },
          ]}
        />
      </div>
      <Field label="Ministries you'd like to take part in" name="ministry_interests" hint="For example music, children, prayer or outreach" maxLength={400} />
      <Select
        label="How did you hear about us?"
        name="source"
        placeholder="Prefer not to say"
        options={["A friend or member", "Search engine", "Facebook or Instagram", "University", "Other"].map((s) => ({ value: s, label: s }))}
      />
      <Consent name="consent">
        {/* Same words as consentText.community_registration, which is what gets stored */}
        I agree that Terézváros International SDA Church stores these details to stay in touch with me, as explained in the{" "}
        <a href="/privacy" className="underline">
          privacy notice
        </a>
        . I can ask for them to be changed or deleted at any time.
      </Consent>
      <p className="text-sm text-muted">
        Joining our community keeps you in touch with church life. It isn&apos;t official church membership, which is handled by
        the church clerk.
      </p>
    </FormShell>
  );
}

function StatusChoice({ status, setStatus }: { status: string; setStatus: (s: "student" | "working") => void }) {
  const error = useContext(ErrorsContext).status;
  return (
    <fieldset aria-describedby={error ? "status-err" : undefined}>
      <legend className="text-[0.9375rem] font-semibold text-ink">Are you studying or working?</legend>
      <div className="mt-2 flex flex-wrap gap-3">
        {(["student", "working"] as const).map((v) => (
          <label
            key={v}
            className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full border px-5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-gold-500 ${
              status === v ? "border-navy-800 bg-navy-800 text-white" : "border-navy-800/25 bg-white hover:border-navy-800/50"
            }`}
          >
            <input
              type="radio"
              name="status"
              value={v}
              required
              checked={status === v}
              onChange={() => setStatus(v)}
              className="size-4 accent-gold-500"
            />
            {v === "student" ? "I'm a student" : "I'm working"}
          </label>
        ))}
      </div>
      <ErrorText id="status-err" message={error} />
    </fieldset>
  );
}

export function ContactForm() {
  return (
    <FormShell action={submitContact} submitLabel="Send message" label="Contact form">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Your name" name="name" required autoComplete="name" maxLength={120} />
        <Field label="Email address" name="email" type="email" required autoComplete="email" />
      </div>
      <Field label="Subject" name="subject" maxLength={200} />
      <Field label="Message" name="message" rows={6} required maxLength={5000} />
      <Consent name="consent">{consentText.contact_message}</Consent>
    </FormShell>
  );
}

export function PrayerForm() {
  return (
    <FormShell action={submitPrayer} submitLabel="Send prayer request" label="Prayer request">
      <Field label="Your name" name="name" hint="Leave blank to stay anonymous" autoComplete="name" maxLength={120} />
      <Field label="Email or phone" name="contact" hint="Only if you'd like someone to reach out to you" maxLength={160} />
      <Field label="Your prayer request" name="request" rows={6} required maxLength={4000} />
      <div className="flex gap-3">
        <input id="share" name="share" type="checkbox" className="mt-1 size-5 shrink-0 accent-navy-800" />
        <label htmlFor="share" className="text-[0.9375rem] leading-relaxed">
          {consentText.prayer_team_sharing}
        </label>
      </div>
      <Consent name="consent">{consentText.prayer_request}</Consent>
    </FormShell>
  );
}

export function TestimonyForm() {
  return (
    <FormShell action={submitTestimony} submitLabel="Send testimony" label="Share a testimony">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Your name" name="name" required autoComplete="name" maxLength={120} />
        <Field label="Email address" name="email" type="email" required autoComplete="email" hint="Not published" />
      </div>
      <Select
        label="Show my name as"
        name="display"
        required
        options={[
          { value: "full", label: "Full name" },
          { value: "first", label: "First name only" },
          { value: "anonymous", label: "Anonymous" },
        ]}
      />
      <Field label="Your testimony" name="text" rows={7} required maxLength={6000} />
      <Consent name="consent">{consentText.testimony_publication}</Consent>
    </FormShell>
  );
}

export function FollowUpForm() {
  return (
    <FormShell action={submitFollowUp} submitLabel="Ask someone to contact me" label="Visitor follow-up">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Your name" name="name" required autoComplete="name" maxLength={120} />
        <Field label="Email or phone" name="contact" required maxLength={160} />
      </div>
      <Field label="Anything you'd like us to know" name="message" rows={4} maxLength={2000} />
      <Consent name="consent">{consentText.visitor_followup}</Consent>
    </FormShell>
  );
}

export function NewsletterForm({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  const [state, formAction, pending] = useActionState(subscribeNewsletter, initial);
  const id = useId();
  const turnstile = useRef<TurnstileHandle>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) return form.reportValidity();
    const data = new FormData(form);
    startTransition(() => formAction(data));
    turnstile.current?.reset();
  }

  const message =
    state.status === "idle"
      ? "We'll email you to confirm. Unsubscribe in one click."
      : state.errors?.email ?? state.message;

  return (
    <form onSubmit={onSubmit} aria-label="Newsletter sign-up">
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <label htmlFor={id} className={compact ? "sr-only" : `block text-[0.9375rem] font-semibold ${dark ? "text-white" : "text-ink"}`}>
        Email address
      </label>
      <div className={`flex gap-2 ${compact ? "flex-col" : "mt-1.5 flex-col sm:flex-row"}`}>
        <input
          id={id}
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder={compact ? "Your email address" : undefined}
          aria-invalid={state.errors?.email ? true : undefined}
          className={`${inputClass} mt-0 ${dark ? "border-white/20 bg-white/5 text-white placeholder:text-white/45 hover:border-white/40 focus:border-gold-500" : ""} ${compact ? "" : "sm:max-w-xs"}`}
        />
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 shrink-0 rounded-full bg-gold-500 px-6 text-[0.9375rem] font-semibold text-navy-950 transition-colors hover:bg-gold-300 disabled:opacity-60"
        >
          {pending ? "Subscribing…" : "Subscribe"}
        </button>
      </div>
      <Turnstile ref={turnstile} />
      <p
        className={`mt-3 text-sm ${state.status === "error" ? (dark ? "font-medium text-red-300" : "font-medium text-red-800") : dark ? "text-white/60" : "text-muted"}`}
        role="status"
        aria-live="polite"
      >
        {message}
      </p>
    </form>
  );
}
