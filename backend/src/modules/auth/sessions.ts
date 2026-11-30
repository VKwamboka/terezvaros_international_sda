import type { Response } from "express";
import { env } from "../../config/env.ts";
import { prisma } from "../../db/client.ts";
import { hashIp, newToken, sha256 } from "../../lib/crypto.ts";
import { isPermission, type Permission } from "./permissions.ts";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: Permission[];
};

export type AuthContext = {
  sessionId: string;
  csrfToken: string;
  user: AuthUser;
  can: (p: Permission) => boolean;
};

const ttlMs = () => env.SESSION_TTL_HOURS * 3_600_000;
const idleMs = () => env.SESSION_IDLE_MINUTES * 60_000;

export async function createSession(userId: string, ip: string, userAgent: string | undefined, res: Response) {
  const token = newToken();
  const csrfToken = newToken();
  const expiresAt = new Date(Date.now() + ttlMs());
  await prisma.session.create({
    data: {
      tokenHash: sha256(token),
      csrfToken,
      userId,
      expiresAt,
      ipHash: hashIp(ip),
      userAgent: userAgent?.slice(0, 300),
    },
  });
  res.cookie(env.sessionCookieName, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  return csrfToken;
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(env.sessionCookieName, { httpOnly: true, secure: env.cookieSecure, sameSite: "lax", path: "/" });
}

/** Loads a session from the raw cookie token. Expired or idle sessions are deleted. */
export async function loadSession(token: string): Promise<AuthContext | null> {
  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: {
      user: { include: { roles: { include: { role: { include: { permissions: true } } } } } },
    },
  });
  if (!session) return null;
  const now = Date.now();
  if (session.expiresAt.getTime() <= now || session.lastSeenAt.getTime() + idleMs() <= now || !session.user.isActive) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }
  // Refresh the idle timer, at most once a minute to keep writes low.
  if (now - session.lastSeenAt.getTime() > 60_000) {
    await prisma.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date(now) } });
  }
  const permissions = new Set<Permission>();
  for (const ur of session.user.roles) for (const rp of ur.role.permissions) if (isPermission(rp.permission)) permissions.add(rp.permission);
  const user: AuthUser = {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    roles: session.user.roles.map((r) => r.role.key),
    permissions: [...permissions],
  };
  return { sessionId: session.id, csrfToken: session.csrfToken, user, can: (p) => permissions.has(p) };
}

export const revokeUserSessions = (userId: string, exceptSessionId?: string) =>
  prisma.session.deleteMany({ where: { userId, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) } });

export const deleteExpiredSessions = () => prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
