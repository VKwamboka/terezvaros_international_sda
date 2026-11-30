import type { Tx } from "../db/client.ts";

/** Records an admin action. Pass the transaction so the log and change commit together. */
export function audit(
  tx: Pick<Tx, "auditLog">,
  actorId: string | null | undefined,
  action: string,
  entity: string,
  entityId?: string | null,
  summary?: string,
) {
  return tx.auditLog.create({
    data: { actorId: actorId ?? null, action, entity, entityId: entityId ?? null, summary: summary?.slice(0, 300) },
  });
}
