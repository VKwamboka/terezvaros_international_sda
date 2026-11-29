import Link from "next/link";
import { Photo } from "./Photo";
import type { ComponentProps, ReactNode } from "react";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12 ${className}`}>{children}</div>;
}

type ButtonVariant = "primary" | "secondary" | "gold" | "light";

const buttonStyles: Record<ButtonVariant, string> = {
  primary: "bg-navy-800 text-white hover:bg-navy-950 shadow-[0_10px_24px_-14px_rgba(15,29,54,0.8)]",
  secondary: "border border-navy-800/40 text-navy-800 hover:border-navy-800 hover:bg-navy-800/[0.04]",
  gold: "bg-gold-500 text-navy-950 hover:bg-gold-300 shadow-[0_10px_28px_-14px_rgba(198,163,91,0.9)]",
  light: "border border-white/50 text-white hover:border-white hover:bg-white/10",
};

const buttonBase =
  "inline-flex min-h-12 items-center justify-center rounded-full px-7 py-3 text-[0.9375rem] font-semibold tracking-[0.01em] no-underline transition-all duration-300 ease-out hover:-translate-y-px active:translate-y-0";

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return (
    <Link
      {...props}
      className={`${buttonBase} ${buttonStyles[variant]} ${className}`}
    />
  );
}

export function ExternalButton({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"a"> & { variant?: ButtonVariant }) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      {...props}
      className={`${buttonBase} ${buttonStyles[variant]} ${className}`}
    />
  );
}

/**
 * Marks information the church has not confirmed yet. Renders visibly so
 * nobody mistakes a placeholder for a fact.
 */
export function Tbc({ children }: { children: ReactNode }) {
  return (
    <span
      title="To be confirmed by the church"
      className="rounded-sm border border-dashed border-gold-700/60 bg-gold-300/25 px-1.5 py-0.5 font-sans text-[0.875em] text-gold-700"
    >
      {children}
    </span>
  );
}

export function SampleNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 inline-block rounded-sm bg-gold-300/30 px-2.5 py-1 text-sm text-gold-700">{children}</p>
  );
}

/**
 * Page header: a church photograph under a navy wash, sitting beneath the
 * transparent site header. Title and lead align to the content grid.
 */
export function PageIntro({
  title,
  lead,
  kicker,
  image = "hall-evening",
  imagePosition = "object-center",
  children,
}: {
  title: string;
  lead?: ReactNode;
  kicker?: string;
  image?: string;
  imagePosition?: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative isolate flex min-h-[26rem] items-end overflow-hidden bg-navy-950 text-white sm:min-h-[32rem]">
      <div className="absolute inset-0 -z-10">
        <Photo name={image} alt="" fill priority sizes="100vw" className={`photo-grade ${imagePosition}`} />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/92 via-navy-950/70 to-navy-950/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/10 to-navy-950/55" />
      </div>
      <Container className="hero-rise pt-36 pb-14 sm:pb-20">
        {kicker ? <p className="script text-[2.2rem] text-gold-300 sm:text-[2.8rem]">{kicker}</p> : null}
        <h1 className="max-w-4xl text-[3rem] leading-[1] font-medium text-white sm:text-[4.5rem]">{title}</h1>
        {lead ? <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl">{lead}</p> : null}
        {children}
      </Container>
    </header>
  );
}

export function SectionHeading({
  title,
  action,
  id,
}: {
  title: string;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <h2 id={id} className="text-[2.6rem] sm:text-5xl">
        {title}
      </h2>
      {action}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="link-underline text-[0.9375rem] font-semibold tracking-[0.01em] text-navy-800">
      {children}
    </Link>
  );
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // JSON-LD built from our own content, never from user input
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
      <ol className="flex flex-wrap gap-x-2">
        {items.map((item, i) => (
          <li key={item.label} className="flex gap-x-2">
            {item.href ? (
              <Link href={item.href} className="hover:text-navy-800 hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {item.label}
              </span>
            )}
            {i < items.length - 1 ? <span aria-hidden="true">/</span> : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}
