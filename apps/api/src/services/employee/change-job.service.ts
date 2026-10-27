import { withTenant } from "@repo/db";
import type { ChangeJobInput } from "../../trpc/routers/v1/authenticated/employees/schemas/employee.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";
import { mapDbError } from "../org/org-crud.service";
import { toDate } from "./create-employee.service";
import { assertJobRefs, assertNoCycle } from "./job-refs";

/**
 * Add an effective-dated job row, then recompute the employee's current values from the latest row
 * that has started. Future-dated rows are stored but only take effect once their date arrives and
 * the employee is next recomputed.
 * ponytail: "today" is the UTC date and nothing recomputes on the day itself; a daily worker job
 * should call this recompute for rows that just became effective.
 */
export class ChangeJobService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<ChangeJobInput>) {
    const { employeeId, effectiveFrom, ...refs } = input;
    await assertJobRefs(ctx, refs);
    if (refs.managerId) await assertNoCycle(ctx, employeeId, refs.managerId);
    try {
      return await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
        await tx.employee.findUniqueOrThrow({ where: { id: employeeId } });
        await tx.employeeJob.create({
          data: { employeeId, effectiveFrom: toDate(effectiveFrom), ...refs },
        });
        const current = await tx.employeeJob.findFirst({
          where: {
            employeeId,
            effectiveFrom: { lte: toDate(new Date().toISOString().slice(0, 10)) },
          },
          orderBy: { effectiveFrom: "desc" },
        });
        const employee = await tx.employee.update({
          where: { id: employeeId },
          data: {
            companyId: current?.companyId ?? null,
            departmentId: current?.departmentId ?? null,
            designationId: current?.designationId ?? null,
            gradeId: current?.gradeId ?? null,
            locationId: current?.locationId ?? null,
            managerId: current?.managerId ?? null,
          },
        });
        await audit(tx, ctx, {
          action: "employee.job_changed",
          entity: "Employee",
          entityId: employeeId,
          meta: input,
        });
        return employee;
      });
    } catch (e) {
      return mapDbError("Employee", e);
    }
  }
}
