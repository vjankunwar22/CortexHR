import { forTenant } from "@repo/db";
import type { ListAuditLogsInput } from "../../trpc/routers/v1/authenticated/audit-logs/schemas/list-audit-logs.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";

export class ListAuditLogsService {
  public static execute({ ctx, input }: IHandlerPropsWithAuth<ListAuditLogsInput>) {
    return forTenant(ctx.db, ctx.auth.tenantId).auditLog.findMany({
      orderBy: { id: "desc" },
      take: input.limit,
    });
  }
}
