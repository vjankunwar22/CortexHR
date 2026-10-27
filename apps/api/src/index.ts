import { getDb } from "@repo/db";
import { env } from "./env";
import { logger } from "./logger";
import { createApp } from "./server";

const db = getDb(env.DATABASE_URL, env.NODE_ENV);
const app = createApp({ db, jwtSecret: env.JWT_SECRET }, { corsOrigin: env.APP_URL });

const server = app.listen(env.PORT, () => logger.info(`api listening on :${env.PORT}`));

for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, () => {
    server.close(() => void db.$disconnect().then(() => process.exit(0)));
  });
}
