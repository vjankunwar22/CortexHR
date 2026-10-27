import { forTenant, withTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import type { AssignRoleInput } from "../../trpc/routers/v1/authenticated/rbac/schemas/assign-role.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";

export class AssignRoleService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<AssignRoleInput>) {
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
  }
}
