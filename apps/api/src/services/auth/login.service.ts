import { forTenant } from "@repo/db";
import { verifyPassword } from "../../lib/password";
import type { LoginInput } from "../../trpc/routers/v1/public/auth/schemas/login.schema";
import type { IHandlerPropsWithoutAuth } from "../../types/handler";
import { invalidCredentials, issueSession } from "./session.service";

const MAX_FAILED = 5;
const LOCK_MS = 15 * 60_000;

export class LoginService {
  public static async execute({ ctx, input }: IHandlerPropsWithoutAuth<LoginInput>) {
    const tenant = await ctx.db.tenant.findUnique({ where: { slug: input.slug } });
    if (!tenant) throw invalidCredentials();
    const db = forTenant(ctx.db, tenant.id);
    const user = await db.user.findUnique({
      where: { tenantId_email: { tenantId: tenant.id, email: input.email } },
    });
    if (!user || (user.lockedUntil && user.lockedUntil > new Date())) throw invalidCredentials();

    if (!(await verifyPassword(input.password, user.passwordHash))) {
      const failedLogins = user.failedLogins + 1;
      await db.user.update({
        where: { id: user.id },
        data:
          failedLogins >= MAX_FAILED
            ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) }
            : { failedLogins },
      });
      throw invalidCredentials();
    }
    if (user.failedLogins || user.lockedUntil) {
      await db.user.update({
        where: { id: user.id },
        data: { failedLogins: 0, lockedUntil: null },
      });
    }
    return issueSession(ctx, tenant.id, user.id);
  }
}
