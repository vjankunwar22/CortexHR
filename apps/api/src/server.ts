import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import * as trpcExpress from "@trpc/server/adapters/express";
import { createContextFactory, type Deps } from "./trpc/context";
import { appRouter } from "./trpc/routers";

export function createApp(deps: Deps, opts: { corsOrigin: string }): Express {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: opts.corsOrigin, credentials: true }));

  // liveness: process is up. readiness: dependencies are reachable.
  app.get("/healthz", (_req, res) => void res.json({ status: "ok" }));
  app.get("/readyz", async (_req, res) => {
    try {
      await deps.db.$queryRaw`SELECT 1`;
      res.json({ status: "ready" });
    } catch {
      res.status(503).json({ status: "unavailable" });
    }
  });

  app.use(
    "/trpc",
    trpcExpress.createExpressMiddleware({
      router: appRouter,
      createContext: createContextFactory(deps),
    }),
  );
  return app;
}
