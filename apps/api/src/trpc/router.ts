import { z } from "zod";
import { publicProcedure, router } from "./procedures";

export const appRouter = router({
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

export type AppRouter = typeof appRouter;
