import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { sha256 } from "../src/lib/crypto.ts";
import { Client, createUser, internal, prisma, resetDb, startServer } from "./helpers.ts";

let srv: Awaited<ReturnType<typeof startServer>>;
before(async () => (srv = await startServer()));
after(async () => {
  await srv.close();
  await prisma.$disconnect();
});
beforeEach(resetDb);

const contact = { name: "Maria Visitor", email: "Maria@Example.com", message: "Hello, is there parking?", consent: "on" };

describe("public forms", () => {
  test("stores a contact message with the consent wording", async () => {
    const res = await internal(srv.base, "/api/v1/forms/contact", contact);
    assert.equal(res.status, 200);
    assert.equal(res.json.ok, true);
    const msg = await prisma.contactMessage.findFirstOrThrow();
    assert.equal(msg.email, "maria@example.com");
    const consent = await prisma.consent.findFirstOrThrow();
    assert.equal(consent.purpose, "CONTACT_MESSAGE");
    assert.match(consent.wording, /reply to me/);
  });

  test("returns field errors and stores nothing when invalid", async () => {
    const res = await internal(srv.base, "/api/v1/forms/contact", { ...contact, email: "nope", consent: undefined });
    assert.equal(res.status, 400);
    assert.ok(res.json.error.fields.email);
    assert.ok(res.json.error.fields.consent);
    assert.equal(await prisma.contactMessage.count(), 0);
  });

  test("honeypot submissions look successful but are dropped", async () => {
    const res = await internal(srv.base, "/api/v1/forms/contact", { ...contact, website: "http://spam" });
    assert.equal(res.status, 200);
    assert.equal(await prisma.contactMessage.count(), 0);
  });

  test("rate-limits each visitor IP separately", async () => {
    for (let i = 0; i < 5; i++) assert.equal((await internal(srv.base, "/api/v1/forms/contact", contact, "198.51.100.1")).status, 200);
    assert.equal((await internal(srv.base, "/api/v1/forms/contact", contact, "198.51.100.1")).status, 429);
    assert.equal((await internal(srv.base, "/api/v1/forms/contact", contact, "198.51.100.2")).status, 200);
    const keys = await prisma.rateLimit.findMany();
    assert.ok(keys.every((k) => !k.key.includes("198.51")), "IPs are hashed");
  });

  test("browsers can't pretend to be the website server", async () => {
    const c = new Client(srv.base, "192.0.2.50");
    for (let i = 0; i < 5; i++) await c.request("POST", "/api/v1/forms/contact", contact, { "X-Client-IP": `192.0.2.${i}` });
    assert.equal((await c.request("POST", "/api/v1/forms/contact", contact, { "X-Client-IP": "192.0.2.99" })).status, 429);
  });

  test("joining twice gives the same answer and keeps one record", async () => {
    const join = { full_name: "Sam Student", email: "sam@example.com", phone: "+36 30 123 4567", status: "student", institution: "ELTE", consent: "on" };
    const a = await internal(srv.base, "/api/v1/forms/join", join);
    const b = await internal(srv.base, "/api/v1/forms/join", join, "203.0.113.8");
    assert.equal(a.status, 200);
    assert.deepEqual(a.json, b.json);
    assert.equal(await prisma.communityRegistration.count(), 1);
    assert.equal(await prisma.consent.count(), 1);
  });

  test("prayer requests record team-sharing consent separately", async () => {
    await internal(srv.base, "/api/v1/forms/prayer", { request: "Please pray for my exams.", share: "on", consent: "on" });
    const purposes = (await prisma.consent.findMany()).map((c) => c.purpose).sort();
    assert.deepEqual(purposes, ["PRAYER_REQUEST", "PRAYER_TEAM_SHARING"]);
  });

  test("testimonies appear publicly only after approval, with the chosen name", async () => {
    await createUser("ada@example.com", "admin");
    await internal(srv.base, "/api/v1/forms/testimony", {
      name: "Grace Okafor",
      email: "grace@example.com",
      display: "first",
      text: "God carried me through my first winter in Budapest.",
      consent: "on",
    });
    const c = new Client(srv.base);
    assert.deepEqual((await c.get("/api/v1/public/testimonies")).json.items, []);
    await c.login("ada@example.com");
    const t = await prisma.testimony.findFirstOrThrow();
    assert.equal((await c.patch(`/api/v1/admin/submissions/testimonies/${t.id}`, { moderation: "APPROVED" })).status, 200);
    const items = (await c.get("/api/v1/public/testimonies")).json.items;
    assert.equal(items[0].name, "Grace");
    assert.equal(items[0].email, undefined, "no email in public output");
  });
});

describe("newsletter", () => {
  test("double opt-in, then unsubscribe", async () => {
    assert.equal((await internal(srv.base, "/api/v1/forms/newsletter", { email: "reader@example.com" })).status, 200);
    const pending = await prisma.newsletterSubscriber.findFirstOrThrow();
    assert.equal(pending.status, "PENDING");
    // Tokens are only emailed, so the test swaps in a known one.
    await prisma.newsletterSubscriber.update({
      where: { id: pending.id },
      data: { confirmTokenHash: sha256("confirm-token-for-testing-only"), unsubscribeTokenHash: sha256("unsubscribe-token-for-testing-only") },
    });
    const ok = await internal(srv.base, "/api/v1/forms/newsletter/confirm", { token: "confirm-token-for-testing-only" });
    assert.equal(ok.status, 200);
    const again = await internal(srv.base, "/api/v1/forms/newsletter/confirm", { token: "confirm-token-for-testing-only" });
    assert.equal(again.status, 400);
    const confirmed = await prisma.newsletterSubscriber.findFirstOrThrow({ include: { consent: true } });
    assert.equal(confirmed.status, "CONFIRMED");
    assert.equal(confirmed.consent?.purpose, "NEWSLETTER");

    await internal(srv.base, "/api/v1/forms/newsletter/unsubscribe", { token: "unsubscribe-token-for-testing-only" });
    const gone = await prisma.newsletterSubscriber.findFirstOrThrow({ include: { consent: true } });
    assert.equal(gone.status, "UNSUBSCRIBED");
    assert.ok(gone.consent?.withdrawnAt);
  });

  test("unsubscribe answers the same for unknown tokens", async () => {
    const res = await internal(srv.base, "/api/v1/forms/newsletter/unsubscribe", { token: "x".repeat(43) });
    assert.equal(res.status, 200);
  });
});
