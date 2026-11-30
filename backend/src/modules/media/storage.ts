import { mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { env } from "../../config/env.ts";
import type { StorageDriver } from "../../generated/prisma/enums.ts";

/**
 * Where uploaded files live. Only metadata goes into Postgres. Two drivers:
 *  - local: a directory on the API server, served at /media (fine for one
 *    server with a persistent disk);
 *  - s3: any S3-compatible bucket (Cloudflare R2, Backblaze B2, AWS S3),
 *    served from MEDIA_PUBLIC_BASE_URL (the bucket's public or CDN URL).
 * Existing photos shipped with the website use the STATIC "driver": they stay
 * in the website's /public/images folder and are only referenced here.
 */
export interface Storage {
  readonly driver: Exclude<StorageDriver, "STATIC">;
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export const localRoot = () => resolve(env.MEDIA_LOCAL_DIR);

function localPath(key: string) {
  const root = localRoot();
  const full = resolve(root, key);
  if (!full.startsWith(root + sep)) throw new Error("Invalid storage key");
  return full;
}

const localStorage: Storage = {
  driver: "LOCAL",
  async put(key, body) {
    const path = localPath(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body, { flag: "wx" });
  },
  async remove(key) {
    await unlink(localPath(key)).catch((e: NodeJS.ErrnoException) => {
      if (e.code !== "ENOENT") throw e;
    });
  },
};

async function s3Storage(): Promise<Storage> {
  const { S3Client, PutObjectCommand, DeleteObjectCommand } = await import("@aws-sdk/client-s3");
  const client = new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID!, secretAccessKey: env.S3_SECRET_ACCESS_KEY! },
  });
  return {
    driver: "S3",
    async put(key, body, contentType) {
      await client.send(
        new PutObjectCommand({
          Bucket: env.S3_BUCKET,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: "public, max-age=31536000, immutable",
        }),
      );
    },
    async remove(key) {
      await client.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
    },
  };
}

let current: Promise<Storage> | undefined;
export function storage(): Promise<Storage> {
  current ??= env.MEDIA_DRIVER === "s3" ? s3Storage() : Promise.resolve(localStorage);
  return current;
}

export async function removeFile(driver: StorageDriver, key: string) {
  if (driver === "STATIC") return; // part of the website, never deleted from here
  if (driver === "LOCAL") return localStorage.remove(key);
  const s = await storage();
  if (s.driver === "S3") return s.remove(key);
}

/** Public URL for a stored file. */
export function mediaUrl(m: { driver: StorageDriver; storageKey: string }) {
  if (m.driver === "STATIC") return `/${m.storageKey}`;
  return `${env.MEDIA_PUBLIC_BASE_URL.replace(/\/$/, "")}/${m.storageKey}`;
}

/** Image reference in the shape the website uses: a bundled photo name, or a URL with its size. */
export type ImageRef = string | { src: string; width: number; height: number };

export function imageRef(
  m: { driver: StorageDriver; storageKey: string; width: number | null; height: number | null } | null | undefined,
): ImageRef | undefined {
  if (!m) return undefined;
  if (m.driver === "STATIC") {
    const name = /^images\/([\w-]+)\.webp$/.exec(m.storageKey)?.[1];
    if (name) return name;
  }
  return { src: mediaUrl(m), width: m.width ?? 1600, height: m.height ?? 1000 };
}
