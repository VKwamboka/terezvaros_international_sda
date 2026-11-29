/**
 * Content access layer.
 *
 * Every page reads content through these functions, never from the content
 * files directly. In Phase 4 the bodies switch to Supabase queries and the
 * pages stay the same. Results are cached for an hour, so date-based content
 * (today's verse, upcoming events) refreshes without a redeploy.
 */
import { cacheLife } from "next/cache";
import { site } from "@/content/site";
import { programmes } from "@/content/programmes";
import { events, type ChurchEvent } from "@/content/events";
import { verses, posts, ministries, leaders, albums, faqs, beliefs } from "@/content/library";
import { addDays, budapestToday, weekday, budapestOffset } from "@/lib/dates";

export async function getSiteSettings() {
  "use cache";
  cacheLife("hours");
  return site;
}

export async function getToday() {
  "use cache";
  cacheLife("hours");
  return budapestToday(new Date());
}

export async function getProgrammes() {
  "use cache";
  cacheLife("hours");
  return [...programmes].sort((a, b) => b.date.localeCompare(a.date));
}

export async function getLatestProgramme() {
  const all = await getProgrammes();
  return all[0] ?? null;
}

export async function getProgramme(date: string) {
  const all = await getProgrammes();
  return all.find((p) => p.date === date) ?? null;
}

export type Occurrence = {
  event: ChurchEvent;
  date: string;
  start: string;
  end: string;
  /** ISO 8601 with Budapest offset, for structured data */
  startIso: string;
  endIso: string;
};

function occurrencesFor(event: ChurchEvent, from: string, days: number): Occurrence[] {
  const out: Occurrence[] = [];
  if (event.recurrence) {
    for (let i = 0; i < days; i++) {
      const date = addDays(from, i);
      if (weekday(date) === event.recurrence.weekday) {
        const off = budapestOffset(date);
        out.push({
          event,
          date,
          start: event.recurrence.start,
          end: event.recurrence.end,
          startIso: `${date}T${event.recurrence.start}:00${off}`,
          endIso: `${date}T${event.recurrence.end}:00${off}`,
        });
      }
    }
  } else if (event.start) {
    const date = event.start.slice(0, 10);
    if (date >= from && date <= addDays(from, days)) {
      const off = budapestOffset(date);
      out.push({
        event,
        date,
        start: event.start.slice(11, 16),
        end: event.end?.slice(11, 16) ?? "",
        startIso: `${event.start}:00${off}`,
        endIso: event.end ? `${event.end}:00${off}` : `${event.start}:00${off}`,
      });
    }
  }
  return out;
}

export async function getUpcoming(days = 21) {
  "use cache";
  cacheLife("hours");
  const today = budapestToday(new Date());
  return events
    .flatMap((e) => occurrencesFor(e, today, days))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

export async function getEvents() {
  "use cache";
  cacheLife("hours");
  return events;
}

export async function getEvent(slug: string) {
  const all = await getEvents();
  return all.find((e) => e.slug === slug) ?? null;
}

export async function getNextOccurrence(slug: string) {
  const upcoming = await getUpcoming(14);
  return upcoming.find((o) => o.event.slug === slug) ?? null;
}

export async function getVerses() {
  "use cache";
  cacheLife("hours");
  const today = budapestToday(new Date());
  // Only verses scheduled for today or earlier are public.
  return verses.filter((v) => v.date <= today).sort((a, b) => b.date.localeCompare(a.date));
}

export async function getTodaysVerse() {
  const list = await getVerses();
  return list[0] ?? null;
}

export async function getPosts() {
  "use cache";
  cacheLife("hours");
  return [...posts].sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPost(slug: string) {
  const all = await getPosts();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getMinistries() {
  "use cache";
  cacheLife("hours");
  return ministries;
}

export async function getLeaders() {
  "use cache";
  cacheLife("hours");
  return leaders.filter((l) => l.showPublicly);
}

export async function getAlbums() {
  "use cache";
  cacheLife("hours");
  return albums;
}

export async function getFaqs() {
  "use cache";
  cacheLife("hours");
  return faqs;
}

export async function getBeliefs() {
  "use cache";
  cacheLife("hours");
  return beliefs;
}
