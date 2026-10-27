import { DEFAULT_ROLES } from "@repo/core";
import { forTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { audit } from "../audit";
import { protectedProcedure, publicProcedure, router } from "../trpc/procedures";
import type { Context } from "../trpc/context";
import {
  hashPassword,
  hashToken,
  newRefreshToken,
  signAccessToken,
  verifyPassword,
} from "./crypto";

const REFRESH_TTL_MS = 30 * 24 * 3600_000;
const MAX_FAILED = 5;
const LOCK_MS = 15 * 60_000;

const password = z.string().min(10).max(200);
const slug = z.string().regex(/^[a-z0-9-]{2,40}$/);
const email = z.email().transform(e => e.toLowerCase());

const invalid = () => new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });

async function issueSession(ctx: Context, tenantId: string, userId: string) {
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

export const authRouter = router({
  register: publicProcedure
    .input(z.object({ tenantName: z.string().min(2), slug, email, password }))
    .mutation(async ({ ctx, input }) => {
      // Tenant and first user in one transaction; GUC set by hand since forTenant opens its own.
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
            if (name === "Super Admin")
              await tx.userRole.create({ data: { userId: user.id, roleId: role.id } });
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
    }),

  login: publicProcedure
    .input(z.object({ slug, email, password: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const tenant = await ctx.db.tenant.findUnique({ where: { slug: input.slug } });
      if (!tenant) throw invalid();
      const db = forTenant(ctx.db, tenant.id);
      const user = await db.user.findUnique({
        where: { tenantId_email: { tenantId: tenant.id, email: input.email } },
      });
      if (!user || (user.lockedUntil && user.lockedUntil > new Date())) throw invalid();

      if (!(await verifyPassword(input.password, user.passwordHash))) {
        const failedLogins = user.failedLogins + 1;
        await db.user.update({
          where: { id: user.id },
          data:
            failedLogins >= MAX_FAILED
              ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) }
              : { failedLogins },
        });
        throw invalid();
      }
      if (user.failedLogins || user.lockedUntil) {
        await db.user.update({
          where: { id: user.id },
          data: { failedLogins: 0, lockedUntil: null },
        });
      }
      return issueSession(ctx, tenant.id, user.id);
    }),

  /** Single-use rotation. Presenting an already-used token revokes every session of that user. */
  refresh: publicProcedure
    .input(z.object({ refreshToken: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const tenantId = input.refreshToken.split(".")[0] ?? "";
      if (!z.uuid().safeParse(tenantId).success) throw invalid();
      const db = forTenant(ctx.db, tenantId);
      const row = await db.refreshToken.findUnique({
        where: { tokenHash: hashToken(input.refreshToken) },
      });
      if (!row) throw invalid();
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
        throw invalid();
      }
      return issueSession(ctx, tenantId, row.userId);
    }),

  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await forTenant(ctx.db, ctx.auth.tenantId).user.findUniqueOrThrow({
      where: { id: ctx.auth.userId },
    });
    return { id: user.id, email: user.email, tenantId: user.tenantId };
  }),
});
