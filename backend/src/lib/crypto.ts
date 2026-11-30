import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.ts";

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** 256-bit random token, URL-safe. */
export const newToken = () => randomBytes(32).toString("base64url");

/** Keyed hash, so stored hashes can't be reversed by guessing IPs. */
export const hashIp = (ip: string) => createHmac("sha256", env.HASH_SECRET).update(ip).digest("hex");

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
