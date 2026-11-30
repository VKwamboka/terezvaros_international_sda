import type { RequestHandler } from "express";
import { prisma } from "../db/client.ts";
import { HttpError } from "./errors.ts";
import { hashIp } from "./crypto.ts";

/**
 * Fixed-window counter in Postgres, so limits hold across several API
 * instances. Returns the number of hits in the current window.
 */
export async function hit(key: string, windowSeconds: number): Promise<number> {
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    insert into rate_limits (key, window_start, count)
    values (${key}, to_timestamp(floor(extract(epoch from now()) / ${windowSeconds}) * ${windowSeconds}), 1)
    on conflict (key, window_start) do update set count = rate_limits.count + 1
    returning count`;
  return Number(rows[0]?.count ?? 0);
}

export async function assertWithinLimit(key: string, max: number, windowSeconds: number, message: string) {
  const count = await hit(key, windowSeconds);
  if (count > max) {
    throw new HttpError(429, "rate_limited", message, { headers: { "Retry-After": String(windowSeconds) } });
  }
}

/** Per-IP limit for a route. IPs are hashed before they reach the database. */
export function rateLimit(name: string, max: number, windowSeconds: number, message?: string): RequestHandler {
  return async (req, _res, next) => {
    await assertWithinLimit(
      `${name}:${hashIp(req.clientIp)}`.slice(0, 120),
      max,
      windowSeconds,
      message ?? `Too many requests. Please wait ${Math.ceil(windowSeconds / 60)} minutes and try again.`,
    );
    next();
  };
}
