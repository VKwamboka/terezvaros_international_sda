/**
 * Content access layer.
 *
 * Every page reads content through these functions, never from the content
 * files or the API directly. Content comes from the church API (published
 * items only). If the API isn't configured or can't be reached, the site
 * falls back to the content bundled in src/content, so it always renders.
 *
 * Results are cached under the "content" tag for a few minutes. The API asks
 * the site to refresh that tag whenever something is published or edited
 * (see app/internal/revalidate), and scheduled items appear within minutes.
 */
import { cacheLife, cacheTag } from "next/cache";
import { site as bundledSite, type SiteSettings } from "@/content/site";
import { programmes as bundledProgrammes, type SabbathProgramme } from "@/content/programmes";
import { events as bundledEvents, type ChurchEvent } from "@/content/events";
import {
  verses as bundledVerses,
  posts as bundledPosts,
  ministries as bundledMinistries,
  leaders as bundledLeaders,
  albums as bundledAlbums,
  faqs as bundledFaqs,
  beliefs as bundledBeliefs,
  type Album,
  type Announcement,
  type Leader,
  type Ministry,
  type Post,
  type PublishedTestimony,
  type Sermon,
  type Verse,
} from "@/content/library";
import { addDays, budapestToday, weekday, budapestOffset } from "@/lib/dates";
import { publicGet } from "@/lib/api/server";
import { isApiConfigured } from "@/lib/api/config";

function cached() {
  cacheTag("content");
  cacheLife("content");
}

/** Fetches from the API, or returns the bundled fallback when that's not possible. */
async function load<T>(path: string, pick: (body: never) => T, fallback: T): Promise<T> {
  if (!isApiConfigured) return fallback;
  try {
    return pick((await publicGet(path)) as never);
  } catch (error) {
    console.error(`[content] ${path} failed, using bundled content:`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

const items = <T,>(b: { items: T[] }) => b.items;

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cached();
  return load("/site", (b: { site: SiteSettings }) => b.site, bundledSite);
}

export async function getToday() {
  "use cache";
  cacheLife("hours");
  return budapestToday(new Date());
}

export async function getProgrammes(): Promise<SabbathProgramme[]> {
  "use cache";
  cached();
  const list = await load("/programmes", items<SabbathProgramme>, bundledProgrammes);
  return [...list].sort((a, b) => b.date.localeCompare(a.date));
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
  // Completed events are over; cancelled ones stay listed with a notice.
  if (event.state === "completed") return [];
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
  cached();
  const today = budapestToday(new Date());
  const events = await getEvents();
  return events
    .flatMap((e) => occurrencesFor(e, today, days))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

export async function getEvents(): Promise<ChurchEvent[]> {
  "use cache";
  cached();
  return load("/events", items<ChurchEvent>, bundledEvents);
}

export async function getEvent(slug: string) {
  const all = await getEvents();
  return all.find((e) => e.slug === slug) ?? null;
}

export async function getNextOccurrence(slug: string) {
  const upcoming = await getUpcoming(14);
  return upcoming.find((o) => o.event.slug === slug) ?? null;
}

export async function getVerses(): Promise<Verse[]> {
  "use cache";
  cached();
  const today = budapestToday(new Date());
  const list = await load("/verses", items<Verse>, bundledVerses);
  // Only verses scheduled for today or earlier are public.
  return list.filter((v) => v.date <= today).sort((a, b) => b.date.localeCompare(a.date));
}

export async function getTodaysVerse() {
  const list = await getVerses();
  return list[0] ?? null;
}

export async function getPosts(): Promise<Post[]> {
  "use cache";
  cached();
  const list = await load("/posts", items<Post>, bundledPosts);
  return [...list].sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPost(slug: string) {
  const all = await getPosts();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getMinistries(): Promise<Ministry[]> {
  "use cache";
  cached();
  return load("/ministries", items<Ministry>, bundledMinistries);
}

export async function getLeaders(): Promise<Leader[]> {
  "use cache";
  cached();
  const list = await load("/leaders", items<Leader>, bundledLeaders);
  return list.filter((l) => l.showPublicly);
}

export async function getAlbums(): Promise<Album[]> {
  "use cache";
  cached();
  return load("/albums", items<Album>, bundledAlbums);
}

export async function getFaqs() {
  "use cache";
  cached();
  return load("/faqs", items<{ q: string; a: string }>, bundledFaqs);
}

export async function getBeliefs() {
  "use cache";
  cached();
  return load("/beliefs", items<{ title: string; text: string }>, bundledBeliefs);
}

/** Dashboard-only content: nothing is bundled, so the fallback is empty. */
export async function getAnnouncements(): Promise<Announcement[]> {
  "use cache";
  cached();
  return load("/announcements", items<Announcement>, []);
}

export async function getSermons(): Promise<Sermon[]> {
  "use cache";
  cached();
  return load("/sermons", items<Sermon>, []);
}

export async function getTestimonies(): Promise<PublishedTestimony[]> {
  "use cache";
  cached();
  return load("/testimonies", items<PublishedTestimony>, []);
}
