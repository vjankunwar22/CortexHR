import { forTenant } from "@repo/db";
import { z } from "zod";
import { hashToken } from "../../lib/refresh-token";
import type { RefreshInput } from "../../trpc/routers/v1/public/auth/schemas/refresh.schema";
import type { IHandlerPropsWithoutAuth } from "../../types/handler";
import { invalidCredentials, issueSession } from "./session.service";

/** Single-use rotation. Presenting an already-used token revokes every session of that user. */
export class RefreshService {
  public static async execute({ ctx, input }: IHandlerPropsWithoutAuth<RefreshInput>) {
    const tenantId = input.refreshToken.split(".")[0] ?? "";
    if (!z.uuid().safeParse(tenantId).success) throw invalidCredentials();
    const db = forTenant(ctx.db, tenantId);
    const row = await db.refreshToken.findUnique({
      where: { tokenHash: hashToken(input.refreshToken) },
    });
    if (!row) throw invalidCredentials();
    // updateMany with revokedAt: null makes the claim atomic: only one caller wins.
    const claimed = await db.refreshToken.updateMany({
      where: { id: row.id, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { revokedAt: new Date() },
    });
    if (claimed.count === 0) {
      if (row.revokedAt) {
        await db.refreshToken.updateMany({
          where: { userId: row.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      throw invalidCredentials();
    }
    return issueSession(ctx, tenantId, row.userId);
  }
}
