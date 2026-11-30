import type { RequestHandler } from "express";
import { env } from "../config/env.ts";
import { safeEqual } from "../lib/crypto.ts";

/**
 * Works out who is calling. The website's server calls the API on behalf of
 * visitors (form submissions); it proves itself with INTERNAL_API_KEY and
 * passes the visitor's IP in X-Client-IP. Anyone else gets the IP Express
 * derives from the trusted proxy chain.
 */
export const requestContext: RequestHandler = (req, _res, next) => {
  const key = req.get("x-internal-key");
  req.isInternal = Boolean(key && safeEqual(key, env.INTERNAL_API_KEY));
  const forwarded = req.isInternal ? req.get("x-client-ip")?.trim() : undefined;
  req.clientIp = (forwarded && forwarded.length <= 64 ? forwarded : req.ip) ?? "unknown";
  next();
};

export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}
