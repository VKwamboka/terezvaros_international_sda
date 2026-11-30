import { Router } from "express";
import { prisma } from "../../db/client.ts";
import { budapestToday, dateOnly, parseDateOnly, toBudapestLocal } from "../../lib/dates.ts";
import { notFound } from "../../lib/errors.ts";
import { imageRef } from "../media/storage.ts";
import { loadSettings, toPublicSite } from "../settings/settings.ts";

/**
 * Read-only endpoints for the public website. They return only published
 * content inside its publish window, in the exact shapes the website's
 * content types use, and never any personal data or internal fields.
 */
export const publicRouter = Router();

// Short shared caching: the website caches on its side too.
publicRouter.use((_req, res, next) => {
  res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  next();
});

/** Published, and inside its publish window (if the model has one). */
const live = (now = new Date()) => ({
  status: "PUBLISHED" as const,
  AND: [
    { OR: [{ publishAt: null }, { publishAt: { lte: now } }] },
    { OR: [{ unpublishAt: null }, { unpublishAt: { gt: now } }] },
  ],
});

const categoryOut = (c: string) => c.toLowerCase().replace(/_/g, "-");
const lower = (s: string) => s.toLowerCase();

publicRouter.get("/site", async (_req, res) => {
  res.json({ site: toPublicSite(await loadSettings()) });
});

publicRouter.get("/announcements", async (_req, res) => {
  const rows = await prisma.announcement.findMany({
    where: live(),
    include: { image: true },
    orderBy: [{ pinned: "desc" }, { publishAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    take: 20,
  });
  res.json({
    items: rows.map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      linkUrl: a.linkUrl,
      linkLabel: a.linkLabel,
      image: imageRef(a.image),
      pinned: a.pinned,
      date: budapestToday(a.publishAt ?? a.createdAt),
    })),
  });
});

type EventRow = Awaited<ReturnType<typeof findEvents>>[number];
const findEvents = (where: object = {}) =>
  prisma.event.findMany({ where: { ...live(), ...where }, include: { poster: true }, orderBy: [{ startsAt: "asc" }, { title: "asc" }] });

function eventOut(e: EventRow) {
  return {
    slug: e.slug,
    title: e.title,
    category: categoryOut(e.category),
    mode: lower(e.mode),
    summary: e.summary,
    description: e.description,
    ...(e.recurrenceWeekday !== null && e.recurrenceStart && e.recurrenceEnd
      ? { recurrence: { weekday: e.recurrenceWeekday, start: e.recurrenceStart, end: e.recurrenceEnd } }
      : {}),
    ...(e.startsAt ? { start: toBudapestLocal(e.startsAt) } : {}),
    ...(e.endsAt ? { end: toBudapestLocal(e.endsAt) } : {}),
    location: e.venue ?? undefined,
    onlineUrl: e.onlineUrl,
    image: imageRef(e.poster),
    registration: e.registrationUrl ?? undefined,
    state: lower(e.state),
    stateNote: e.stateNote,
  };
}

publicRouter.get("/events", async (_req, res) => {
  res.json({ items: (await findEvents()).map(eventOut) });
});

publicRouter.get("/events/:slug", async (req, res) => {
  const [row] = await findEvents({ slug: req.params.slug });
  if (!row) throw notFound();
  res.json({ item: eventOut(row) });
});

const programmeInclude = {
  items: { orderBy: { position: "asc" as const } },
  announcements: { orderBy: { position: "asc" as const } },
  poster: true,
};
type ProgrammeRow = Awaited<ReturnType<typeof findProgrammes>>[number];
const findProgrammes = (where: object = {}) =>
  prisma.sabbathProgramme.findMany({ where: { ...live(), ...where }, include: programmeInclude, orderBy: { date: "desc" } });

function programmeOut(p: ProgrammeRow) {
  return {
    date: dateOnly(p.date),
    ministryFocus: p.ministryFocus ?? undefined,
    preacher: p.preacher,
    sermonTitle: p.sermonTitle,
    keyVerse: p.keyVerse,
    divineService: { start: p.divineServiceStart, end: p.divineServiceEnd },
    items: p.items.map((i) => ({
      section: lower(i.section),
      ...(i.start ? { start: i.start } : {}),
      ...(i.end ? { end: i.end } : {}),
      activity: i.activity,
      ...(i.facilitator ? { facilitator: i.facilitator } : {}),
      ...(i.detail ? { detail: i.detail } : {}),
    })),
    announcements: p.announcements.map((a) => a.text),
    ...(p.closingVerseRef && p.closingVerseText
      ? { closingVerse: { reference: p.closingVerseRef, text: p.closingVerseText, translation: p.closingVerseTranslation ?? "NKJV" } }
      : {}),
    poster: imageRef(p.poster),
    ...(p.isSample ? { isSample: true } : {}),
  };
}

publicRouter.get("/programmes", async (_req, res) => {
  res.json({ items: (await findProgrammes()).map(programmeOut) });
});

publicRouter.get("/programmes/:date", async (req, res) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(req.params.date)) throw notFound();
  const [row] = await findProgrammes({ date: parseDateOnly(req.params.date) });
  if (!row) throw notFound();
  res.json({ item: programmeOut(row) });
});

publicRouter.get("/sermons", async (_req, res) => {
  const rows = await prisma.sermon.findMany({ where: live(), include: { thumbnail: true }, orderBy: { date: "desc" }, take: 200 });
  res.json({
    items: rows.map((s) => ({
      slug: s.slug,
      title: s.title,
      preacher: s.preacher,
      date: dateOnly(s.date),
      scripture: s.scripture,
      series: s.series,
      summary: s.summary,
      videoUrl: s.videoUrl,
      audioUrl: s.audioUrl,
      image: imageRef(s.thumbnail),
    })),
  });
});

type PostRow = Awaited<ReturnType<typeof findPosts>>[number];
const findPosts = (where: object = {}) =>
  prisma.post.findMany({
    where: { ...live(), ...where },
    include: { cover: true },
    orderBy: [{ publishAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
  });

const postOut = (p: PostRow) => ({
  slug: p.slug,
  title: p.title,
  excerpt: p.excerpt,
  category: p.category,
  author: p.author,
  date: budapestToday(p.publishAt ?? p.createdAt),
  image: imageRef(p.cover) ?? "park-circle",
  body: p.body,
  ...(p.isSample ? { isSample: true } : {}),
});

publicRouter.get("/posts", async (_req, res) => {
  res.json({ items: (await findPosts()).map(postOut) });
});

publicRouter.get("/posts/:slug", async (req, res) => {
  const [row] = await findPosts({ slug: req.params.slug });
  if (!row) throw notFound();
  res.json({ item: postOut(row) });
});

publicRouter.get("/ministries", async (_req, res) => {
  const rows = await prisma.ministry.findMany({ where: live(), include: { image: true }, orderBy: [{ position: "asc" }, { name: "asc" }] });
  res.json({ items: rows.map((m) => ({ slug: m.slug, name: m.name, summary: m.summary, image: imageRef(m.image) })) });
});

publicRouter.get("/verses", async (_req, res) => {
  // Verses scheduled for a later day stay private until that day.
  const rows = await prisma.verse.findMany({
    where: { status: "PUBLISHED", date: { lte: parseDateOnly(budapestToday()) } },
    orderBy: { date: "desc" },
    take: 400,
  });
  res.json({ items: rows.map((v) => ({ date: dateOnly(v.date), reference: v.reference, text: v.text, translation: v.translation })) });
});

publicRouter.get("/faqs", async (_req, res) => {
  const rows = await prisma.faq.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] });
  res.json({ items: rows.map((f) => ({ q: f.question, a: f.answer })) });
});

publicRouter.get("/beliefs", async (_req, res) => {
  const rows = await prisma.belief.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] });
  res.json({ items: rows.map((b) => ({ title: b.title, text: b.text })) });
});

publicRouter.get("/leaders", async (_req, res) => {
  const rows = await prisma.leader.findMany({ where: { showPublicly: true }, orderBy: [{ position: "asc" }, { name: "asc" }] });
  res.json({ items: rows.map((l) => ({ name: l.name, group: l.group, showPublicly: true })) });
});

publicRouter.get("/albums", async (_req, res) => {
  const rows = await prisma.album.findMany({
    where: live(),
    include: { photos: { orderBy: { position: "asc" }, include: { media: true } } },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
  });
  res.json({
    items: rows
      .filter((a) => a.photos.length)
      .map((a) => ({ slug: a.slug, title: a.title, photos: a.photos.map((p) => ({ image: imageRef(p.media)!, alt: p.alt })) })),
  });
});

publicRouter.get("/testimonies", async (_req, res) => {
  const rows = await prisma.testimony.findMany({
    where: { moderation: "APPROVED", publishedAt: { not: null } },
    orderBy: { publishedAt: "desc" },
    take: 100,
    select: { id: true, name: true, display: true, body: true, publishedAt: true },
  });
  res.json({
    items: rows.map((t) => ({
      id: t.id,
      name: t.display === "ANONYMOUS" ? null : t.display === "FIRST" ? t.name.split(/\s+/)[0] : t.name,
      body: t.body,
      date: budapestToday(t.publishedAt!),
    })),
  });
});
