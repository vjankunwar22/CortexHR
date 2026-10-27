import { withTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import type { UpdateDepartmentInput } from "../../trpc/routers/v1/authenticated/org-structure/schemas/department.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";
import { mapDbError } from "./org-crud.service";

export class UpdateDepartmentService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<UpdateDepartmentInput>) {
    const { id, data } = input;
    try {
      return await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
        // Reparenting must not create a cycle: walk up from the new parent looking for the node itself.
        for (let p = data.parentId; p;) {
          if (p === id) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Department cannot be its own ancestor",
            });
          }
          p = (await tx.department.findUnique({ where: { id: p } }))?.parentId;
        }
        const row = await tx.department.update({ where: { id }, data });
        await audit(tx, ctx, {
          action: "department.updated",
          entity: "Department",
          entityId: id,
          meta: data,
        });
        return row;
      });
    } catch (e) {
      return e instanceof TRPCError ? Promise.reject(e) : mapDbError("Department", e);
    }
  }
}
