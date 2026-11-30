/**
 * Seeds the database. Safe to run more than once:
 *  - roles and their permissions are brought in line with the code;
 *  - settings are created only if missing;
 *  - the website's existing photos are registered as media (files stay where they are);
 *  - each content collection is filled from the website's current content
 *    files only while that collection is still empty, so edits made in the
 *    dashboard are never overwritten.
 * No user or password is created here. Create the first administrator with
 * `npm run admin:create` (it prints a one-time link to set the password).
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../src/db/client.ts";
import { fromBudapestLocal, parseDateOnly } from "../src/lib/dates.ts";
import { SYSTEM_ROLES } from "../src/modules/auth/permissions.ts";
import { DEFAULT_SETTINGS, type SettingKey } from "../src/modules/settings/settings.ts";

const here = dirname(fileURLToPath(import.meta.url));
const websiteRoot = resolve(here, "../..");
const contentDir = resolve(websiteRoot, "src/content");

async function seedRoles() {
  for (const role of SYSTEM_ROLES) {
    await prisma.$transaction(async (tx) => {
      const row = await tx.role.upsert({
        where: { key: role.key },
        create: { key: role.key, name: role.name, description: role.description, isSystem: true },
        update: { name: role.name, description: role.description, isSystem: true },
      });
      await tx.rolePermission.deleteMany({ where: { roleId: row.id } });
      await tx.rolePermission.createMany({ data: role.permissions.map((permission) => ({ roleId: row.id, permission })) });
    });
  }
  console.info(`Roles: ${SYSTEM_ROLES.map((r) => r.key).join(", ")}`);
}

async function seedSettings() {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS) as [SettingKey, unknown][]) {
    const exists = await prisma.siteSetting.findUnique({ where: { key } });
    if (!exists) await prisma.siteSetting.create({ data: { key, value: value as object } });
  }
  console.info("Settings: defaults in place");
}

/** Registers /public/images/*.webp as STATIC media so content can point at them. */
async function seedStaticMedia() {
  const metaPath = resolve(contentDir, "image-meta.json");
  if (!existsSync(metaPath)) {
    console.warn("Skipping existing photos: website content folder not found next to the API.");
    return new Map<string, string>();
  }
  const meta = JSON.parse(readFileSync(metaPath, "utf8")) as Record<string, { width: number; height: number }>;
  const ids = new Map<string, string>();
  for (const [name, size] of Object.entries(meta)) {
    const storageKey = `images/${name}.webp`;
    const file = resolve(websiteRoot, "public", storageKey);
    const row = await prisma.media.upsert({
      where: { storageKey },
      create: {
        driver: "STATIC",
        storageKey,
        originalName: `${name}.webp`,
        mimeType: "image/webp",
        sizeBytes: existsSync(file) ? readFileSync(file).length : 0,
        width: size.width,
        height: size.height,
        alt: "",
      },
      update: {},
    });
    ids.set(name, row.id);
  }
  console.info(`Media: ${ids.size} existing photos registered`);
  return ids;
}

async function seedContent(media: Map<string, string>) {
  if (!existsSync(resolve(contentDir, "events.ts"))) {
    console.warn("Skipping content: website content files not found.");
    return;
  }
  const { events } = await import(resolve(contentDir, "events.ts"));
  const { programmes } = await import(resolve(contentDir, "programmes.ts"));
  const library = await import(resolve(contentDir, "library.ts"));
  const img = (name?: string) => (name ? (media.get(name) ?? null) : null);
  const published = { status: "PUBLISHED" as const };

  if ((await prisma.event.count()) === 0) {
    for (const e of events) {
      await prisma.event.create({
        data: {
          ...published,
          slug: e.slug,
          title: e.title,
          category: e.category.toUpperCase().replace(/-/g, "_"),
          mode: e.mode.toUpperCase(),
          summary: e.summary,
          description: e.description,
          recurrenceWeekday: e.recurrence?.weekday ?? null,
          recurrenceStart: e.recurrence?.start ?? null,
          recurrenceEnd: e.recurrence?.end ?? null,
          startsAt: e.start ? fromBudapestLocal(e.start) : null,
          endsAt: e.end ? fromBudapestLocal(e.end) : null,
          venue: e.location ?? null,
          onlineUrl: e.onlineUrl ?? null,
          registrationUrl: e.registration ?? null,
          posterId: img(e.image),
        },
      });
    }
    console.info(`Events: ${events.length}`);
  }

  if ((await prisma.sabbathProgramme.count()) === 0) {
    for (const p of programmes) {
      await prisma.sabbathProgramme.create({
        data: {
          ...published,
          date: parseDateOnly(p.date),
          ministryFocus: p.ministryFocus ?? null,
          preacher: p.preacher,
          sermonTitle: p.sermonTitle,
          keyVerse: p.keyVerse,
          divineServiceStart: p.divineService.start,
          divineServiceEnd: p.divineService.end,
          closingVerseRef: p.closingVerse?.reference ?? null,
          closingVerseText: p.closingVerse?.text ?? null,
          closingVerseTranslation: p.closingVerse?.translation ?? null,
          isSample: Boolean(p.isSample),
          items: {
            create: p.items.map((i: Record<string, string | undefined>, position: number) => ({
              position,
              section: i.section!.toUpperCase(),
              start: i.start ?? null,
              end: i.end ?? null,
              activity: i.activity!,
              facilitator: i.facilitator ?? null,
              detail: i.detail ?? null,
            })),
          },
          announcements: { create: p.announcements.map((text: string, position: number) => ({ position, text })) },
        },
      });
    }
    console.info(`Programmes: ${programmes.length}`);
  }

  if ((await prisma.verse.count()) === 0) {
    await prisma.verse.createMany({
      data: library.verses.map((v: { date: string; reference: string; text: string; translation: "KJV" | "NKJV" | "WEB" }) => ({
        ...published,
        date: parseDateOnly(v.date),
        reference: v.reference,
        text: v.text,
        translation: v.translation,
      })),
    });
    console.info(`Verses: ${library.verses.length}`);
  }

  if ((await prisma.post.count()) === 0) {
    for (const p of library.posts) {
      await prisma.post.create({
        data: {
          ...published,
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          category: p.category,
          author: p.author,
          body: p.body,
          coverId: img(p.image),
          isSample: Boolean(p.isSample),
          publishAt: fromBudapestLocal(`${p.date}T09:00`),
        },
      });
    }
    console.info(`Posts: ${library.posts.length}`);
  }

  if ((await prisma.ministry.count()) === 0) {
    await prisma.ministry.createMany({
      data: library.ministries.map((m: { slug: string; name: string; summary: string; image?: string }, position: number) => ({
        ...published,
        slug: m.slug,
        name: m.name,
        summary: m.summary,
        imageId: img(m.image),
        position,
      })),
    });
    console.info(`Ministries: ${library.ministries.length}`);
  }

  if ((await prisma.faq.count()) === 0) {
    await prisma.faq.createMany({
      data: library.faqs.map((f: { q: string; a: string }, position: number) => ({ ...published, question: f.q, answer: f.a, position })),
    });
  }
  if ((await prisma.belief.count()) === 0) {
    await prisma.belief.createMany({
      data: library.beliefs.map((b: { title: string; text: string }, position: number) => ({ ...published, title: b.title, text: b.text, position })),
    });
  }
  if ((await prisma.leader.count()) === 0 && library.leaders.length) {
    await prisma.leader.createMany({
      data: library.leaders.map((l: { name: string; group: string; showPublicly: boolean }, position: number) => ({ ...l, position })),
    });
  }

  if ((await prisma.album.count()) === 0) {
    for (const [position, a] of library.albums.entries()) {
      const photos = (a.photos as { image: string; alt: string }[]).filter((p) => media.has(p.image));
      await prisma.album.create({
        data: {
          ...published,
          slug: a.slug,
          title: a.title,
          position,
          photos: { create: photos.map((p, i) => ({ mediaId: media.get(p.image)!, alt: p.alt, position: i })) },
        },
      });
    }
    console.info(`Albums: ${library.albums.length}`);
  }
}

try {
  await seedRoles();
  await seedSettings();
  const media = await seedStaticMedia();
  await seedContent(media);
  console.info("Seed complete.");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
