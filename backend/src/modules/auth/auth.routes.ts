import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.ts";
import { prisma } from "../../db/client.ts";
import { audit } from "../../lib/audit.ts";
import { sha256 } from "../../lib/crypto.ts";
import { emails, sendEmail } from "../../lib/email.ts";
import { badRequest, HttpError } from "../../lib/errors.ts";
import { assertWithinLimit, rateLimit } from "../../lib/rate-limit.ts";
import { parse } from "../../lib/validate.ts";
import { requireAuth } from "../../middleware/auth.ts";
import { burnTime, hashPassword, passwordSchema, verifyPassword } from "./passwords.ts";
import { clearSessionCookie, createSession, revokeUserSessions } from "./sessions.ts";
import { issueToken } from "./tokens.ts";

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

const email = z.string().trim().toLowerCase().max(254).email("Enter a valid email address.");
const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });

const INVALID = "That email and password don't match an account.";

export const authRouter = Router();

/** Current user and CSRF token. 401 when not signed in. */
authRouter.get("/session", requireAuth, (req, res) => {
  res.json({ user: req.auth!.user, csrfToken: req.auth!.csrfToken });
});

authRouter.post("/login", rateLimit("login-ip", 20, 900), async (req, res) => {
  const { email: address, password } = parse(loginSchema, req.body);
  await assertWithinLimit(`login-email:${sha256(address)}`, 10, 900, "Too many sign-in attempts. Please wait 15 minutes.");

  const user = await prisma.user.findUnique({ where: { email: address } });
  if (!user || !user.passwordHash || !user.isActive) {
    await burnTime(password);
    throw new HttpError(401, "invalid_credentials", INVALID);
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new HttpError(429, "locked", `Too many failed attempts. Try again after ${LOCK_MINUTES} minutes, or reset your password.`);
  }
  if (!(await verifyPassword(user.passwordHash, password))) {
    const failures = user.failedLogins + 1;
    await prisma.user.update({
      where: { id: user.id },
      data:
        failures >= MAX_FAILURES
          ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
          : { failedLogins: failures },
    });
    throw new HttpError(401, "invalid_credentials", INVALID);
  }

  await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await prisma.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
  const csrfToken = await createSession(user.id, req.clientIp, req.get("user-agent"), res);
  await audit(prisma, user.id, "auth.login", "user", user.id);
  res.json({ ok: true, csrfToken });
});

authRouter.post("/logout", async (req, res) => {
  if (req.auth) await prisma.session.deleteMany({ where: { id: req.auth.sessionId } });
  clearSessionCookie(res);
  res.json({ ok: true });
});

/** Always answers the same way, so it can't be used to find accounts. */
authRouter.post("/password/forgot", rateLimit("forgot", 5, 900), async (req, res) => {
  const { email: address } = parse(z.object({ email }), req.body);
  const user = await prisma.user.findUnique({ where: { email: address } });
  if (user?.isActive && user.passwordHash) {
    const token = await issueToken(prisma, user.id, "PASSWORD_RESET");
    await sendEmail({ to: user.email, ...emails.passwordReset(`${env.siteUrl}/admin/reset-password?token=${token}`) });
  }
  res.json({ ok: true, message: "If that email belongs to an account, a reset link is on its way." });
});

const tokenPasswordSchema = z.object({ token: z.string().min(20).max(100), password: passwordSchema });

/** Sets a password from a reset or invitation link, then signs out every other session. */
async function usePasswordToken(purpose: "PASSWORD_RESET" | "INVITE", token: string, password: string) {
  return prisma.$transaction(async (tx) => {
    const row = await tx.authToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
    if (!row || row.purpose !== purpose || row.usedAt || row.expiresAt < new Date() || !row.user.isActive) {
      throw badRequest("This link has expired or was already used. Ask for a new one.");
    }
    if (password.toLowerCase() === row.user.email) throw badRequest("Please check the highlighted fields.", { password: "Don't use your email address as your password." });
    const passwordHash = await hashPassword(password);
    await tx.user.update({
      where: { id: row.userId },
      data: { passwordHash, passwordChangedAt: new Date(), failedLogins: 0, lockedUntil: null },
    });
    await tx.authToken.updateMany({ where: { userId: row.userId, purpose, usedAt: null }, data: { usedAt: new Date() } });
    await tx.session.deleteMany({ where: { userId: row.userId } });
    await audit(tx, row.userId, purpose === "INVITE" ? "auth.invite_accepted" : "auth.password_reset", "user", row.userId);
    return row.user;
  });
}

authRouter.post("/password/reset", rateLimit("reset", 10, 900), async (req, res) => {
  const { token, password } = parse(tokenPasswordSchema, req.body);
  await usePasswordToken("PASSWORD_RESET", token, password);
  res.json({ ok: true, message: "Your password has been changed. You can sign in now." });
});

authRouter.post("/invite/accept", rateLimit("invite", 10, 900), async (req, res) => {
  const { token, password } = parse(tokenPasswordSchema, req.body);
  await usePasswordToken("INVITE", token, password);
  res.json({ ok: true, message: "Your account is ready. You can sign in now." });
});

authRouter.post("/password/change", requireAuth, rateLimit("change-password", 10, 900), async (req, res) => {
  const body = parse(z.object({ currentPassword: z.string().min(1).max(200), newPassword: passwordSchema }), req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.auth!.user.id } });
  if (!user.passwordHash || !(await verifyPassword(user.passwordHash, body.currentPassword))) {
    throw badRequest("Please check the highlighted fields.", { currentPassword: "That isn't your current password." });
  }
  if (body.newPassword.toLowerCase() === user.email) {
    throw badRequest("Please check the highlighted fields.", { newPassword: "Don't use your email address as your password." });
  }
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.newPassword), passwordChangedAt: new Date() } });
    await audit(tx, user.id, "auth.password_changed", "user", user.id);
  });
  await revokeUserSessions(user.id, req.auth!.sessionId);
  res.json({ ok: true, message: "Password changed. Other devices have been signed out." });
});
