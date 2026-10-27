import { z } from "zod";
import { auditRouter } from "../audit-router";
import { authRouter } from "../auth/router";
import { orgRouter } from "../org/router";
import { rbacRouter } from "../rbac/router";
import { createCallerFactory, publicProcedure, router } from "./procedures";

export const appRouter = router({
  auth: authRouter,
  rbac: rbacRouter,
  org: orgRouter,
  audit: auditRouter,
  system: router({
    ping: publicProcedure
      .input(z.object({ name: z.string().default("world") }).optional())
      .query(({ input, ctx }) => ({
        message: `hello ${input?.name ?? "world"}`,
        requestId: ctx.requestId,
        serverTime: new Date(),
      })),
  }),
});

export const createCaller = createCallerFactory(appRouter);
export type AppRouter = typeof appRouter;
