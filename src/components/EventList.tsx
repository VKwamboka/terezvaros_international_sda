import Link from "next/link";
import type { Occurrence } from "@/lib/content";
import { dayNumber, monthShort, weekdayShort } from "@/lib/dates";

const modeLabel = { in_person: "In person", online: "Online", hybrid: "In person and online" } as const;

/** Dated rows: large display numerals, title and time, with a gold line that draws in on hover. */
export function EventList({ items, dark = false }: { items: Occurrence[]; dark?: boolean }) {
  if (!items.length) {
    return <p className="text-muted">No events are scheduled for the next few weeks. Check back soon.</p>;
  }
  return (
    <ul className={`border-t ${dark ? "border-white/15" : "border-line"}`}>
      {items.map((o) => (
        <li key={`${o.event.slug}-${o.date}`} className={`border-b ${dark ? "border-white/15" : "border-line"}`}>
          <Link
            href={`/events/${o.event.slug}`}
            className="group relative grid grid-cols-[4.75rem_1fr] items-center gap-x-6 py-7 no-underline sm:grid-cols-[6rem_1fr_auto]"
          >
            <span aria-hidden="true" className="absolute bottom-[-1px] left-0 h-px w-0 bg-gold-500 transition-all duration-700 ease-out group-hover:w-full" />
            <span className="flex flex-col leading-none">
              <span className={`text-[0.8125rem] tracking-[0.04em] ${dark ? "text-white/60" : "text-muted"}`}>
                {weekdayShort(o.date)}
              </span>
              <span className={`mt-1 font-display text-[3.4rem] leading-[0.9] font-medium tabular-nums lining-nums ${dark ? "text-white" : "text-navy-800"}`}>
                {dayNumber(o.date)}
              </span>
              <span className={`mt-1 text-[0.8125rem] tracking-[0.04em] ${dark ? "text-white/60" : "text-muted"}`}>
                {monthShort(o.date)}
              </span>
            </span>
            <span>
              <span className={`block font-display text-[1.75rem] leading-tight font-medium ${dark ? "text-white" : "text-navy-800"}`}>
                {o.event.title}
              </span>
              <span className={`mt-1.5 block text-[0.9375rem] ${dark ? "text-white/65" : "text-muted"}`}>
                <span className="tabular-nums lining-nums">
                  {o.start}
                  {o.end ? `–${o.end}` : ""}
                </span>
                , {o.event.mode === "online" ? "on Google Meet" : `at ${o.event.location?.split(",")[0] ?? "Székely Bertalan u. 13"}`}
              </span>
            </span>
            <span
              className={`col-start-2 mt-3 justify-self-start rounded-full border px-3 py-1 text-[0.8125rem] sm:col-start-3 sm:mt-0 ${
                o.event.state === "cancelled"
                  ? dark
                    ? "border-red-300/50 text-red-200"
                    : "border-red-800/40 text-red-800"
                  : dark
                    ? "border-white/25 text-gold-300"
                    : "border-gold-500/50 text-gold-700"
              }`}
            >
              {o.event.state === "cancelled" ? "Cancelled" : modeLabel[o.event.mode]}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
