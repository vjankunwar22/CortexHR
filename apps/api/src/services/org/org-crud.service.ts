import { forTenant, withTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";

type Delegate = {
  findMany(a?: object): Promise<unknown[]>;
  create(a: { data: object }): Promise<{ id: string }>;
  update(a: { where: { id: string }; data: object }): Promise<{ id: string }>;
  delete(a: { where: { id: string } }): Promise<{ id: string }>;
};
const delegate = (client: unknown, key: string) =>
  (client as Record<string, Delegate>)[key] as Delegate;

type Ctx = IHandlerPropsWithAuth<unknown>["ctx"];
type Target = { key: string; entity: string };

/** Maps Prisma constraint errors to the matching tRPC error. */
export const mapDbError = (entity: string, e: unknown): never => {
  const code = (e as { code?: string }).code;
  if (code === "P2002")
    throw new TRPCError({ code: "CONFLICT", message: `${entity} already exists` });
  if (code === "P2003") throw new TRPCError({ code: "CONFLICT", message: `${entity} is in use` });
  if (code === "P2025") throw new TRPCError({ code: "NOT_FOUND" });
  throw e;
};

/** Org entities are plain tenant-scoped records, so one service covers list/create/update/delete + audit. */
export class OrgCrudService {
  public static list(ctx: Ctx, { key }: Target, orderBy: object) {
    return delegate(forTenant(ctx.db, ctx.auth.tenantId), key).findMany({ orderBy });
  }

  public static async create(ctx: Ctx, { key, entity }: Target, data: object) {
    try {
      return await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
        const row = await delegate(tx, key).create({ data });
        await audit(tx, ctx, { action: `${key}.created`, entity, entityId: row.id, meta: data });
        return row;
      });
    } catch (e) {
      return mapDbError(entity, e);
    }
  }

  public static async update(ctx: Ctx, { key, entity }: Target, id: string, data: object) {
    try {
      return await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
        const row = await delegate(tx, key).update({ where: { id }, data });
        await audit(tx, ctx, { action: `${key}.updated`, entity, entityId: row.id, meta: data });
        return row;
      });
    } catch (e) {
      return mapDbError(entity, e);
    }
  }

  public static async delete(ctx: Ctx, { key, entity }: Target, id: string) {
    try {
      await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
        await delegate(tx, key).delete({ where: { id } });
        await audit(tx, ctx, { action: `${key}.deleted`, entity, entityId: id });
      });
    } catch (e) {
      return mapDbError(entity, e);
    }
  }
}
