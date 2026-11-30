import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.ts";
import { prisma, type Tx } from "../../db/client.ts";
import { audit } from "../../lib/audit.ts";
import { emails, sendEmail } from "../../lib/email.ts";
import { badRequest, conflict, notFound } from "../../lib/errors.ts";
import { parse } from "../../lib/validate.ts";
import { requirePermission } from "../../middleware/auth.ts";
import { PERMISSIONS } from "../auth/permissions.ts";
import { revokeUserSessions } from "../auth/sessions.ts";
import { issueToken } from "../auth/tokens.ts";

export const usersRouter = Router();
usersRouter.use(requirePermission("users:manage"));

const userSelect = {
  id: true,
  email: true,
  name: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  passwordHash: true,
  roles: { select: { role: { select: { key: true, name: true } } } },
} as const;

type UserRow = {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  passwordHash: string | null;
  roles: { role: { key: string; name: string } }[];
};

const toDto = (u: UserRow) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  isActive: u.isActive,
  invitePending: !u.passwordHash,
  lastLoginAt: u.lastLoginAt,
  createdAt: u.createdAt,
  roles: u.roles.map((r) => r.role.key),
});

usersRouter.get("/", async (_req, res) => {
  const users = await prisma.user.findMany({ select: userSelect, orderBy: { createdAt: "asc" } });
  res.json({ items: users.map(toDto) });
});

usersRouter.get("/roles", async (_req, res) => {
  const roles = await prisma.role.findMany({ include: { permissions: true }, orderBy: { name: "asc" } });
  res.json({
    items: roles.map((r) => ({ key: r.key, name: r.name, description: r.description, permissions: r.permissions.map((p) => p.permission) })),
    permissions: PERMISSIONS,
  });
});

const roleKeys = z.array(z.string().min(1).max(40)).min(1, "Choose at least one role.").max(10);

async function roleIds(tx: Tx, keys: string[]) {
  const roles = await tx.role.findMany({ where: { key: { in: keys } } });
  if (roles.length !== new Set(keys).size) throw badRequest("Please check the highlighted fields.", { roles: "Unknown role." });
  return roles.map((r) => r.id);
}

/** Refuses changes that would leave no active administrator. */
async function assertAdminRemains(tx: Tx) {
  const count = await tx.user.count({ where: { isActive: true, passwordHash: { not: null }, roles: { some: { role: { key: "admin" } } } } });
  if (count === 0) throw conflict("There must always be at least one active administrator.");
}

const inviteLink = (token: string) => `${env.siteUrl}/admin/accept-invite?token=${token}`;

usersRouter.post("/", async (req, res) => {
  const body = parse(
    z.object({
      email: z.string().trim().toLowerCase().max(254).email("Enter a valid email address."),
      name: z.string().trim().min(2, "Enter a name.").max(120),
      roles: roleKeys,
    }),
    req.body,
  );
  const result = await prisma.$transaction(async (tx) => {
    if (await tx.user.findUnique({ where: { email: body.email } })) throw conflict("Someone with that email already has an account.");
    const ids = await roleIds(tx, body.roles);
    const user = await tx.user.create({
      data: { email: body.email, name: body.name, roles: { create: ids.map((roleId) => ({ roleId })) } },
      select: userSelect,
    });
    const token = await issueToken(tx, user.id, "INVITE");
    await audit(tx, req.auth!.user.id, "user.invited", "user", user.id, `Roles: ${body.roles.join(", ")}`);
    return { user, token };
  });
  const emailed = await sendEmail({ to: body.email, ...emails.invite(body.name, inviteLink(result.token)) });
  // The link is returned so an administrator can pass it on if email isn't set up yet.
  res.status(201).json({ user: toDto(result.user), inviteUrl: inviteLink(result.token), emailed });
});

usersRouter.post("/:id/invite", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
  if (!user) throw notFound();
  if (user.passwordHash) throw conflict("This person has already set a password.");
  const token = await prisma.$transaction(async (tx) => {
    const t = await issueToken(tx, user.id, "INVITE");
    await audit(tx, req.auth!.user.id, "user.invite_resent", "user", user.id);
    return t;
  });
  const emailed = await sendEmail({ to: user.email, ...emails.invite(user.name, inviteLink(token)) });
  res.json({ inviteUrl: inviteLink(token), emailed });
});

usersRouter.patch("/:id", async (req, res) => {
  const body = parse(
    z.object({ name: z.string().trim().min(2).max(120).optional(), roles: roleKeys.optional(), isActive: z.boolean().optional() }),
    req.body,
  );
  const id = String(req.params.id);
  if (id === req.auth!.user.id && body.isActive === false) throw badRequest("You can't deactivate your own account.");
  const user = await prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({ where: { id } });
    if (!existing) throw notFound();
    if (body.roles) {
      const ids = await roleIds(tx, body.roles);
      await tx.userRole.deleteMany({ where: { userId: id } });
      await tx.userRole.createMany({ data: ids.map((roleId) => ({ userId: id, roleId })) });
    }
    const updated = await tx.user.update({
      where: { id },
      data: { name: body.name, isActive: body.isActive },
      select: userSelect,
    });
    await assertAdminRemains(tx);
    const changes = [body.name && "name", body.roles && `roles → ${body.roles.join(", ")}`, body.isActive !== undefined && `active → ${body.isActive}`]
      .filter(Boolean)
      .join("; ");
    await audit(tx, req.auth!.user.id, "user.updated", "user", id, changes);
    return updated;
  });
  // Role changes and deactivation take effect immediately.
  if (body.roles || body.isActive === false) await revokeUserSessions(id);
  res.json({ user: toDto(user) });
});
