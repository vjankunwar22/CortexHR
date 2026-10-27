import type { Tx } from "@repo/db";
import type { JobName, JobPayload } from "@repo/queue";
import type { Context } from "../trpc/context";

/** Record who did what. Call inside the same withTenant transaction as the change it describes. */
export async function audit(
  tx: Tx,
  ctx: Pick<Context, "auth">,
  e: { action: string; entity: string; entityId: string; meta?: object },
): Promise<void> {
  await tx.auditLog.create({ data: { actorId: ctx.auth?.userId, ...e } });
}

/** Queue a job transactionally; the worker's outbox publisher delivers it after commit. */
export async function emit<N extends JobName>(
  tx: Tx,
  type: N,
  payload: JobPayload<N>,
): Promise<void> {
  await tx.outbox.create({ data: { type, payload } });
}
