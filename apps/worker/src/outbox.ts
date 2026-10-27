import type { PrismaClient } from "@repo/db";
import { enqueue, type JobName } from "@repo/queue";
import type { Queue } from "bullmq";

/**
 * Move unpublished outbox rows onto the queue. The row id is the BullMQ jobId, so a crash
 * between enqueue and the publishedAt update only re-enqueues a duplicate that BullMQ drops.
 * ponytail: a row that fails validation is retried every poll; add an attempts column + dead-letter if it happens.
 */
export async function publishOutbox(
  db: PrismaClient,
  queue: Queue,
  log: { error: (o: object, m: string) => void },
) {
  const rows = await db.outbox.findMany({
    where: { publishedAt: null },
    orderBy: { createdAt: "asc" },
    take: 100,
  });
  let published = 0;
  for (const row of rows) {
    try {
      await enqueue(queue, row.type as JobName, row.payload as never, { jobId: row.id });
      await db.outbox.update({ where: { id: row.id }, data: { publishedAt: new Date() } });
      published++;
    } catch (err) {
      log.error({ err, outboxId: row.id }, "outbox publish failed");
    }
  }
  return published;
}
