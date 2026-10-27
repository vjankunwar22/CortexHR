import { withTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import type { EmergencyContactInput } from "../../trpc/routers/v1/authenticated/employees/schemas/contact.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";

export class AddEmergencyContactService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<EmergencyContactInput>) {
    return withTenant(ctx.db, ctx.auth.tenantId, async tx => {
      if (!(await tx.employee.findUnique({ where: { id: input.employeeId } }))) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      const row = await tx.emergencyContact.create({ data: input });
      await audit(tx, ctx, {
        action: "employee.emergency_contact_added",
        entity: "Employee",
        entityId: input.employeeId,
      });
      return row;
    });
  }
}
