import { forTenant } from "@repo/db";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { employeeScopeWhere } from "./employee-scope";

/** Flat nodes for the employees the caller may see; the web client nests them by `managerId`. */
export class GetOrgChartService {
  public static async execute({ ctx }: IHandlerPropsWithAuth<void>) {
    return forTenant(ctx.db, ctx.auth.tenantId).employee.findMany({
      where: { status: { not: "TERMINATED" }, ...(await employeeScopeWhere(ctx)) },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        managerId: true,
        designation: { select: { name: true } },
      },
      orderBy: [{ firstName: "asc" }, { id: "asc" }],
    });
  }
}
