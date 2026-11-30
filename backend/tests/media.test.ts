import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { env } from "../src/config/env.ts";
import { Client, createUser, prisma, resetDb, startServer } from "./helpers.ts";

// A valid 2×1 PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR42mP8z8DwnwEJMCIAAA0EAQFXqA2RAAAAAElFTkSuQmCC",
  "base64",
);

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

const upload = (bytes: Buffer, name: string, type = "image/png") => {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(bytes)], { type }), name);
  form.append("alt", "A poster");
  return admin.request("POST", "/api/v1/admin/media", form);
};

describe("media", () => {
  test("stores the file outside the database and its metadata inside", async () => {
    const res = await upload(PNG, "poster.png");
    assert.equal(res.status, 201, JSON.stringify(res.json));
    const m = res.json.media;
    assert.equal(m.width, 2);
    assert.equal(m.height, 1);
    assert.equal(m.mimeType, "image/png");
    assert.match(m.url, /^\/media\/\d{4}\/\d{2}\/[0-9a-f-]+\.png$/);
    const row = await prisma.media.findUniqueOrThrow({ where: { id: m.id } });
    assert.ok(existsSync(join(env.MEDIA_LOCAL_DIR, row.storageKey)));
    const served = await fetch(srv.base + m.url);
    assert.equal(served.status, 200);
  });

  test("rejects files that aren't images, whatever their name", async () => {
    const res = await upload(Buffer.from("<script>alert(1)</script>"), "fake.png");
    assert.equal(res.status, 400);
    assert.equal(await prisma.media.count(), 0);
  });

  test("an image in use can't be deleted", async () => {
    const { json } = await upload(PNG, "poster.png");
    await admin.post("/api/v1/admin/content/announcements", { title: "With image", body: "Text", imageId: json.media.id });
    assert.equal((await admin.del(`/api/v1/admin/media/${json.media.id}`)).status, 409);
    await prisma.announcement.deleteMany();
    assert.equal((await admin.del(`/api/v1/admin/media/${json.media.id}`)).status, 200);
    const row = json.media.url.replace("/media/", "");
    assert.equal(existsSync(join(env.MEDIA_LOCAL_DIR, row)), false);
  });

  test("published content returns images in the website's format", async () => {
    const { json } = await upload(PNG, "poster.png");
    await admin.post("/api/v1/admin/content/ministries", { name: "Youth", summary: "Young people", imageId: json.media.id, status: "PUBLISHED" });
    const pub = await admin.get("/api/v1/public/ministries");
    assert.deepEqual(pub.json.items[0].image, { src: json.media.url, width: 2, height: 1 });
  });
});
