/**
 * The church works in Europe/Budapest time. Admins enter local dates and
 * times; the database stores instants (timestamptz) or plain dates.
 */
export const TIME_ZONE = "Europe/Budapest";

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZoneName: "longOffset",
});

function parts(instant: Date) {
  const p = Object.fromEntries(partsFormatter.formatToParts(instant).map((x) => [x.type, x.value]));
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(p.timeZoneName ?? "");
  const offset = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, offset };
}

/** "2026-12-05T19:00" in Budapest → the matching instant. */
export function fromBudapestLocal(local: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) throw new Error(`Invalid local date-time: ${local}`);
  const asUtc = Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!);
  let instant = new Date(asUtc - parts(new Date(asUtc)).offset * 60_000);
  // Re-check once in case the guess crossed a DST change.
  instant = new Date(asUtc - parts(instant).offset * 60_000);
  return instant;
}

/** Instant → "2026-12-05T19:00" in Budapest. */
export function toBudapestLocal(instant: Date): string {
  const p = parts(instant);
  return `${p.date}T${p.time}`;
}

export function budapestToday(now = new Date()): string {
  return parts(now).date;
}

/** "+01:00" / "+02:00" for a Budapest calendar date. */
export function budapestOffset(date: string): string {
  const o = parts(new Date(`${date}T12:00:00Z`)).offset;
  const sign = o < 0 ? "-" : "+";
  const abs = Math.abs(o);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

/** Postgres DATE columns come back as UTC midnight. */
export const dateOnly = (d: Date) => d.toISOString().slice(0, 10);
export const parseDateOnly = (s: string) => new Date(`${s}T00:00:00.000Z`);
