import { config } from "dotenv";
import { z } from "zod";
import { parseEnv } from "@repo/lib";

// apps run with cwd apps/<name>; the single .env lives at the repo root
config({ path: "../../.env", quiet: true });

export const env = parseEnv({
  NODE_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  // RLS-bound publisher role: reads the outbox across tenants, nothing else
  WORKER_DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
});
