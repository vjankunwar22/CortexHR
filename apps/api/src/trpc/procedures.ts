import { resolveScope } from "@repo/core";
import { forTenant } from "@repo/db";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { Context } from "./context";

/** `permission`: when set, protectedProcedure requires it and exposes the widest granted `ctx.scope`. */
export type Meta = { permission?: string };

const t = initTRPC.context<Context>().meta<Meta>().create({ transformer: superjson });

export const router = t.router;
export const createCallerFactory = t.createCallerFactory;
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
