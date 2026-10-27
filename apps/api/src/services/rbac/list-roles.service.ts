import { forTenant } from "@repo/db";
import type { IHandlerPropsWithAuth } from "../../types/handler";

export class ListRolesService {
  public static execute({ ctx }: IHandlerPropsWithAuth<void>) {
    return forTenant(ctx.db, ctx.auth.tenantId).role.findMany({ orderBy: { name: "asc" } });
  }
}
