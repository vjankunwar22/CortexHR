import { PERMISSIONS, resolveScope } from "@repo/core";
import { forTenant, withTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { audit } from "../audit";
import { protectedProcedure, router } from "../trpc/procedures";

export const rbacRouter = router({
  /** Effective grants of the caller; the web app uses this for permission-aware nav. */
  myPermissions: protectedProcedure.query(async ({ ctx }) => {
    const roles = await forTenant(ctx.db, ctx.auth.tenantId).userRole.findMany({
      where: { userId: ctx.auth.userId },
      include: { role: { include: { permissions: true } } },
    });
    const grants = roles.flatMap(r => r.role.permissions);
    return PERMISSIONS.flatMap(permission => {
      const scope = resolveScope(grants, permission);
      return scope ? [{ permission, scope }] : [];
    });
  }),

  roles: protectedProcedure
    .meta({ permission: "role:manage" })
    .query(({ ctx }) =>
      forTenant(ctx.db, ctx.auth.tenantId).role.findMany({ orderBy: { name: "asc" } }),
    ),

  assignRole: protectedProcedure
    .meta({ permission: "role:manage" })
    .input(z.object({ userId: z.uuid(), roleId: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = forTenant(ctx.db, ctx.auth.tenantId);
      // RLS hides other tenants' rows, so these lookups double as ownership checks.
      const [user, role] = await Promise.all([
        db.user.findUnique({ where: { id: input.userId } }),
        db.role.findUnique({ where: { id: input.roleId } }),
      ]);
      if (!user || !role) throw new TRPCError({ code: "NOT_FOUND" });
      await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
        await tx.userRole.upsert({ where: { userId_roleId: input }, create: input, update: {} });
        await audit(tx, ctx, {
          action: "role.assigned",
          entity: "User",
          entityId: user.id,
          meta: { role: role.name },
        });
      });
    }),
});
