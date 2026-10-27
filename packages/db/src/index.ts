import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

export { PrismaClient } from "./generated/prisma/client";

export function getDb(connectionString: string, nodeEnv = process.env.NODE_ENV) {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: nodeEnv === "development" ? ["warn", "error"] : ["error"],
  });
}

/**
 * Client scoped to one tenant: every query runs with `app.tenant_id` set, so Postgres RLS
 * filters reads and fills/validates `tenantId` on writes. Use this for all tenant data.
 * Use the raw client only for tenant-less tables (Tenant, login lookup by slug).
 */
export function forTenant(db: PrismaClient, tenantId: string) {
  return db.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          const [, result] = await db.$transaction([
            db.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`,
            query(args),
          ]);
          return result;
        },
      },
    },
  });
}

export type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];

/** One interactive transaction scoped to a tenant: use when several writes must commit together. */
export function withTenant<T>(db: PrismaClient, tenantId: string, fn: (tx: Tx) => Promise<T>) {
  return db.$transaction(async tx => {
    await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
    return fn(tx);
  });
}
