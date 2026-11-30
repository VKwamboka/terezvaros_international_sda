import { Router, type Request } from "express";
import { z } from "zod";
import { prisma, type Tx } from "../../db/client.ts";
import { audit } from "../../lib/audit.ts";
import { badRequest, forbidden, notFound } from "../../lib/errors.ts";
import { revalidateSite } from "../../lib/revalidate.ts";
import { parse } from "../../lib/validate.ts";
import { requirePermission } from "../../middleware/auth.ts";
import { slugify } from "./fields.ts";

/**
 * One admin CRUD router per content type, built from a small definition.
 * Every write runs in a transaction together with its audit-log entry and
 * nested rows (programme items, album photos), then refreshes the website.
 */

type ModelName =
  | "announcement"
  | "event"
  | "sabbathProgramme"
  | "sermon"
  | "ministry"
  | "post"
  | "verse"
  | "faq"
  | "belief"
  | "leader"
  | "album";

// Prisma's delegates are typed per model; the factory only needs this much.
type Delegate = {
  findMany(args: object): Promise<Row[]>;
  findUnique(args: object): Promise<Row | null>;
  count(args: object): Promise<number>;
  create(args: object): Promise<Row>;
  update(args: object): Promise<Row>;
  delete(args: object): Promise<Row>;
};
type Row = Record<string, unknown> & { id: string };

const delegate = (tx: Tx | typeof prisma, model: ModelName) => (tx as unknown as Record<ModelName, Delegate>)[model];

export type ResourceDef<I extends Record<string, unknown>> = {
  /** URL segment, e.g. "events". */
  path: string;
  model: ModelName;
  /** Name used in the audit log. */
  entity: string;
  /** Validates the full form on create and update. */
  schema: z.ZodType<I>;
  /** Content with DRAFT/PUBLISHED/ARCHIVED. */
  hasStatus: boolean;
  /** Has publishAt/unpublishAt columns. */
  hasSchedule?: boolean;
  /** Field that holds a unique slug, generated from `slugFrom` when empty. */
  slug?: { field: "slug"; from: keyof I & string };
  include?: object;
  orderBy: object | object[];
  /** Text columns searched by ?q= */
  search: string[];
  /** Scalar columns to write (no nested rows). */
  toData: (input: I) => Record<string, unknown>;
  /** Writes nested rows after the main row, inside the same transaction. */
  writeChildren?: (tx: Tx, id: string, input: I) => Promise<void>;
  /** Shapes a row for the dashboard. */
  toAdmin: (row: Row) => Record<string, unknown>;
  label: (row: Row) => string;
  /** Extra routes, e.g. event state changes. */
  extend?: (router: Router, helpers: ResourceHelpers) => void;
};

export type ResourceHelpers = {
  load: (id: string) => Promise<Row>;
  mutate: (req: Request, action: string, fn: (tx: Tx) => Promise<Row>) => Promise<Row>;
};

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED", "SCHEDULED", "ALL"]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

async function uniqueSlug(tx: Tx, model: ModelName, base: string, excludeId?: string) {
  const root = slugify(base);
  for (let n = 1; n < 200; n++) {
    const candidate = n === 1 ? root : `${root}-${n}`;
    const hit = await delegate(tx, model).findUnique({ where: { slug: candidate } });
    if (!hit || hit.id === excludeId) return candidate;
  }
  throw badRequest("Couldn't make a unique web address. Please type one.");
}

export function resourceRouter<I extends Record<string, unknown>>(def: ResourceDef<I>) {
  const router = Router();
  const read = requirePermission("content:read");
  const write = requirePermission("content:write");

  const load = async (id: string) => {
    if (!z.string().uuid().safeParse(id).success) throw notFound();
    const row = await delegate(prisma, def.model).findUnique({ where: { id }, include: def.include });
    if (!row) throw notFound();
    return row;
  };

  const mutate: ResourceHelpers["mutate"] = async (req, action, fn) => {
    const row = await prisma.$transaction(async (tx) => {
      const r = await fn(tx);
      await audit(tx, req.auth!.user.id, `${def.entity}.${action}`, def.entity, r.id, def.label(r));
      return r;
    });
    revalidateSite();
    return row;
  };

  /** Publishing, or changing something already public, needs content:publish. */
  const assertCanPublish = (req: Request, before: Row | null, input: I) => {
    if (!def.hasStatus) return;
    const touchesPublic = input.status === "PUBLISHED" || before?.status === "PUBLISHED" || (before && before.status !== input.status);
    if (touchesPublic && !req.auth!.can("content:publish")) throw forbidden("You can save drafts, but publishing needs an editor or administrator.");
  };

  const prepare = async (tx: Tx, input: I, id?: string) => {
    const data = def.toData(input);
    if (def.slug) {
      const given = data[def.slug.field] as string | null | undefined;
      data[def.slug.field] = given
        ? await (async () => {
            const clash = await delegate(tx, def.model).findUnique({ where: { slug: given } });
            if (clash && clash.id !== id) throw badRequest("Please check the highlighted fields.", { slug: "Another item already uses this web address." });
            return given;
          })()
        : await uniqueSlug(tx, def.model, String(input[def.slug.from] ?? "item"), id);
    }
    return data;
  };

  router.get("/", read, async (req, res) => {
    const q = parse(listQuery, req.query);
    const where: Record<string, unknown> = {};
    if (def.hasStatus && q.status !== "ALL") {
      if (q.status === "SCHEDULED") {
        Object.assign(where, { status: "PUBLISHED", publishAt: { gt: new Date() } });
      } else {
        where.status = q.status;
      }
    }
    if (q.q && def.search.length) {
      where.OR = def.search.map((field) => ({ [field]: { contains: q.q, mode: "insensitive" } }));
    }
    const d = delegate(prisma, def.model);
    const [items, total] = await Promise.all([
      d.findMany({ where, include: def.include, orderBy: def.orderBy, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
      d.count({ where }),
    ]);
    res.json({ items: items.map(def.toAdmin), total, page: q.page, pageSize: q.pageSize });
  });

  router.get("/:id", read, async (req, res) => {
    res.json({ item: def.toAdmin(await load(req.params.id as string)) });
  });

  router.post("/", write, async (req, res) => {
    const input = parse(def.schema, req.body);
    assertCanPublish(req, null, input);
    const row = await mutate(req, "created", async (tx) => {
      const created = await delegate(tx, def.model).create({ data: { ...(await prepare(tx, input)), createdById: req.auth!.user.id } });
      await def.writeChildren?.(tx, created.id, input);
      return delegate(tx, def.model).findUnique({ where: { id: created.id }, include: def.include }) as Promise<Row>;
    });
    res.status(201).json({ item: def.toAdmin(row) });
  });

  router.put("/:id", write, async (req, res) => {
    const before = await load(req.params.id as string);
    const input = parse(def.schema, req.body);
    assertCanPublish(req, before, input);
    const row = await mutate(req, "updated", async (tx) => {
      await delegate(tx, def.model).update({
        where: { id: before.id },
        data: { ...(await prepare(tx, input, before.id)), updatedById: req.auth!.user.id },
      });
      await def.writeChildren?.(tx, before.id, input);
      return delegate(tx, def.model).findUnique({ where: { id: before.id }, include: def.include }) as Promise<Row>;
    });
    res.json({ item: def.toAdmin(row) });
  });

  if (def.hasStatus) {
    const publish = requirePermission("content:publish");
    const setStatus = (action: string, status: "DRAFT" | "PUBLISHED" | "ARCHIVED") =>
      router.post(`/:id/${action}`, publish, async (req, res) => {
        const before = await load(req.params.id as string);
        const body = parse(z.object({ publishNow: z.boolean().optional() }).default({}), req.body ?? {});
        const row = await mutate(req, action === "publish" ? "published" : action === "unpublish" ? "unpublished" : "archived", (tx) =>
          delegate(tx, def.model).update({
            where: { id: before.id },
            data: {
              status,
              updatedById: req.auth!.user.id,
              // "Publish now" clears a future start date and a past end date.
              ...(def.hasSchedule && status === "PUBLISHED" && body.publishNow ? { publishAt: null, unpublishAt: null } : {}),
            },
            include: def.include,
          }),
        );
        res.json({ item: def.toAdmin(row) });
      });
    setStatus("publish", "PUBLISHED");
    setStatus("unpublish", "DRAFT");
    setStatus("archive", "ARCHIVED");
  }

  router.delete("/:id", requirePermission("content:delete"), async (req, res) => {
    const before = await load(req.params.id as string);
    await mutate(req, "deleted", (tx) => delegate(tx, def.model).delete({ where: { id: before.id } }));
    res.json({ ok: true });
  });

  def.extend?.(router, { load, mutate });
  return router;
}
