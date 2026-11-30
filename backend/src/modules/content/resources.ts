import { Router } from "express";
import { z } from "zod";
import { parse } from "../../lib/validate.ts";
import { requirePermission } from "../../middleware/auth.ts";
import { mediaDto } from "../media/media.routes.ts";
import {
  checkSchedule,
  dateOnly,
  isoDate,
  lines,
  localDateTime,
  localOrNull,
  mediaId,
  optionalText,
  optionalTime,
  paragraphs,
  parseDateOnly,
  position,
  schedule,
  slugField,
  text,
  time,
  url,
} from "./fields.ts";
import { resourceRouter, type ResourceDef } from "./resource.ts";

/* eslint-disable @typescript-eslint/no-explicit-any -- rows come from Prisma includes declared next to them */
type AnyRow = any;

const media = (m: AnyRow) => (m ? mediaDto(m) : null);
const scheduleOut = (r: AnyRow) => ({
  status: r.status,
  publishAt: localOrNull(r.publishAt),
  unpublishAt: localOrNull(r.unpublishAt),
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

// ---------------------------------------------------------------------------
// Announcements
// ---------------------------------------------------------------------------
const announcementSchema = z
  .object({
    title: text(200, "Title"),
    body: text(5000, "Text"),
    linkUrl: url,
    linkLabel: optionalText(80),
    imageId: mediaId,
    pinned: z.boolean().default(false),
    ...schedule,
  })
  .superRefine(checkSchedule);

const announcements: ResourceDef<z.output<typeof announcementSchema>> = {
  path: "announcements",
  model: "announcement",
  entity: "announcement",
  schema: announcementSchema,
  hasStatus: true,
  hasSchedule: true,
  include: { image: true },
  orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
  search: ["title", "body"],
  toData: (v) => v,
  toAdmin: (r: AnyRow) => ({
    id: r.id,
    title: r.title,
    body: r.body,
    linkUrl: r.linkUrl,
    linkLabel: r.linkLabel,
    imageId: r.imageId,
    image: media(r.image),
    pinned: r.pinned,
    ...scheduleOut(r),
  }),
  label: (r: AnyRow) => r.title,
};

// ---------------------------------------------------------------------------
// Events and programmes
// ---------------------------------------------------------------------------
const eventSchema = z
  .object({
    title: text(200, "Title"),
    slug: slugField,
    category: z.enum(["SABBATH", "VESPERS", "BIBLE_STUDY", "PRAYER", "YOUTH", "SPECIAL", "OUTREACH"]).default("SPECIAL"),
    mode: z.enum(["IN_PERSON", "ONLINE", "HYBRID"]).default("IN_PERSON"),
    summary: text(400, "Summary"),
    description: paragraphs(3000).default([]),
    kind: z.enum(["one_off", "weekly"]).default("one_off"),
    recurrenceWeekday: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.coerce.number().int().min(0).max(6).optional()),
    recurrenceStart: optionalTime,
    recurrenceEnd: optionalTime,
    startsAt: localDateTime,
    endsAt: localDateTime,
    venue: optionalText(300),
    onlineUrl: url,
    registrationUrl: url,
    posterId: mediaId,
    ...schedule,
  })
  .superRefine((v, ctx) => {
    checkSchedule(v, ctx);
    if (v.kind === "weekly") {
      if (v.recurrenceWeekday === undefined) ctx.addIssue({ code: "custom", path: ["recurrenceWeekday"], message: "Choose the day of the week." });
      if (!v.recurrenceStart) ctx.addIssue({ code: "custom", path: ["recurrenceStart"], message: "Enter a start time." });
      if (!v.recurrenceEnd) ctx.addIssue({ code: "custom", path: ["recurrenceEnd"], message: "Enter an end time." });
      if (v.recurrenceStart && v.recurrenceEnd && v.recurrenceEnd <= v.recurrenceStart) {
        ctx.addIssue({ code: "custom", path: ["recurrenceEnd"], message: "The end time must be after the start time." });
      }
    } else {
      if (!v.startsAt) ctx.addIssue({ code: "custom", path: ["startsAt"], message: "Enter the date and start time." });
      if (v.startsAt && v.endsAt && v.endsAt <= v.startsAt) {
        ctx.addIssue({ code: "custom", path: ["endsAt"], message: "The end must be after the start." });
      }
    }
    if ((v.mode === "IN_PERSON" || v.mode === "HYBRID") && !v.venue) {
      ctx.addIssue({ code: "custom", path: ["venue"], message: "Enter the venue for an in-person event." });
    }
  });

const events: ResourceDef<z.output<typeof eventSchema>> = {
  path: "events",
  model: "event",
  entity: "event",
  schema: eventSchema,
  hasStatus: true,
  hasSchedule: true,
  slug: { field: "slug", from: "title" },
  include: { poster: true },
  orderBy: [{ startsAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }],
  search: ["title", "summary", "venue"],
  toData: ({ kind, ...v }) => ({
    ...v,
    recurrenceWeekday: kind === "weekly" ? v.recurrenceWeekday : null,
    recurrenceStart: kind === "weekly" ? v.recurrenceStart : null,
    recurrenceEnd: kind === "weekly" ? v.recurrenceEnd : null,
    startsAt: kind === "one_off" ? v.startsAt : null,
    endsAt: kind === "one_off" ? v.endsAt : null,
  }),
  toAdmin: (r: AnyRow) => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    category: r.category,
    mode: r.mode,
    summary: r.summary,
    description: r.description,
    kind: r.recurrenceWeekday === null ? "one_off" : "weekly",
    recurrenceWeekday: r.recurrenceWeekday,
    recurrenceStart: r.recurrenceStart,
    recurrenceEnd: r.recurrenceEnd,
    startsAt: localOrNull(r.startsAt),
    endsAt: localOrNull(r.endsAt),
    venue: r.venue,
    onlineUrl: r.onlineUrl,
    registrationUrl: r.registrationUrl,
    posterId: r.posterId,
    poster: media(r.poster),
    state: r.state,
    stateNote: r.stateNote,
    ...scheduleOut(r),
  }),
  label: (r: AnyRow) => r.title,
  extend: (router: Router, { load, mutate }) => {
    // Mark an event completed or cancelled (or back to scheduled).
    router.post("/:id/state", requirePermission("content:publish"), async (req, res) => {
      const body = parse(
        z.object({ state: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED"]), note: optionalText(400) }),
        req.body,
      );
      const before = await load(req.params.id as string);
      const row = await mutate(req, `state_${body.state.toLowerCase()}`, async (tx) =>
        tx.event.update({
          where: { id: before.id },
          data: { state: body.state, stateNote: body.state === "SCHEDULED" ? null : body.note, updatedById: req.auth!.user.id },
          include: { poster: true },
        }),
      );
      res.json({ item: events.toAdmin(row) });
    });
  },
};

const programmeItem = z.object({
  section: z.enum(["EARLY_MORNING", "DIVINE_SERVICE", "AFTERNOON"]),
  start: optionalTime,
  end: optionalTime,
  activity: text(160, "Activity"),
  facilitator: optionalText(160),
  detail: optionalText(300),
});

const programmeSchema = z
  .object({
    date: isoDate,
    ministryFocus: optionalText(160),
    preacher: text(160, "Preacher"),
    sermonTitle: text(200, "Sermon title"),
    keyVerse: text(120, "Key verse"),
    divineServiceStart: time.default("11:00"),
    divineServiceEnd: time.default("12:00"),
    closingVerseRef: optionalText(120),
    closingVerseText: optionalText(2000),
    closingVerseTranslation: z.preprocess((v) => (v === "" ? null : v), z.enum(["KJV", "NKJV", "WEB"]).nullable().optional()).transform((v) => v ?? null),
    posterId: mediaId,
    items: z.array(programmeItem).max(80).default([]),
    announcements: lines(600).default([]),
    ...schedule,
  })
  .superRefine((v, ctx) => {
    checkSchedule(v, ctx);
    if (new Date(`${v.date}T12:00:00Z`).getUTCDay() !== 6) ctx.addIssue({ code: "custom", path: ["date"], message: "Sabbath programmes are for Saturdays." });
    if (v.divineServiceEnd <= v.divineServiceStart) ctx.addIssue({ code: "custom", path: ["divineServiceEnd"], message: "The end must be after the start." });
  });

const sectionOrder = { EARLY_MORNING: 0, DIVINE_SERVICE: 1, AFTERNOON: 2 } as const;

const programmes: ResourceDef<z.output<typeof programmeSchema>> = {
  path: "programmes",
  model: "sabbathProgramme",
  entity: "programme",
  schema: programmeSchema,
  hasStatus: true,
  hasSchedule: true,
  include: { poster: true, items: { orderBy: { position: "asc" } }, announcements: { orderBy: { position: "asc" } } },
  orderBy: { date: "desc" },
  search: ["preacher", "sermonTitle", "ministryFocus"],
  toData: ({ items: _i, announcements: _a, date, ...v }) => ({ ...v, date: parseDateOnly(date), isSample: false }),
  writeChildren: async (tx, id, v) => {
    await tx.programmeItem.deleteMany({ where: { programmeId: id } });
    await tx.programmeAnnouncement.deleteMany({ where: { programmeId: id } });
    // Keep sections in order, and items in the order given within a section.
    const items = v.items
      .map((item, i) => ({ item, i }))
      .sort((a, b) => sectionOrder[a.item.section] - sectionOrder[b.item.section] || a.i - b.i);
    if (items.length) {
      await tx.programmeItem.createMany({ data: items.map(({ item }, position) => ({ ...item, programmeId: id, position })) });
    }
    if (v.announcements.length) {
      await tx.programmeAnnouncement.createMany({ data: v.announcements.map((text, position) => ({ programmeId: id, position, text })) });
    }
  },
  toAdmin: (r: AnyRow) => ({
    id: r.id,
    date: dateOnly(r.date),
    ministryFocus: r.ministryFocus,
    preacher: r.preacher,
    sermonTitle: r.sermonTitle,
    keyVerse: r.keyVerse,
    divineServiceStart: r.divineServiceStart,
    divineServiceEnd: r.divineServiceEnd,
    closingVerseRef: r.closingVerseRef,
    closingVerseText: r.closingVerseText,
    closingVerseTranslation: r.closingVerseTranslation,
    posterId: r.posterId,
    poster: media(r.poster),
    isSample: r.isSample,
    items: (r.items ?? []).map((i: AnyRow) => ({
      section: i.section,
      start: i.start,
      end: i.end,
      activity: i.activity,
      facilitator: i.facilitator,
      detail: i.detail,
    })),
    announcements: (r.announcements ?? []).map((a: AnyRow) => a.text),
    ...scheduleOut(r),
  }),
  label: (r: AnyRow) => `Sabbath ${dateOnly(r.date)}`,
};

// ---------------------------------------------------------------------------
// Sermons, ministries, posts
// ---------------------------------------------------------------------------
const sermonSchema = z
  .object({
    title: text(200, "Title"),
    slug: slugField,
    preacher: text(160, "Preacher"),
    date: isoDate,
    scripture: optionalText(160),
    series: optionalText(160),
    summary: optionalText(4000),
    videoUrl: url,
    audioUrl: url,
    thumbnailId: mediaId,
    ...schedule,
  })
  .superRefine(checkSchedule);

const sermons: ResourceDef<z.output<typeof sermonSchema>> = {
  path: "sermons",
  model: "sermon",
  entity: "sermon",
  schema: sermonSchema,
  hasStatus: true,
  hasSchedule: true,
  slug: { field: "slug", from: "title" },
  include: { thumbnail: true },
  orderBy: { date: "desc" },
  search: ["title", "preacher", "scripture", "series"],
  toData: ({ date, ...v }) => ({ ...v, date: parseDateOnly(date) }),
  toAdmin: (r: AnyRow) => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    preacher: r.preacher,
    date: dateOnly(r.date),
    scripture: r.scripture,
    series: r.series,
    summary: r.summary,
    videoUrl: r.videoUrl,
    audioUrl: r.audioUrl,
    thumbnailId: r.thumbnailId,
    thumbnail: media(r.thumbnail),
    ...scheduleOut(r),
  }),
  label: (r: AnyRow) => r.title,
};

const ministrySchema = z
  .object({ name: text(160, "Name"), slug: slugField, summary: text(600, "Summary"), imageId: mediaId, position, ...schedule })
  .superRefine(checkSchedule);

const ministries: ResourceDef<z.output<typeof ministrySchema>> = {
  path: "ministries",
  model: "ministry",
  entity: "ministry",
  schema: ministrySchema,
  hasStatus: true,
  hasSchedule: true,
  slug: { field: "slug", from: "name" },
  include: { image: true },
  orderBy: [{ position: "asc" }, { name: "asc" }],
  search: ["name", "summary"],
  toData: (v) => v,
  toAdmin: (r: AnyRow) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    summary: r.summary,
    imageId: r.imageId,
    image: media(r.image),
    position: r.position,
    ...scheduleOut(r),
  }),
  label: (r: AnyRow) => r.name,
};

const postSchema = z
  .object({
    title: text(200, "Title"),
    slug: slugField,
    excerpt: text(400, "Short summary"),
    category: text(80, "Category").default("Church news"),
    author: text(120, "Author"),
    body: paragraphs(6000),
    coverId: mediaId,
    ...schedule,
  })
  .superRefine((v, ctx) => {
    checkSchedule(v, ctx);
    if (!v.body.length) ctx.addIssue({ code: "custom", path: ["body"], message: "Write the article." });
  });

const posts: ResourceDef<z.output<typeof postSchema>> = {
  path: "posts",
  model: "post",
  entity: "post",
  schema: postSchema,
  hasStatus: true,
  hasSchedule: true,
  slug: { field: "slug", from: "title" },
  include: { cover: true },
  orderBy: [{ publishAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }],
  search: ["title", "excerpt", "author"],
  toData: (v) => ({ ...v, isSample: false }),
  toAdmin: (r: AnyRow) => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    excerpt: r.excerpt,
    category: r.category,
    author: r.author,
    body: r.body,
    coverId: r.coverId,
    cover: media(r.cover),
    isSample: r.isSample,
    ...scheduleOut(r),
  }),
  label: (r: AnyRow) => r.title,
};

// ---------------------------------------------------------------------------
// Smaller collections
// ---------------------------------------------------------------------------
const verseSchema = z.object({
  date: isoDate,
  reference: text(120, "Reference"),
  text: text(2000, "Verse text"),
  translation: z.enum(["KJV", "NKJV", "WEB"]).default("NKJV"),
  status: schedule.status,
});

const verses: ResourceDef<z.output<typeof verseSchema>> = {
  path: "verses",
  model: "verse",
  entity: "verse",
  schema: verseSchema,
  hasStatus: true,
  orderBy: { date: "desc" },
  search: ["reference", "text"],
  toData: ({ date, ...v }) => ({ ...v, date: parseDateOnly(date) }),
  toAdmin: (r: AnyRow) => ({
    id: r.id,
    date: dateOnly(r.date),
    reference: r.reference,
    text: r.text,
    translation: r.translation,
    status: r.status,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }),
  label: (r: AnyRow) => `${dateOnly(r.date)} ${r.reference}`,
};

const faqSchema = z.object({ question: text(300, "Question"), answer: text(3000, "Answer"), position, status: schedule.status });
const faqs: ResourceDef<z.output<typeof faqSchema>> = {
  path: "faqs",
  model: "faq",
  entity: "faq",
  schema: faqSchema,
  hasStatus: true,
  orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  search: ["question", "answer"],
  toData: (v) => v,
  toAdmin: (r: AnyRow) => ({ id: r.id, question: r.question, answer: r.answer, position: r.position, status: r.status, updatedAt: r.updatedAt }),
  label: (r: AnyRow) => r.question,
};

const beliefSchema = z.object({ title: text(160, "Title"), text: text(3000, "Text"), position, status: schedule.status });
const beliefs: ResourceDef<z.output<typeof beliefSchema>> = {
  path: "beliefs",
  model: "belief",
  entity: "belief",
  schema: beliefSchema,
  hasStatus: true,
  orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  search: ["title", "text"],
  toData: (v) => v,
  toAdmin: (r: AnyRow) => ({ id: r.id, title: r.title, text: r.text, position: r.position, status: r.status, updatedAt: r.updatedAt }),
  label: (r: AnyRow) => r.title,
};

const leaderSchema = z.object({ name: text(160, "Name"), group: text(160, "Role or group"), showPublicly: z.boolean().default(false), position });
const leaders: ResourceDef<z.output<typeof leaderSchema>> = {
  path: "leaders",
  model: "leader",
  entity: "leader",
  schema: leaderSchema,
  hasStatus: false,
  orderBy: [{ position: "asc" }, { name: "asc" }],
  search: ["name", "group"],
  toData: (v) => v,
  toAdmin: (r: AnyRow) => ({ id: r.id, name: r.name, group: r.group, showPublicly: r.showPublicly, position: r.position, updatedAt: r.updatedAt }),
  label: (r: AnyRow) => r.name,
};

const albumSchema = z
  .object({
    title: text(160, "Title"),
    slug: slugField,
    position,
    photos: z
      .array(z.object({ mediaId: z.string().uuid("Choose an image."), alt: text(300, "Description") }))
      .max(200)
      .default([]),
    ...schedule,
  })
  .superRefine(checkSchedule);

const albums: ResourceDef<z.output<typeof albumSchema>> = {
  path: "albums",
  model: "album",
  entity: "album",
  schema: albumSchema,
  hasStatus: true,
  hasSchedule: true,
  slug: { field: "slug", from: "title" },
  include: { photos: { orderBy: { position: "asc" }, include: { media: true } } },
  orderBy: [{ position: "asc" }, { createdAt: "desc" }],
  search: ["title"],
  toData: ({ photos: _p, ...v }) => v,
  writeChildren: async (tx, id, v) => {
    await tx.albumPhoto.deleteMany({ where: { albumId: id } });
    if (v.photos.length) {
      await tx.albumPhoto.createMany({ data: v.photos.map((p, position) => ({ albumId: id, mediaId: p.mediaId, alt: p.alt, position })) });
    }
  },
  toAdmin: (r: AnyRow) => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    position: r.position,
    photos: (r.photos ?? []).map((p: AnyRow) => ({ mediaId: p.mediaId, alt: p.alt, media: media(p.media) })),
    ...scheduleOut(r),
  }),
  label: (r: AnyRow) => r.title,
};

export const RESOURCES = [announcements, events, programmes, sermons, ministries, posts, verses, faqs, beliefs, leaders, albums];

export function contentAdminRouter() {
  const router = Router();
  for (const def of RESOURCES) router.use(`/${def.path}`, resourceRouter(def as unknown as ResourceDef<Record<string, unknown>>));
  return router;
}

