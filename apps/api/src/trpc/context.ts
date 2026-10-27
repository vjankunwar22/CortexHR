import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { randomUUID } from "node:crypto";
import type { getDb } from "@repo/db";

export type Deps = { db: ReturnType<typeof getDb> };

/** Phase 1 adds tenant + user (from the access token) here. */
export function createContextFactory(deps: Deps) {
  return ({ req }: CreateExpressContextOptions) => ({
    ...deps,
    requestId: (req.headers["x-request-id"] as string | undefined) ?? randomUUID(),
  });
}

export type Context = ReturnType<ReturnType<typeof createContextFactory>>;
