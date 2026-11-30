import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { prisma } from "../src/db/client.ts";
import { createApp } from "../src/app.ts";
import { env } from "../src/config/env.ts";
import { hashPassword } from "../src/modules/auth/passwords.ts";
import { SYSTEM_ROLES } from "../src/modules/auth/permissions.ts";

if (!/_test(\?|$)/.test(new URL(env.DATABASE_URL).pathname + (new URL(env.DATABASE_URL).search || ""))) {
  throw new Error("Tests empty the database. DATABASE_URL must point to a database whose name ends in _test.");
}

export const ORIGIN = env.allowedOrigins[0]!;
export const PASSWORD = "correct horse battery staple";

export async function startServer() {
  const server: Server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { base, close: () => new Promise((r) => server.close(r)) };
}

/** Empties every table, then recreates the system roles. */
export async function resetDb() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    select tablename from pg_tables where schemaname = 'public' and tablename <> '_prisma_migrations'`;
  await prisma.$executeRawUnsafe(`truncate ${tables.map((t) => `"${t.tablename}"`).join(", ")} restart identity cascade`);
  for (const role of SYSTEM_ROLES) {
    await prisma.role.create({
      data: {
        key: role.key,
        name: role.name,
        isSystem: true,
        permissions: { create: role.permissions.map((permission) => ({ permission })) },
      },
    });
  }
}

export async function createUser(email: string, role: "admin" | "editor", password = PASSWORD) {
  const r = await prisma.role.findUniqueOrThrow({ where: { key: role } });
  return prisma.user.create({
    data: { email, name: role === "admin" ? "Ada Admin" : "Eddie Editor", passwordHash: await hashPassword(password), roles: { create: { roleId: r.id } } },
  });
}

/** A tiny cookie-keeping client that behaves like the dashboard in a browser. */
export class Client {
  base: string;
  cookie = "";
  csrf = "";
  ip: string;
  constructor(base: string, ip = `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`) {
    this.base = base;
    this.ip = ip;
  }

  async request(method: string, path: string, body?: unknown, extra: Record<string, string> = {}) {
    const headers: Record<string, string> = { Origin: ORIGIN, "X-Forwarded-For": this.ip, ...extra };
    if (this.cookie) headers.Cookie = this.cookie;
    if (this.csrf) headers["X-CSRF-Token"] = this.csrf;
    let payload: FormData | string | undefined;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    const res = await fetch(this.base + path, { method, headers, body: payload });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const pair = setCookie.split(";")[0]!;
      this.cookie = pair.endsWith("=") ? "" : pair;
    }
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = text;
    }
    return { status: res.status, json, headers: res.headers };
  }

  get = (p: string) => this.request("GET", p);
  post = (p: string, b?: unknown) => this.request("POST", p, b ?? {});
  put = (p: string, b: unknown) => this.request("PUT", p, b);
  patch = (p: string, b: unknown) => this.request("PATCH", p, b);
  del = (p: string) => this.request("DELETE", p);

  async login(email: string, password = PASSWORD) {
    const res = await this.post("/api/v1/auth/login", { email, password });
    if (res.status === 200) this.csrf = res.json.csrfToken;
    return res;
  }
}

/** Calls the API the way the website server does: internal key plus the visitor's IP. */
export function internal(base: string, path: string, body: unknown, ip = "203.0.113.7") {
  return fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Internal-Key": env.INTERNAL_API_KEY, "X-Client-IP": ip },
    body: JSON.stringify(body),
  }).then(async (r) => ({ status: r.status, json: (await r.json()) as any }));
}

export { prisma };
