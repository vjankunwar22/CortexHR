import { withTenant } from "@repo/db";
import type { UpdateEmployeeInput } from "../../trpc/routers/v1/authenticated/employees/schemas/employee.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";
import { mapDbError } from "../org/org-crud.service";
import { toDate } from "./create-employee.service";
import { assertJobRefs } from "./job-refs";

/** Profile fields only. Job terms (department, manager, ...) change through `changeJob` so history stays complete. */
export class UpdateEmployeeService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<UpdateEmployeeInput>) {
    const { id, data } = input;
    await assertJobRefs(ctx, { userId: data.userId });
    const { dateOfBirth, ...rest } = data;
    try {
      return await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
        const employee = await tx.employee.update({
          where: { id },
          data: {
            ...rest,
            ...(dateOfBirth !== undefined && {
              dateOfBirth: dateOfBirth ? toDate(dateOfBirth) : null,
            }),
          },
        });
        await audit(tx, ctx, {
          action: "employee.updated",
          entity: "Employee",
          entityId: id,
          meta: data,
        });
        return employee;
      });
    } catch (e) {
      return mapDbError("Employee", e);
    }
  }
}
