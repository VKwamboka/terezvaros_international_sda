import Link from "next/link";
import type { ReactNode } from "react";

export const inputClass =
  "mt-1.5 block w-full rounded-md border border-navy-800/20 bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink focus:border-navy-800 focus:ring-2 focus:ring-gold-500/60 focus:outline-none aria-invalid:border-red-700";
export const primaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-navy-800 px-5 text-[0.9375rem] font-semibold text-white no-underline transition-colors hover:bg-navy-950 disabled:opacity-60";
export const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-navy-800/30 bg-white px-5 text-[0.9375rem] font-medium text-navy-800 no-underline transition-colors hover:border-navy-800 disabled:opacity-60";
export const dangerButton =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-red-800/30 bg-white px-5 text-[0.9375rem] font-medium text-red-800 transition-colors hover:border-red-800 disabled:opacity-60";

export function PageHeader({ title, intro, actions }: { title: string; intro?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[2.4rem] leading-tight font-medium sm:text-[2.8rem]">{title}</h1>
        {intro ? <p className="mt-1 max-w-2xl text-[0.9375rem] text-muted">{intro}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg bg-white p-6 shadow-[0_20px_40px_-34px_rgba(10,20,38,0.6)] sm:p-8 ${className}`}>{children}</div>;
}

const statusStyles: Record<string, string> = {
  DRAFT: "bg-stone text-ink",
  PUBLISHED: "bg-emerald-50 text-emerald-900",
  SCHEDULED: "bg-sky-50 text-sky-900",
  ARCHIVED: "bg-navy-800/10 text-muted",
  CANCELLED: "bg-red-50 text-red-900",
  COMPLETED: "bg-gold-300/30 text-navy-800",
  NEW: "bg-gold-300/40 text-navy-800",
  PENDING: "bg-gold-300/40 text-navy-800",
  IN_PROGRESS: "bg-sky-50 text-sky-900",
  PRAYING: "bg-sky-50 text-sky-900",
  DONE: "bg-emerald-50 text-emerald-900",
  CLOSED: "bg-navy-800/10 text-muted",
  APPROVED: "bg-emerald-50 text-emerald-900",
  REJECTED: "bg-navy-800/10 text-muted",
  CONFIRMED: "bg-emerald-50 text-emerald-900",
  UNSUBSCRIBED: "bg-navy-800/10 text-muted",
};

export const statusLabel = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

export function Badge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[0.8125rem] font-medium whitespace-nowrap ${statusStyles[status] ?? "bg-stone text-ink"}`}>
      {statusLabel(status)}
    </span>
  );
}

/** Published with a start date still ahead shows as "Scheduled". */
export function displayStatus(item: { status?: string; publishAt?: string | null }, nowLocal: string) {
  if (item.status === "PUBLISHED" && item.publishAt && item.publishAt > nowLocal) return "SCHEDULED";
  return item.status ?? "PUBLISHED";
}

export function Pagination({ page, pageSize, total, href }: { page: number; pageSize: number; total: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-[0.9375rem]">
      <span className="text-muted">
        Page {page} of {pages} ({total} items)
      </span>
      <span className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className={secondaryButton}>
            Previous
          </Link>
        ) : null}
        {page < pages ? (
          <Link href={href(page + 1)} className={secondaryButton}>
            Next
          </Link>
        ) : null}
      </span>
    </nav>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-navy-800/20 px-6 py-12 text-center text-muted">{children}</p>;
}
