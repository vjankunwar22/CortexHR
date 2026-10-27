import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@repo/db";
import { verifyAccessToken } from "../auth/crypto";

export type Deps = { db: PrismaClient; jwtSecret: string };

export function createContextFactory(deps: Deps) {
  return async ({ req }: Pick<CreateExpressContextOptions, "req">) => {
    const bearer = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    return {
      ...deps,
      requestId: (req.headers["x-request-id"] as string | undefined) ?? randomUUID(),
      /** Verified access-token claims, or null for anonymous requests. */
      auth: bearer ? await verifyAccessToken(deps.jwtSecret, bearer) : null,
    };
  };
}

export type Context = Awaited<ReturnType<ReturnType<typeof createContextFactory>>>;
