import { PERMISSIONS, resolveScope } from "@repo/core";
import { forTenant } from "@repo/db";
import type { IHandlerPropsWithAuth } from "../../types/handler";

/** Effective grants of the caller; the web app uses this for permission-aware nav. */
export class GetMyPermissionsService {
  public static async execute({ ctx }: IHandlerPropsWithAuth<void>) {
    const roles = await forTenant(ctx.db, ctx.auth.tenantId).userRole.findMany({
      where: { userId: ctx.auth.userId },
      include: { role: { include: { permissions: true } } },
    });
    const grants = roles.flatMap(r => r.role.permissions);
    return PERMISSIONS.flatMap(permission => {
      const scope = resolveScope(grants, permission);
      return scope ? [{ permission, scope }] : [];
    });
  }
}
