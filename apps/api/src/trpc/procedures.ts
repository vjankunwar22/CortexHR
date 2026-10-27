import { resolveScope } from "@repo/core";
import { forTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import { t } from "./lib";

export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, meta, next }) => {
  if (!ctx.auth) throw new TRPCError({ code: "UNAUTHORIZED" });
  if (!meta?.permission) return next({ ctx: { ...ctx, auth: ctx.auth, scope: null } });
  const roles = await forTenant(ctx.db, ctx.auth.tenantId).userRole.findMany({
    where: { userId: ctx.auth.userId },
    include: { role: { include: { permissions: true } } },
  });
  const scope = resolveScope(
    roles.flatMap(r => r.role.permissions),
    meta.permission,
  );
  if (!scope)
    throw new TRPCError({ code: "FORBIDDEN", message: `Missing permission ${meta.permission}` });
  return next({ ctx: { ...ctx, auth: ctx.auth, scope } });
});
