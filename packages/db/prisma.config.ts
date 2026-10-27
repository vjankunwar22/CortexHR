import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: "../../.env", quiet: true });

export default defineConfig({
  schema: "prisma/schema",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // `generate` needs no connection, so don't fail without DATABASE_URL
  datasource: { url: process.env.DATABASE_URL ?? "postgresql://unused" },
});
