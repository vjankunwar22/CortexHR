import { forTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import type { IdInput } from "../../trpc/routers/v1/authenticated/employees/schemas/employee.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { employeeScopeWhere } from "./employee-scope";

export class GetEmployeeService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<IdInput>) {
    const employee = await forTenant(ctx.db, ctx.auth.tenantId).employee.findFirst({
      // AND, not a spread: the scope also constrains `id` and must not overwrite the requested one
      where: { AND: [{ id: input.id }, await employeeScopeWhere(ctx)] },
      include: { jobs: { orderBy: { effectiveFrom: "desc" } } },
    });
    // out-of-scope rows look identical to missing ones
    if (!employee) throw new TRPCError({ code: "NOT_FOUND" });
    return employee;
  }
}
