import { config } from "dotenv";
import { z } from "zod";
import { parseEnv } from "@repo/lib";

// apps run with cwd apps/<name>; the single .env lives at the repo root
config({ path: "../../.env", quiet: true });

export const env = parseEnv({
  NODE_ENV: z.enum(["development", "test", "staging", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  APP_URL: z.url().default("http://localhost:4001"),
});
