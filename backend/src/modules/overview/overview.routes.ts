import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db/client.ts";
import { parse } from "../../lib/validate.ts";
import { requirePermission } from "../../middleware/auth.ts";

export const overviewRouter = Router();

/** Dashboard home: what needs attention. Counts of personal data only for those allowed to read it. */
overviewRouter.get("/overview", async (req, res) => {
  const now = new Date();
  const auth = req.auth!;
  const content = auth.can("content:read")
    ? await Promise.all([
        prisma.announcement.count({ where: { status: "DRAFT" } }),
        prisma.event.count({ where: { status: "DRAFT" } }),
        prisma.sabbathProgramme.count({ where: { status: "DRAFT" } }),
        prisma.post.count({ where: { status: "DRAFT" } }),
        prisma.announcement.count({ where: { status: "PUBLISHED", publishAt: { gt: now } } }),
        prisma.event.count({ where: { status: "PUBLISHED", publishAt: { gt: now } } }),
        prisma.post.count({ where: { status: "PUBLISHED", publishAt: { gt: now } } }),
        prisma.event.findMany({
          where: { status: "PUBLISHED", state: "SCHEDULED", startsAt: { gte: now } },
          orderBy: { startsAt: "asc" },
          take: 5,
          select: { id: true, title: true, startsAt: true },
        }),
      ]).then(([a, e, p, b, sa, se, sb, upcoming]) => ({ drafts: a + e + p + b, scheduled: sa + se + sb, upcoming }))
    : null;
  const inbox = auth.can("submissions:read")
    ? await Promise.all([
        prisma.communityRegistration.count({ where: { status: "NEW" } }),
        prisma.visitorFollowUp.count({ where: { status: "NEW" } }),
        prisma.prayerRequest.count({ where: { status: "NEW" } }),
        prisma.contactMessage.count({ where: { status: "NEW" } }),
        prisma.testimony.count({ where: { moderation: "PENDING" } }),
      ]).then(([registrations, followups, prayers, messages, testimonies]) => ({ registrations, followups, prayers, messages, testimonies }))
    : null;
  res.json({ user: auth.user, content, inbox });
});

overviewRouter.get("/audit", requirePermission("audit:read"), async (req, res) => {
  const q = parse(
    z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(50) }),
    req.query,
  );
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      include: { actor: { select: { name: true, email: true } } },
    }),
    prisma.auditLog.count(),
  ]);
  res.json({ items, total, page: q.page, pageSize: q.pageSize });
});
