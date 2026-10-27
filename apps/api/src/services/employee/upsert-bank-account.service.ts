import { withTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import type { BankAccountInput } from "../../trpc/routers/v1/authenticated/employees/schemas/contact.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";

export class UpsertBankAccountService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<BankAccountInput>) {
    return withTenant(ctx.db, ctx.auth.tenantId, async tx => {
      if (!(await tx.employee.findUnique({ where: { id: input.employeeId } }))) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      const { employeeId, ...data } = input;
      const row = await tx.bankAccount.upsert({
        where: { employeeId },
        create: input,
        update: data,
      });
      // never log the account number
      await audit(tx, ctx, {
        action: "employee.bank_account_set",
        entity: "Employee",
        entityId: employeeId,
      });
      return row;
    });
  }
}
