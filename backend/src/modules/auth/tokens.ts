import type { Tx } from "../../db/client.ts";
import type { AuthTokenPurpose } from "../../generated/prisma/enums.ts";
import { newToken, sha256 } from "../../lib/crypto.ts";

const LIFETIME_MS: Record<AuthTokenPurpose, number> = {
  INVITE: 7 * 24 * 3_600_000,
  PASSWORD_RESET: 3_600_000,
};

/** Creates a one-time token (only its hash is stored) and retires older ones. */
export async function issueToken(tx: Pick<Tx, "authToken">, userId: string, purpose: AuthTokenPurpose) {
  const token = newToken();
  await tx.authToken.updateMany({ where: { userId, purpose, usedAt: null }, data: { usedAt: new Date() } });
  await tx.authToken.create({
    data: { userId, purpose, tokenHash: sha256(token), expiresAt: new Date(Date.now() + LIFETIME_MS[purpose]) },
  });
  return token;
}
