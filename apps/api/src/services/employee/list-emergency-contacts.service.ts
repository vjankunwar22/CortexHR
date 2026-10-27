import { forTenant } from "@repo/db";
import type { IdInput } from "../../trpc/routers/v1/authenticated/employees/schemas/employee.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { GetEmployeeService } from "./get-employee.service";

export class ListEmergencyContactsService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<IdInput>) {
    await GetEmployeeService.execute({ ctx, input }); // scope check: 404 when out of scope
    return forTenant(ctx.db, ctx.auth.tenantId).emergencyContact.findMany({
      where: { employeeId: input.id },
      orderBy: { id: "asc" },
    });
  }
}
