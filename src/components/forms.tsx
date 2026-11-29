"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";

/**
 * Form UI. In this phase submissions are checked in the browser but not sent:
 * Phase 2 connects every form to a server action with spam protection,
 * rate limiting and storage in Supabase.
 */

const inputClass =
  "mt-2 block w-full rounded-md border border-navy-800/20 bg-white px-4 py-3 text-base text-ink shadow-[inset_0_1px_2px_rgba(10,20,38,0.04)] transition-colors placeholder:text-muted/70 hover:border-navy-800/40 focus:border-navy-800 focus:ring-2 focus:ring-gold-500/60 focus:outline-none";

export function Field({
  label,
  name,
  type = "text",
  required = false,
  hint,
  autoComplete,
  rows,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  hint?: string;
  autoComplete?: string;
  rows?: number;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-[0.9375rem] font-semibold text-ink">
        {label}
        {required ? null : <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {hint ? (
        <p id={hintId} className="mt-0.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {rows ? (
        <textarea id={id} name={name} required={required} rows={rows} aria-describedby={hintId} className={inputClass} />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          required={required}
          autoComplete={autoComplete}
          aria-describedby={hintId}
          className={inputClass}
        />
      )}
    </div>
  );
}

function Select({
  label,
  name,
  options,
  required = false,
}: {
  label: string;
  name: string;
  options: string[];
  required?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-[0.9375rem] font-semibold text-ink">
        {label}
        {required ? null : <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <select id={id} name={name} required={required} defaultValue="" className={inputClass}>
        <option value="" disabled>
          Choose one
        </option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}

function Consent({ name, children }: { name: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="flex gap-3">
      <input id={id} name={name} type="checkbox" required className="mt-1 size-5 shrink-0 accent-navy-800" />
      <label htmlFor={id} className="text-[0.9375rem] leading-relaxed text-ink">
        {children}
      </label>
    </div>
  );
}

function FormShell({
  children,
  submitLabel,
  label,
}: {
  children: ReactNode;
  submitLabel: string;
  label: string;
}) {
  const [status, setStatus] = useState<"idle" | "preview">("idle");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    setStatus("preview");
  }

  return (
    <form onSubmit={onSubmit} aria-label={label} className="space-y-5">
      {children}
      <button
        type="submit"
        className="min-h-12 rounded-full bg-navy-800 px-8 text-[0.9375rem] font-semibold text-white shadow-[0_10px_24px_-14px_rgba(15,29,54,0.8)] transition-all duration-300 hover:-translate-y-px hover:bg-navy-950"
      >
        {submitLabel}
      </button>
      <p role="status" aria-live="polite" className="text-[0.9375rem]">
        {status === "preview"
          ? "Your answers look complete. This preview of the website doesn't send forms yet; sending opens in the next phase."
          : ""}
      </p>
    </form>
  );
}

export function JoinForm() {
  const [status, setStatus] = useState<"" | "Student" | "Working">("");
  return (
    <FormShell submitLabel="Join our community" label="Join our community">
      <Field label="Full name" name="full_name" required autoComplete="name" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email address" name="email" type="email" required autoComplete="email" />
        <Field label="Phone number" name="phone" type="tel" required autoComplete="tel" hint="Include your country code, e.g. +36" />
      </div>
      <fieldset>
        <legend className="text-[0.9375rem] font-semibold text-ink">Are you studying or working?</legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {(["Student", "Working"] as const).map((v) => (
            <label
              key={v}
              className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full border px-5 transition-colors ${status === v ? "border-navy-800 bg-navy-800 text-white" : "border-navy-800/25 bg-white hover:border-navy-800/50"}`}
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
              {v === "Student" ? "I'm a student" : "I'm working"}
            </label>
          ))}
        </div>
      </fieldset>
      {status === "Student" ? <Field label="University or institution" name="institution" required /> : null}
      {status === "Working" ? <Field label="Workplace or occupation" name="workplace" /> : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Country of origin" name="country" autoComplete="country-name" />
        <Select label="Preferred way to contact you" name="contact_method" options={["Email", "Phone call", "WhatsApp"]} />
      </div>
      <Field
        label="Ministries you'd like to take part in"
        name="ministry_interests"
        hint="For example music, children, prayer or outreach"
      />
      <Select
        label="How did you hear about us?"
        name="source"
        options={["A friend or member", "Search engine", "Facebook or Instagram", "University", "Other"]}
      />
      <Consent name="consent">
        I agree that Terézváros International SDA Church stores these details to stay in touch with me, as explained in the{" "}
        <a href="/privacy" className="underline">
          privacy notice
        </a>
        . I can ask for them to be changed or deleted at any time.
      </Consent>
      <p className="text-sm text-muted">
        Joining our community keeps you in touch with church life. It isn&apos;t official church membership, which is handled
        by the church clerk.
      </p>
    </FormShell>
  );
}

export function ContactForm() {
  return (
    <FormShell submitLabel="Send message" label="Contact form">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" name="name" required autoComplete="name" />
        <Field label="Email address" name="email" type="email" required autoComplete="email" />
      </div>
      <Field label="Subject" name="subject" />
      <Field label="Message" name="message" rows={6} required />
      <Consent name="consent">
        I agree that the church stores this message to reply to me, as explained in the{" "}
        <a href="/privacy" className="underline">
          privacy notice
        </a>
        .
      </Consent>
    </FormShell>
  );
}

export function PrayerForm() {
  return (
    <FormShell submitLabel="Send prayer request" label="Prayer request">
      <Field label="Your name" name="name" hint="Leave blank to stay anonymous" autoComplete="name" />
      <Field label="Email or phone" name="contact" hint="Only if you'd like someone to reach out to you" />
      <Field label="Your prayer request" name="request" rows={6} required />
      <div className="flex gap-3">
        <input id="share" name="share" type="checkbox" className="mt-1 size-5 shrink-0 accent-navy-800" />
        <label htmlFor="share" className="text-[0.9375rem] leading-relaxed">
          The church prayer team may pray for this request together.
        </label>
      </div>
      <Consent name="consent">
        I agree that the church stores this request privately for up to 90 days after it is closed. Only the church&apos;s
        website administrators can read it.
      </Consent>
    </FormShell>
  );
}

export function TestimonyForm() {
  return (
    <FormShell submitLabel="Send testimony" label="Share a testimony">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" name="name" required autoComplete="name" />
        <Field label="Email address" name="email" type="email" required autoComplete="email" hint="Not published" />
      </div>
      <Select label="Show my name as" name="display" options={["Full name", "First name only", "Anonymous"]} required />
      <Field label="Your testimony" name="text" rows={7} required />
      <Consent name="consent">
        I agree that the church may publish this testimony on its website after review, under the name I chose above.
      </Consent>
    </FormShell>
  );
}

export function FollowUpForm() {
  return (
    <FormShell submitLabel="Ask someone to contact me" label="Visitor follow-up">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" name="name" required autoComplete="name" />
        <Field label="Email or phone" name="contact" required />
      </div>
      <Field label="Anything you'd like us to know" name="message" rows={4} />
      <Consent name="consent">
        I agree that someone from the church contacts me about visiting. This does not sign me up for newsletters.
      </Consent>
    </FormShell>
  );
}

export function NewsletterForm({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  const [sent, setSent] = useState(false);
  const id = useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (e.currentTarget.checkValidity()) setSent(true);
        else e.currentTarget.reportValidity();
      }}
      aria-label="Newsletter sign-up"
    >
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
          className={`${inputClass} mt-0 ${dark ? "border-white/20 bg-white/5 text-white placeholder:text-white/45 hover:border-white/40 focus:border-gold-500" : ""} ${compact ? "" : "sm:max-w-xs"}`}
        />
        <button
          type="submit"
          className="min-h-12 shrink-0 rounded-full bg-gold-500 px-6 text-[0.9375rem] font-semibold text-navy-950 transition-colors hover:bg-gold-300"
        >
          Subscribe
        </button>
      </div>
      <p className={`mt-3 text-sm ${dark ? "text-white/55" : "text-muted"}`} role="status" aria-live="polite">
        {sent
          ? "This preview doesn't send yet. Once live, you'll get an email asking you to confirm."
          : "We'll email you to confirm. Unsubscribe in one click."}
      </p>
    </form>
  );
}
