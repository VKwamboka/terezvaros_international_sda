import { randomUUID } from "node:crypto";
import { Router } from "express";
import { imageSize } from "image-size";
import multer from "multer";
import { z } from "zod";
import { env } from "../../config/env.ts";
import { prisma } from "../../db/client.ts";
import { audit } from "../../lib/audit.ts";
import { badRequest, conflict, notFound } from "../../lib/errors.ts";
import { parse } from "../../lib/validate.ts";
import { requirePermission } from "../../middleware/auth.ts";
import { mediaUrl, removeFile, storage } from "./storage.ts";

/** Only real images are accepted; the type is read from the file's bytes, not its name. */
const ALLOWED: Record<string, { mime: string; ext: string }> = {
  jpg: { mime: "image/jpeg", ext: "jpg" },
  png: { mime: "image/png", ext: "png" },
  webp: { mime: "image/webp", ext: "webp" },
  avif: { mime: "image/avif", ext: "avif" },
  gif: { mime: "image/gif", ext: "gif" },
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 5 },
});

type MediaRow = {
  id: string;
  driver: "STATIC" | "LOCAL" | "S3";
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  createdAt: Date;
};

export const mediaDto = (m: MediaRow) => ({
  id: m.id,
  url: mediaUrl(m),
  driver: m.driver,
  originalName: m.originalName,
  mimeType: m.mimeType,
  sizeBytes: m.sizeBytes,
  width: m.width,
  height: m.height,
  alt: m.alt,
  createdAt: m.createdAt,
});

export const mediaRouter = Router();

mediaRouter.get("/", requirePermission("content:read"), async (req, res) => {
  const q = parse(
    z.object({
      q: z.string().trim().max(100).optional(),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(40),
    }),
    req.query,
  );
  const where = q.q
    ? { OR: [{ originalName: { contains: q.q, mode: "insensitive" as const } }, { alt: { contains: q.q, mode: "insensitive" as const } }] }
    : {};
  const [items, total] = await Promise.all([
    prisma.media.findMany({ where, orderBy: { createdAt: "desc" }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
    prisma.media.count({ where }),
  ]);
  res.json({ items: items.map(mediaDto), total, page: q.page, pageSize: q.pageSize });
});

mediaRouter.post("/", requirePermission("media:write"), upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) throw badRequest("Choose an image to upload.", { file: "Choose an image to upload." });
  let info: ReturnType<typeof imageSize>;
  try {
    info = imageSize(file.buffer);
  } catch {
    throw badRequest("That file isn't an image we can use. Upload a JPG, PNG, WebP, AVIF or GIF.", { file: "Unsupported file." });
  }
  const kind = info.type === "jpeg" ? "jpg" : info.type;
  const allowed = kind ? ALLOWED[kind] : undefined;
  if (!allowed || !info.width || !info.height) {
    throw badRequest("That file isn't an image we can use. Upload a JPG, PNG, WebP, AVIF or GIF.", { file: "Unsupported file." });
  }
  const alt = z.string().trim().max(300).catch("").parse(req.body?.alt);
  const now = new Date();
  const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${allowed.ext}`;
  const store = await storage();
  await store.put(key, file.buffer, allowed.mime);
  try {
    const media = await prisma.$transaction(async (tx) => {
      const m = await tx.media.create({
        data: {
          driver: store.driver,
          storageKey: key,
          originalName: file.originalname.slice(0, 255),
          mimeType: allowed.mime,
          sizeBytes: file.size,
          width: info.width,
          height: info.height,
          alt,
          uploadedById: req.auth!.user.id,
        },
      });
      await audit(tx, req.auth!.user.id, "media.uploaded", "media", m.id, m.originalName);
      return m;
    });
    res.status(201).json({ media: mediaDto(media) });
  } catch (error) {
    await removeFile(store.driver, key).catch(() => {});
    throw error;
  }
});

mediaRouter.patch("/:id", requirePermission("media:write"), async (req, res) => {
  const { alt } = parse(z.object({ alt: z.string().trim().max(300) }), req.body);
  const media = await prisma.$transaction(async (tx) => {
    const m = await tx.media.update({ where: { id: String(req.params.id) }, data: { alt } });
    await audit(tx, req.auth!.user.id, "media.updated", "media", m.id);
    return m;
  });
  res.json({ media: mediaDto(media) });
});

mediaRouter.delete("/:id", requirePermission("media:delete"), async (req, res) => {
  const id = String(req.params.id);
  const m = await prisma.media.findUnique({
    where: { id },
    include: {
      _count: {
        select: { eventPosters: true, programmes: true, sermons: true, posts: true, ministries: true, announcements: true, albumPhotos: true },
      },
    },
  });
  if (!m) throw notFound();
  const uses = Object.values(m._count).reduce((a, b) => a + b, 0);
  if (uses > 0) throw conflict(`This image is used in ${uses} place${uses === 1 ? "" : "s"}. Remove it there first.`);
  if (m.driver === "STATIC") throw conflict("This photo is part of the website itself and can't be deleted here.");
  await prisma.$transaction(async (tx) => {
    await tx.media.delete({ where: { id } });
    await audit(tx, req.auth!.user.id, "media.deleted", "media", id, m.originalName);
  });
  await removeFile(m.driver, m.storageKey).catch((e) => console.error("Could not delete media file", m.storageKey, e));
  res.json({ ok: true });
});
