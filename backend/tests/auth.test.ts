import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { env } from "../src/config/env.ts";
import { Client, createUser, PASSWORD, prisma, resetDb, startServer } from "./helpers.ts";

let srv: Awaited<ReturnType<typeof startServer>>;
before(async () => (srv = await startServer()));
after(async () => {
  await srv.close();
  await prisma.$disconnect();
});
beforeEach(resetDb);

describe("sign-in", () => {
  test("sets an httpOnly, SameSite session cookie and returns a CSRF token", async () => {
    await createUser("ada@example.com", "admin");
    const c = new Client(srv.base);
    const res = await c.request("POST", "/api/v1/auth/login", { email: "ADA@example.com", password: PASSWORD });
    assert.equal(res.status, 200);
    const cookie = res.headers.get("set-cookie")!;
    assert.match(cookie, new RegExp(`^${env.sessionCookieName}=`));
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.ok(res.json.csrfToken.length >= 40);
    const session = await prisma.session.findFirstOrThrow();
    assert.notEqual(session.tokenHash, c.cookie.split("=")[1], "only the hash of the token is stored");
    const me = await c.get("/api/v1/auth/session");
    assert.equal(me.status, 200);
    assert.equal(me.json.user.email, "ada@example.com");
    assert.ok(me.json.user.permissions.includes("users:manage"));
  });

  test("wrong password and unknown email get the same answer", async () => {
    await createUser("ada@example.com", "admin");
    const a = await new Client(srv.base).login("ada@example.com", "wrong password!!");
    const b = await new Client(srv.base).login("nobody@example.com", "wrong password!!");
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.json.error.message, b.json.error.message);
  });

  test("locks the account after five failed attempts", async () => {
    await createUser("ada@example.com", "admin");
    const c = new Client(srv.base);
    for (let i = 0; i < 5; i++) await c.login("ada@example.com", "wrong password!!");
    const res = await c.login("ada@example.com");
    assert.equal(res.status, 429);
    assert.equal(res.json.error.code, "locked");
  });

  test("rejects requests from other origins", async () => {
    await createUser("ada@example.com", "admin");
    const c = new Client(srv.base);
    const res = await c.request("POST", "/api/v1/auth/login", { email: "ada@example.com", password: PASSWORD }, { Origin: "https://evil.example" });
    assert.equal(res.status, 403);
    assert.equal(res.json.error.code, "bad_origin");
  });

  test("logout ends the session", async () => {
    await createUser("ada@example.com", "admin");
    const c = new Client(srv.base);
    await c.login("ada@example.com");
    const cookie = c.cookie;
    assert.equal((await c.post("/api/v1/auth/logout")).status, 200);
    c.cookie = cookie;
    assert.equal((await c.get("/api/v1/auth/session")).status, 401);
  });

  test("expired and idle sessions are refused", async () => {
    await createUser("ada@example.com", "admin");
    const c = new Client(srv.base);
    await c.login("ada@example.com");
    await prisma.session.updateMany({ data: { lastSeenAt: new Date(Date.now() - (env.SESSION_IDLE_MINUTES + 1) * 60_000) } });
    assert.equal((await c.get("/api/v1/auth/session")).status, 401);
    assert.equal(await prisma.session.count(), 0);
  });
});

describe("CSRF", () => {
  test("signed-in writes need the session's CSRF token", async () => {
    await createUser("ada@example.com", "admin");
    const c = new Client(srv.base);
    await c.login("ada@example.com");
    const token = c.csrf;
    c.csrf = "";
    const missing = await c.post("/api/v1/admin/content/faqs", { question: "Q?", answer: "A." });
    assert.equal(missing.status, 403);
    assert.equal(missing.json.error.code, "bad_csrf");
    c.csrf = "x".repeat(token.length);
    assert.equal((await c.post("/api/v1/admin/content/faqs", { question: "Q?", answer: "A." })).status, 403);
    c.csrf = token;
    assert.equal((await c.post("/api/v1/admin/content/faqs", { question: "Q?", answer: "A." })).status, 201);
  });
});

describe("invitations and passwords", () => {
  test("an administrator invites someone, who sets a password once", async () => {
    await createUser("ada@example.com", "admin");
    const admin = new Client(srv.base);
    await admin.login("ada@example.com");
    const invite = await admin.post("/api/v1/admin/users", { email: "new@example.com", name: "New Editor", roles: ["editor"] });
    assert.equal(invite.status, 201);
    assert.equal(invite.json.user.invitePending, true);
    const token = new URL(invite.json.inviteUrl).searchParams.get("token")!;

    const guest = new Client(srv.base);
    assert.equal((await guest.login("new@example.com", "a brand new password")).status, 401, "no password yet");
    assert.equal((await guest.post("/api/v1/auth/invite/accept", { token, password: "short" })).status, 400);
    assert.equal((await guest.post("/api/v1/auth/invite/accept", { token, password: "a brand new password" })).status, 200);
    assert.equal((await guest.post("/api/v1/auth/invite/accept", { token, password: "another new password" })).status, 400, "single use");
    assert.equal((await guest.login("new@example.com", "a brand new password")).status, 200);
  });

  test("there is no public registration route", async () => {
    const c = new Client(srv.base);
    assert.equal((await c.post("/api/v1/auth/register", { email: "x@example.com", password: PASSWORD })).status, 404);
    assert.equal((await c.post("/api/v1/admin/users", { email: "x@example.com", name: "X", roles: ["admin"] })).status, 401);
  });

  test("the last administrator can't be removed", async () => {
    const ada = await createUser("ada@example.com", "admin");
    await createUser("eddie@example.com", "editor");
    const admin = new Client(srv.base);
    await admin.login("ada@example.com");
    const res = await admin.patch(`/api/v1/admin/users/${ada.id}`, { roles: ["editor"] });
    assert.equal(res.status, 409);
    const roles = await prisma.userRole.findMany({ where: { userId: ada.id }, include: { role: true } });
    assert.deepEqual(roles.map((r) => r.role.key), ["admin"], "transaction rolled back");
  });

  test("changing the password signs out other sessions", async () => {
    await createUser("ada@example.com", "admin");
    const phone = new Client(srv.base);
    await phone.login("ada@example.com");
    const laptop = new Client(srv.base);
    await laptop.login("ada@example.com");
    const res = await laptop.post("/api/v1/auth/password/change", { currentPassword: PASSWORD, newPassword: "an even better password" });
    assert.equal(res.status, 200);
    assert.equal((await phone.get("/api/v1/auth/session")).status, 401);
    assert.equal((await laptop.get("/api/v1/auth/session")).status, 200);
  });

  test("forgot-password answers the same for unknown addresses", async () => {
    await createUser("ada@example.com", "admin");
    const c = new Client(srv.base);
    const a = await c.post("/api/v1/auth/password/forgot", { email: "ada@example.com" });
    const b = await c.post("/api/v1/auth/password/forgot", { email: "nobody@example.com" });
    assert.equal(a.status, 200);
    assert.deepEqual(a.json, b.json);
    assert.equal(await prisma.authToken.count({ where: { purpose: "PASSWORD_RESET" } }), 1);
  });
});
