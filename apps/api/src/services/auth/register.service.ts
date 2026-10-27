import { DEFAULT_ROLES } from "@repo/core";
import { TRPCError } from "@trpc/server";
import { hashPassword } from "../../lib/password";
import type { RegisterInput } from "../../trpc/routers/v1/public/auth/schemas/register.schema";
import type { IHandlerPropsWithoutAuth } from "../../types/handler";
import { audit } from "../audit.service";
import { issueSession } from "./session.service";

export class RegisterService {
  public static async execute({ ctx, input }: IHandlerPropsWithoutAuth<RegisterInput>) {
    // Tenant, default company, roles and first user in one transaction; GUC set by hand since
    // forTenant opens its own transaction per call.
    const { tenantId, userId } = await ctx.db
      .$transaction(async tx => {
        const tenant = await tx.tenant.create({
          data: { name: input.tenantName, slug: input.slug },
        });
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenant.id}, true)`;
        await tx.company.create({ data: { name: input.tenantName } });
        const user = await tx.user.create({
          data: { email: input.email, passwordHash: await hashPassword(input.password) },
        });
        for (const [name, grants] of Object.entries(DEFAULT_ROLES)) {
          const role = await tx.role.create({
            data: { name, isSystem: true, permissions: { create: grants } },
          });
          if (name === "Super Admin") {
            await tx.userRole.create({ data: { userId: user.id, roleId: role.id } });
          }
        }
        await audit(
          tx,
          { auth: { userId: user.id, tenantId: tenant.id } },
          { action: "tenant.registered", entity: "Tenant", entityId: tenant.id },
        );
        return { tenantId: tenant.id, userId: user.id };
      })
      .catch((e: { code?: string }) => {
        if (e.code === "P2002")
          throw new TRPCError({ code: "CONFLICT", message: "Slug already taken" });
        throw e;
      });
    return issueSession(ctx, tenantId, userId);
  }
}
