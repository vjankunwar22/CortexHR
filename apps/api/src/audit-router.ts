import { forTenant } from "@repo/db";
import { z } from "zod";
import { protectedProcedure, router } from "./trpc/procedures";

export const auditRouter = router({
  list: protectedProcedure
    .meta({ permission: "audit:read" })
    .input(z.object({ limit: z.number().int().min(1).max(200).default(50) }).default({ limit: 50 }))
    .query(({ ctx, input }) =>
      forTenant(ctx.db, ctx.auth.tenantId).auditLog.findMany({
        orderBy: { id: "desc" },
        take: input.limit,
      }),
    ),
});
