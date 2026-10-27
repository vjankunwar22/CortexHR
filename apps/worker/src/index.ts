import { Worker } from "bullmq";
import { createLogger } from "@repo/lib";
import { createRedis, jobSchemas, QUEUE_NAME, type JobName } from "@repo/queue";
import { env } from "./env";

const logger = createLogger("worker");

// One handler per job name; the payload is re-validated on receipt. Phase 1 adds the outbox publisher.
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

worker.on("failed", (job, err) => logger.error({ job: job?.name, err }, "job failed"));
logger.info("worker started");

for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, () => void worker.close().then(() => process.exit(0)));
}
