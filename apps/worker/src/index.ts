import { Worker } from "bullmq";
import { createLogger } from "@repo/lib";
import { getDb } from "@repo/db";
import { createQueue, createRedis, jobSchemas, QUEUE_NAME, type JobName } from "@repo/queue";
import { env } from "./env";
import { publishOutbox } from "./outbox";

const logger = createLogger("worker");

// One handler per job name; the payload is re-validated on receipt.
const handlers: { [N in JobName]: (payload: unknown) => Promise<void> } = {
  "system.ping": async payload => {
    logger.info({ payload: jobSchemas["system.ping"].parse(payload) }, "ping");
  },
};

const worker = new Worker(
  QUEUE_NAME,
  job => {
    const handler = handlers[job.name as JobName];
    if (!handler) throw new Error(`No handler for job ${job.name}`);
    return handler(job.data);
  },
  { connection: createRedis(env.REDIS_URL) },
);

const db = getDb(env.WORKER_DATABASE_URL, env.NODE_ENV);
const queue = createQueue(createRedis(env.REDIS_URL));
const poll = setInterval(
  () =>
    void publishOutbox(db, queue, logger).catch(err => logger.error({ err }, "outbox poll failed")),
  2000,
);

worker.on("failed", (job, err) => logger.error({ job: job?.name, err }, "job failed"));
logger.info("worker started");

for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(
    sig,
    () =>
      void worker
        .close()
        .then(() => {
          clearInterval(poll);
          return db.$disconnect();
        })
        .then(() => process.exit(0)),
  );
}
