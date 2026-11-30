import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db/client.ts";
import { audit } from "../../lib/audit.ts";
import { forbidden, notFound, unauthorized } from "../../lib/errors.ts";
import { revalidateSite } from "../../lib/revalidate.ts";
import { parse } from "../../lib/validate.ts";
import { requirePermission } from "../../middleware/auth.ts";

/**
 * Personal data from the public forms. Reading needs submissions:read and
 * changing needs submissions:write (administrators by default). The audit
 * log records who did what, never the content itself.
 */
export const submissionsRouter = Router();

const listQuery = z.object({
  status: z.string().trim().max(20).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

type Kind = {
  model: "communityRegistration" | "visitorFollowUp" | "prayerRequest" | "contactMessage" | "testimony" | "newsletterSubscriber";
  entity: string;
  statusField: "status" | "moderation";
  statuses: readonly string[];
  search: string[];
  /** Fields an administrator may edit. */
  update: z.ZodType<Record<string, unknown>>;
  onStatus?: (status: string) => Record<string, unknown>;
};

const KINDS: Record<string, Kind> = {
  registrations: {
    model: "communityRegistration",
    entity: "registration",
    statusField: "status",
    statuses: ["NEW", "IN_PROGRESS", "DONE"],
    search: ["fullName", "email", "institution", "workplace"],
    update: z.object({ status: z.enum(["NEW", "IN_PROGRESS", "DONE"]).optional(), notes: z.string().max(5000).nullable().optional() }),
  },
  followups: {
    model: "visitorFollowUp",
    entity: "followup",
    statusField: "status",
    statuses: ["NEW", "IN_PROGRESS", "DONE"],
    search: ["name", "contact"],
    update: z.object({
      status: z.enum(["NEW", "IN_PROGRESS", "DONE"]).optional(),
      notes: z.string().max(5000).nullable().optional(),
      contacted: z.boolean().optional(),
    }),
  },
  prayers: {
    model: "prayerRequest",
    entity: "prayer",
    statusField: "status",
    statuses: ["NEW", "PRAYING", "CLOSED"],
    search: ["name"],
    update: z.object({ status: z.enum(["NEW", "PRAYING", "CLOSED"]) }),
    // Closed requests are deleted 90 days after closing.
    onStatus: (s) => ({ closedAt: s === "CLOSED" ? new Date() : null }),
  },
  messages: {
    model: "contactMessage",
    entity: "message",
    statusField: "status",
    statuses: ["NEW", "IN_PROGRESS", "DONE"],
    search: ["name", "email", "subject"],
    update: z.object({ status: z.enum(["NEW", "IN_PROGRESS", "DONE"]) }),
  },
  testimonies: {
    model: "testimony",
    entity: "testimony",
    statusField: "moderation",
    statuses: ["PENDING", "APPROVED", "REJECTED"],
    search: ["name", "body"],
    update: z.object({ moderation: z.enum(["PENDING", "APPROVED", "REJECTED"]) }),
    onStatus: (s) => ({ publishedAt: s === "APPROVED" ? new Date() : null }),
  },
  subscribers: {
    model: "newsletterSubscriber",
    entity: "subscriber",
    statusField: "status",
    statuses: ["PENDING", "CONFIRMED", "UNSUBSCRIBED"],
    search: ["email"],
    update: z.object({}),
  },
};

type Delegate = {
  findMany(a: object): Promise<Record<string, unknown>[]>;
  findUnique(a: object): Promise<Record<string, unknown> | null>;
  count(a: object): Promise<number>;
  update(a: object): Promise<Record<string, unknown>>;
  delete(a: object): Promise<Record<string, unknown>>;
};
const d = (tx: unknown, model: Kind["model"]) => (tx as Record<string, Delegate>)[model]!;

/** Secrets that never leave the database. */
const SECRET_FIELDS = new Set(["confirmTokenHash", "unsubscribeTokenHash"]);
const clean = (row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).filter(([k]) => !SECRET_FIELDS.has(k)));

function kindOf(name: string) {
  const kind = KINDS[name];
  if (!kind) throw notFound();
  return kind;
}

submissionsRouter.get("/:kind", requirePermission("submissions:read"), async (req, res) => {
  const kind = kindOf(req.params.kind as string);
  const q = parse(listQuery, req.query);
  const where: Record<string, unknown> = {};
  if (q.status && kind.statuses.includes(q.status)) where[kind.statusField] = q.status;
  if (q.q) where.OR = kind.search.map((f) => ({ [f]: { contains: q.q, mode: "insensitive" } }));
  const [items, total] = await Promise.all([
    d(prisma, kind.model).findMany({ where, orderBy: { createdAt: "desc" }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
    d(prisma, kind.model).count({ where }),
  ]);
  res.json({ items: items.map(clean), total, page: q.page, pageSize: q.pageSize, statuses: kind.statuses });
});

submissionsRouter.get("/:kind/:id", requirePermission("submissions:read"), async (req, res) => {
  const kind = kindOf(req.params.kind as string);
  if (!z.string().uuid().safeParse(req.params.id).success) throw notFound();
  const row = await d(prisma, kind.model).findUnique({ where: { id: String(req.params.id) }, include: kind.model === "newsletterSubscriber" ? undefined : { consent: true } });
  if (!row) throw notFound();
  res.json({ item: clean(row) });
});

submissionsRouter.patch("/:kind/:id", async (req, res) => {
  const kind = kindOf(req.params.kind as string);
  const needed = kind.model === "testimony" ? "testimonies:moderate" : "submissions:write";
  if (!req.auth) throw unauthorized();
  if (!req.auth.can(needed)) throw forbidden();
  const body = parse(kind.update, req.body) as Record<string, unknown>;
  const { contacted, ...data } = body;
  const status = data[kind.statusField];
  if (typeof status === "string" && kind.onStatus) Object.assign(data, kind.onStatus(status));
  if (contacted) data.lastContactedAt = new Date();
  const row = await prisma.$transaction(async (tx) => {
    const updated = await d(tx, kind.model).update({ where: { id: String(req.params.id) }, data });
    await audit(tx, req.auth!.user.id, `${kind.entity}.updated`, kind.entity, String(req.params.id), typeof status === "string" ? `→ ${status}` : undefined);
    return updated;
  });
  if (kind.model === "testimony") revalidateSite();
  res.json({ item: clean(row) });
});

/** Erasure on request (GDPR). The consent record is kept as proof of what was agreed, unless deleted separately. */
submissionsRouter.delete("/:kind/:id", requirePermission("submissions:write"), async (req, res) => {
  const kind = kindOf(req.params.kind as string);
  await prisma.$transaction(async (tx) => {
    await d(tx, kind.model).delete({ where: { id: String(req.params.id) } });
    await audit(tx, req.auth!.user.id, `${kind.entity}.deleted`, kind.entity, String(req.params.id));
  });
  if (kind.model === "testimony") revalidateSite();
  res.json({ ok: true });
});
