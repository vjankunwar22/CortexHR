import { forTenant } from "@repo/db";
import type { IdInput } from "../../trpc/routers/v1/authenticated/employees/schemas/employee.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";

/** Gated by `employee:write` at the procedure; bank data is never returned by `employees.get`. */
export class GetBankAccountService {
  public static execute({ ctx, input }: IHandlerPropsWithAuth<IdInput>) {
    return forTenant(ctx.db, ctx.auth.tenantId).bankAccount.findUnique({
      where: { employeeId: input.id },
    });
  }
}
