import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: "../../.env", quiet: true });

export default defineConfig({
  schema: "prisma/schema",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // migrations run as the owner (MIGRATE_DATABASE_URL); the app connects as the RLS-bound role.
  // `generate` needs no connection, so don't fail without DATABASE_URL
  datasource: {
    url: process.env.MIGRATE_DATABASE_URL ?? process.env.DATABASE_URL ?? "postgresql://unused",
  },
});
