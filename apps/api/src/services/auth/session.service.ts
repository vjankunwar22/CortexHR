import { forTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import { signAccessToken } from "../../lib/jwt";
import { hashToken, newRefreshToken } from "../../lib/refresh-token";
import type { Context } from "../../trpc/context";

const REFRESH_TTL_MS = 30 * 24 * 3600_000;

/** One generic message for every credential failure so callers can't probe which part was wrong. */
export const invalidCredentials = () =>
  new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });

export async function issueSession(ctx: Context, tenantId: string, userId: string) {
  const refreshToken = newRefreshToken(tenantId);
  await forTenant(ctx.db, tenantId).refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });
  return { accessToken: await signAccessToken(ctx.jwtSecret, { userId, tenantId }), refreshToken };
}
