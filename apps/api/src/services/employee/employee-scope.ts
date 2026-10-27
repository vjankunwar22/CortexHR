import { teamIds } from "@repo/core";
import { forTenant } from "@repo/db";
import type { IHandlerPropsWithAuth } from "../../types/handler";

type Ctx = IHandlerPropsWithAuth<unknown>["ctx"];

/** Prisma `where` limiting employees to what the caller's `employee:read` scope allows. */
export async function employeeScopeWhere(ctx: Ctx): Promise<{ id?: { in: string[] } }> {
  if (ctx.scope === "ALL") return {};
  const db = forTenant(ctx.db, ctx.auth.tenantId);
  const me = await db.employee.findUnique({ where: { userId: ctx.auth.userId } });
  if (!me) return { id: { in: [] } };
  if (ctx.scope === "OWN") return { id: { in: [me.id] } };
  return {
    id: {
      in: teamIds(me.id, await db.employee.findMany({ select: { id: true, managerId: true } })),
    },
  };
}
