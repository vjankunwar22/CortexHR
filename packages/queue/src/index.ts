import { Queue } from "bullmq";
import { Redis } from "ioredis";
import { z } from "zod";

/** Job name -> payload schema. Add a job here, then handle it in apps/worker. */
export const jobSchemas = {
  "system.ping": z.object({ sentAt: z.iso.datetime() }),
} as const;

export type JobName = keyof typeof jobSchemas;
export type JobPayload<N extends JobName> = z.infer<(typeof jobSchemas)[N]>;

export const QUEUE_NAME = "cortexhr";

/** BullMQ requires maxRetriesPerRequest: null on its connections. */
export function createRedis(url: string) {
  return new Redis(url, { maxRetriesPerRequest: null });
}

export function createQueue(connection: Redis) {
  return new Queue(QUEUE_NAME, { connection });
}

export function enqueue<N extends JobName>(
  queue: Queue,
  name: N,
  payload: JobPayload<N>,
  opts?: { jobId?: string },
) {
  // jobId doubles as the idempotency key: BullMQ drops a duplicate id.
  return queue.add(name, jobSchemas[name].parse(payload), {
    attempts: 5,
    backoff: { type: "exponential", delay: 1000 },
    removeOnComplete: 1000,
    ...opts,
  });
}
