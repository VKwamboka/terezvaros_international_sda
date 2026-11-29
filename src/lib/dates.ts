export const TZ = "Europe/Budapest";

/** Today's date in Budapest as YYYY-MM-DD. */
export function budapestToday(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Parse YYYY-MM-DD as a calendar date (noon UTC avoids day shifts). */
export function parseDay(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

export function addDays(iso: string, days: number): string {
  const d = parseDay(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function weekday(iso: string): number {
  return parseDay(iso).getUTCDay();
}

export function formatDay(iso: string, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...opts,
  }).format(parseDay(iso));
}

export function dayNumber(iso: string): string {
  return String(parseDay(iso).getUTCDate());
}

export function monthShort(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short" }).format(parseDay(iso));
}

export function weekdayShort(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" }).format(parseDay(iso));
}

/** Offset of Europe/Budapest on a given day, e.g. "+01:00" (winter) or "+02:00" (summer). */
export function budapestOffset(iso: string): string {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
    .formatToParts(parseDay(iso))
    .find((p) => p.type === "timeZoneName")?.value;
  const m = name?.match(/GMT([+-]\d{2}:\d{2})/);
  return m ? m[1] : "+01:00";
}
