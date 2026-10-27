import { forTenant } from "@repo/db";
import type { IHandlerPropsWithAuth } from "../../types/handler";

export class GetMeService {
  public static async execute({ ctx }: IHandlerPropsWithAuth<void>) {
    const user = await forTenant(ctx.db, ctx.auth.tenantId).user.findUniqueOrThrow({
      where: { id: ctx.auth.userId },
    });
    return { id: user.id, email: user.email, tenantId: user.tenantId };
  }
}
