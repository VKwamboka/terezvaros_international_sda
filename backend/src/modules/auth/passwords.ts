import argon2 from "argon2";
import { z } from "zod";

// OWASP-recommended Argon2id parameters (19 MiB, 2 iterations).
const OPTIONS = { type: argon2.argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export const hashPassword = (password: string) => argon2.hash(password, OPTIONS);

export async function verifyPassword(hash: string, password: string) {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

/** Used when the account doesn't exist, so response times don't reveal it. */
let dummyHash: Promise<string> | undefined;
export async function burnTime(password: string) {
  dummyHash ??= hashPassword("not-a-real-password-just-timing");
  await verifyPassword(await dummyHash, password);
}

export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(200, "Please keep the password under 200 characters.");
