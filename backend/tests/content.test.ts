import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { toBudapestLocal } from "../src/lib/dates.ts";
import { Client, createUser, prisma, resetDb, startServer } from "./helpers.ts";

let srv: Awaited<ReturnType<typeof startServer>>;
let admin: Client;
before(async () => (srv = await startServer()));
after(async () => {
  await srv.close();
  await prisma.$disconnect();
});
beforeEach(async () => {
  await resetDb();
  await createUser("ada@example.com", "admin");
  admin = new Client(srv.base);
  await admin.login("ada@example.com");
});

const inDays = (n: number) => toBudapestLocal(new Date(Date.now() + n * 86_400_000));
const publicSlugs = async (c: Client, path: string) => (await c.get(`/api/v1/public/${path}`)).json.items.map((i: { slug: string }) => i.slug);

const concert = {
  title: "Christmas concert",
  summary: "Carols and a short message.",
  description: "First paragraph.\n\nSecond paragraph.",
  category: "SPECIAL",
  mode: "IN_PERSON",
  kind: "one_off",
  startsAt: inDays(10),
  endsAt: "",
  venue: "Székely Bertalan u. 13",
};

describe("events", () => {
  test("drafts stay private until published", async () => {
    const created = await admin.post("/api/v1/admin/content/events", concert);
    assert.equal(created.status, 201, JSON.stringify(created.json));
    assert.equal(created.json.item.slug, "christmas-concert");
    assert.deepEqual(created.json.item.description, ["First paragraph.", "Second paragraph."]);
    assert.deepEqual(await publicSlugs(admin, "events"), []);
    await admin.post(`/api/v1/admin/content/events/${created.json.item.id}/publish`);
    const pub = await admin.get("/api/v1/public/events/christmas-concert");
    assert.equal(pub.status, 200);
    assert.equal(pub.json.item.start, concert.startsAt);
    assert.equal(pub.json.item.category, "special");
    assert.equal(pub.json.item.mode, "in_person");
    assert.equal(pub.json.item.state, "scheduled");
  });

  test("scheduled publishing and unpublishing are respected", async () => {
    await admin.post("/api/v1/admin/content/events", { ...concert, title: "Later", status: "PUBLISHED", publishAt: inDays(2) });
    await admin.post("/api/v1/admin/content/events", { ...concert, title: "Expired", status: "PUBLISHED", publishAt: inDays(-5), unpublishAt: inDays(-1) });
    await admin.post("/api/v1/admin/content/events", { ...concert, title: "Live now", status: "PUBLISHED", publishAt: inDays(-1) });
    assert.deepEqual(await publicSlugs(admin, "events"), ["live-now"]);
    const scheduled = await admin.get("/api/v1/admin/content/events?status=SCHEDULED");
    assert.deepEqual(scheduled.json.items.map((i: { title: string }) => i.title), ["Later"]);
  });

  test("events can be cancelled or completed, with a note", async () => {
    const { json } = await admin.post("/api/v1/admin/content/events", { ...concert, status: "PUBLISHED" });
    const res = await admin.post(`/api/v1/admin/content/events/${json.item.id}/state`, { state: "CANCELLED", note: "Moved to January." });
    assert.equal(res.status, 200);
    const pub = await admin.get("/api/v1/public/events/christmas-concert");
    assert.equal(pub.json.item.state, "cancelled");
    assert.equal(pub.json.item.stateNote, "Moved to January.");
  });

  test("weekly series and validation messages", async () => {
    const bad = await admin.post("/api/v1/admin/content/events", { ...concert, kind: "weekly", startsAt: "" });
    assert.equal(bad.status, 400);
    assert.ok(bad.json.error.fields.recurrenceWeekday);
    const ok = await admin.post("/api/v1/admin/content/events", {
      ...concert,
      title: "Prayer meeting",
      kind: "weekly",
      recurrenceWeekday: 3,
      recurrenceStart: "18:30",
      recurrenceEnd: "19:30",
      status: "PUBLISHED",
    });
    assert.equal(ok.status, 201);
    const pub = await admin.get("/api/v1/public/events/prayer-meeting");
    assert.deepEqual(pub.json.item.recurrence, { weekday: 3, start: "18:30", end: "19:30" });
    assert.equal(pub.json.item.start, undefined);
  });

  test("duplicate titles get unique addresses; typed addresses must be unique", async () => {
    await admin.post("/api/v1/admin/content/events", concert);
    const second = await admin.post("/api/v1/admin/content/events", concert);
    assert.equal(second.json.item.slug, "christmas-concert-2");
    const clash = await admin.post("/api/v1/admin/content/events", { ...concert, slug: "christmas-concert" });
    assert.equal(clash.status, 400);
    assert.ok(clash.json.error.fields.slug);
  });
});

describe("programmes", () => {
  const programme = {
    date: "2026-12-05",
    preacher: "Guest speaker",
    sermonTitle: "Hope",
    keyVerse: "Romans 15:13",
    status: "PUBLISHED",
    items: [
      { section: "DIVINE_SERVICE", activity: "Sermon", facilitator: "Guest speaker" },
      { section: "EARLY_MORNING", start: "09:00", end: "09:25", activity: "Devotion" },
    ],
    announcements: "Bring a friend.\nVespers on Friday.",
  };

  test("items are stored in section order with the programme", async () => {
    const res = await admin.post("/api/v1/admin/content/programmes", programme);
    assert.equal(res.status, 201, JSON.stringify(res.json));
    const pub = await admin.get("/api/v1/public/programmes/2026-12-05");
    assert.deepEqual(pub.json.item.items.map((i: { activity: string }) => i.activity), ["Devotion", "Sermon"]);
    assert.equal(pub.json.item.items[0].section, "early_morning");
    assert.deepEqual(pub.json.item.announcements, ["Bring a friend.", "Vespers on Friday."]);
  });

  test("a failed update changes nothing (transaction)", async () => {
    const { json } = await admin.post("/api/v1/admin/content/programmes", programme);
    await admin.post("/api/v1/admin/content/programmes", { ...programme, date: "2026-12-12" });
    // Moving onto an existing date fails at the database, after the old items would have been replaced.
    const res = await admin.put(`/api/v1/admin/content/programmes/${json.item.id}`, { ...programme, date: "2026-12-12", items: [] });
    assert.equal(res.status, 409);
    const items = await prisma.programmeItem.count({ where: { programmeId: json.item.id } });
    assert.equal(items, 2);
  });

  test("only Saturdays are accepted", async () => {
    const res = await admin.post("/api/v1/admin/content/programmes", { ...programme, date: "2026-12-06" });
    assert.equal(res.status, 400);
    assert.ok(res.json.error.fields.date);
  });
});

describe("announcements, verses and audit", () => {
  test("pinned announcements come first; every change is logged", async () => {
    await admin.post("/api/v1/admin/content/announcements", { title: "Older", body: "Text", status: "PUBLISHED" });
    await admin.post("/api/v1/admin/content/announcements", { title: "Pinned", body: "Text", status: "PUBLISHED", pinned: true });
    const pub = await admin.get("/api/v1/public/announcements");
    assert.deepEqual(pub.json.items.map((a: { title: string }) => a.title), ["Pinned", "Older"]);
    assert.equal(await prisma.auditLog.count({ where: { action: "announcement.created" } }), 2);
  });

  test("future verses stay hidden until their day", async () => {
    await admin.post("/api/v1/admin/content/verses", { date: "2020-01-01", reference: "Psalm 23:1", text: "The Lord is my shepherd.", status: "PUBLISHED" });
    await admin.post("/api/v1/admin/content/verses", { date: "2099-01-01", reference: "Future 1:1", text: "Not yet.", status: "PUBLISHED" });
    const pub = await admin.get("/api/v1/public/verses");
    assert.deepEqual(pub.json.items.map((v: { reference: string }) => v.reference), ["Psalm 23:1"]);
  });
});
