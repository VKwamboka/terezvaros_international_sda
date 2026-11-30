import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { Client, createUser, prisma, resetDb, startServer } from "./helpers.ts";

let srv: Awaited<ReturnType<typeof startServer>>;
before(async () => (srv = await startServer()));
after(async () => {
  await srv.close();
  await prisma.$disconnect();
});
beforeEach(async () => {
  await resetDb();
  await createUser("ada@example.com", "admin");
  await createUser("eddie@example.com", "editor");
});

describe("roles", () => {
  test("signed-out requests to the dashboard API are refused", async () => {
    const c = new Client(srv.base);
    for (const path of ["/api/v1/admin/overview", "/api/v1/admin/content/events", "/api/v1/admin/submissions/prayers", "/api/v1/admin/media"]) {
      assert.equal((await c.get(path)).status, 401, path);
    }
  });

  test("editors manage content but not people, settings or personal data", async () => {
    const editor = new Client(srv.base);
    await editor.login("eddie@example.com");
    assert.equal((await editor.post("/api/v1/admin/content/faqs", { question: "Q?", answer: "A.", status: "PUBLISHED" })).status, 201);
    assert.equal((await editor.get("/api/v1/admin/users")).status, 403);
    assert.equal((await editor.get("/api/v1/admin/submissions/prayers")).status, 403);
    assert.equal((await editor.put("/api/v1/admin/settings/contact", { value: { email: "x@example.com", phone: null, whatsapp: null } })).status, 403);
    assert.equal((await editor.get("/api/v1/admin/audit")).status, 403);
    const overview = await editor.get("/api/v1/admin/overview");
    assert.equal(overview.status, 200);
    assert.equal(overview.json.inbox, null, "no personal-data counts for editors");
    const faq = await prisma.faq.findFirstOrThrow();
    assert.equal((await editor.del(`/api/v1/admin/content/faqs/${faq.id}`)).status, 403, "deleting is for administrators");
  });

  test("administrators can do all of it", async () => {
    const admin = new Client(srv.base);
    await admin.login("ada@example.com");
    assert.equal((await admin.get("/api/v1/admin/users")).status, 200);
    assert.equal((await admin.get("/api/v1/admin/submissions/prayers")).status, 200);
    const res = await admin.put("/api/v1/admin/settings/contact", { value: { email: "Office@Example.com", phone: "+36 1 234 5678", whatsapp: "" } });
    assert.equal(res.status, 200);
    assert.equal(res.json.settings.contact.email, "office@example.com");
    assert.equal(res.json.settings.contact.whatsapp, null);
    const site = await admin.get("/api/v1/public/site");
    assert.equal(site.json.site.phone, "+36 1 234 5678");
    assert.ok((await prisma.auditLog.count({ where: { action: "settings.updated" } })) === 1);
  });

  test("a role change takes effect immediately", async () => {
    const eddie = await prisma.user.findUniqueOrThrow({ where: { email: "eddie@example.com" } });
    const editor = new Client(srv.base);
    await editor.login("eddie@example.com");
    const admin = new Client(srv.base);
    await admin.login("ada@example.com");
    assert.equal((await admin.patch(`/api/v1/admin/users/${eddie.id}`, { isActive: false })).status, 200);
    assert.equal((await editor.get("/api/v1/admin/overview")).status, 401);
    assert.equal((await editor.login("eddie@example.com")).status, 401);
  });
});
