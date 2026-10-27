import { withTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import type { RemoveEmergencyContactInput } from "../../trpc/routers/v1/authenticated/employees/schemas/contact.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";

export class RemoveEmergencyContactService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<RemoveEmergencyContactInput>) {
    await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
      const { count } = await tx.emergencyContact.deleteMany({ where: { id: input.id } });
      if (!count) throw new TRPCError({ code: "NOT_FOUND" });
      await audit(tx, ctx, {
        action: "employee.emergency_contact_removed",
        entity: "EmergencyContact",
        entityId: input.id,
      });
    });
  }
}
