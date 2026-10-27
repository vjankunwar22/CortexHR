import { forTenant } from "@repo/db";
import type { ListEmployeesInput } from "../../trpc/routers/v1/authenticated/employees/schemas/employee.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { employeeScopeWhere } from "./employee-scope";

export class ListEmployeesService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<ListEmployeesInput>) {
    const { page, limit, search, departmentId, status, managerId } = input;
    const where = {
      ...(await employeeScopeWhere(ctx)),
      ...(departmentId && { departmentId }),
      ...(status && { status }),
      ...(managerId && { managerId }),
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: "insensitive" as const } },
          { lastName: { contains: search, mode: "insensitive" as const } },
          { employeeNo: { contains: search, mode: "insensitive" as const } },
          { workEmail: { contains: search, mode: "insensitive" as const } },
        ],
      }),
    };
    const db = forTenant(ctx.db, ctx.auth.tenantId);
    const [items, total] = await Promise.all([
      db.employee.findMany({
        where,
        orderBy: [{ firstName: "asc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.employee.count({ where }),
    ]);
    return { items, total, page, limit };
  }
}
