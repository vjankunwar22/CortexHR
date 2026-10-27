import { withTenant } from "@repo/db";
import type { CreateEmployeeInput } from "../../trpc/routers/v1/authenticated/employees/schemas/employee.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";
import { mapDbError } from "../org/org-crud.service";
import { assertJobRefs } from "./job-refs";

export const toDate = (s: string) => new Date(`${s}T00:00:00Z`);

export class CreateEmployeeService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<CreateEmployeeInput>) {
    await assertJobRefs(ctx, input);
    const { joinDate, dateOfBirth, ...rest } = input;
    const refs = {
      companyId: input.companyId,
      departmentId: input.departmentId,
      designationId: input.designationId,
      gradeId: input.gradeId,
      locationId: input.locationId,
      managerId: input.managerId,
    };
    try {
      return await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
        const employee = await tx.employee.create({
          data: {
            ...rest,
            joinDate: toDate(joinDate),
            dateOfBirth: dateOfBirth ? toDate(dateOfBirth) : null,
          },
        });
        await tx.employeeJob.create({
          data: { employeeId: employee.id, effectiveFrom: toDate(joinDate), ...refs },
        });
        await audit(tx, ctx, {
          action: "employee.created",
          entity: "Employee",
          entityId: employee.id,
          meta: { employeeNo: employee.employeeNo },
        });
        return employee;
      });
    } catch (e) {
      return mapDbError("Employee", e);
    }
  }
}
