import { getDb } from "@repo/db";
import { env } from "../env";
import { createContextFactory } from "./context";
import { createCaller } from "./routers";

/** Integration-test helpers: real Postgres as the RLS-bound app role, real context parsing. */
export const deps = { db: getDb(env.DATABASE_URL, "test"), jwtSecret: env.JWT_SECRET };

/** `call()` for anonymous, `call(accessToken)` for an authenticated caller; returns the v1 router. */
export const call = async (token?: string) =>
  createCaller(
    await createContextFactory(deps)({
      req: { headers: token ? { authorization: `Bearer ${token}` } : {} },
    } as never),
  ).v1;
