import type { RequestHandler } from "express";
import { env } from "../config/env.ts";
import { forbidden, HttpError, unauthorized } from "../lib/errors.ts";
import { safeEqual } from "../lib/crypto.ts";
import { loadSession } from "../modules/auth/sessions.ts";
import type { Permission } from "../modules/auth/permissions.ts";
import { readCookie } from "./context.ts";

const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Attaches req.auth when the session cookie is valid. Never rejects. */
export const loadAuth: RequestHandler = async (req, _res, next) => {
  const token = readCookie(req.headers.cookie, env.sessionCookieName);
  if (token && token.length <= 100) req.auth = (await loadSession(token)) ?? undefined;
  next();
};

/**
 * Cross-site request protection for state-changing requests:
 *  - the Origin (or Referer) must be one of the website's origins, and
 *  - signed-in requests must echo the session's CSRF token in X-CSRF-Token.
 * Server-to-server calls with the internal key carry no browser cookies.
 */
export const csrfProtection: RequestHandler = (req, _res, next) => {
  if (!UNSAFE.has(req.method) || req.isInternal) return next();
  const origin = req.get("origin") ?? originOf(req.get("referer"));
  if (!origin || !env.allowedOrigins.includes(origin)) {
    throw new HttpError(403, "bad_origin", "This request came from an unexpected origin.");
  }
  if (req.auth) {
    const token = req.get("x-csrf-token");
    if (!token || !safeEqual(token, req.auth.csrfToken)) {
      throw new HttpError(403, "bad_csrf", "Your session token is missing or out of date. Reload the page and try again.");
    }
  }
  next();
};

function originOf(url?: string) {
  if (!url) return undefined;
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.auth) throw unauthorized();
  next();
};

export function requirePermission(...permissions: Permission[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) throw unauthorized();
    if (!permissions.every((p) => req.auth!.can(p))) throw forbidden();
    next();
  };
}

/** Only the website's own server (internal key) may call these routes. */
export const requireInternal: RequestHandler = (req, _res, next) => {
  if (!req.isInternal) throw forbidden();
  next();
};
