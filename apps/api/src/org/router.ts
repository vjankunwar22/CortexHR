import { forTenant, withTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { audit } from "../audit";
import { protectedProcedure, router } from "../trpc/procedures";

type Delegate = {
  findMany(a?: object): Promise<unknown[]>;
  create(a: { data: object }): Promise<{ id: string }>;
  update(a: { where: { id: string }; data: object }): Promise<{ id: string }>;
  delete(a: { where: { id: string } }): Promise<{ id: string }>;
};
const delegate = (client: unknown, key: string) =>
  (client as Record<string, Delegate>)[key] as Delegate;

const name = z.string().trim().min(1).max(120);

/** Org entities are plain tenant-scoped records, so one factory gives list/create/update/delete + audit. */
function crud<S extends z.ZodObject>(
  key: string,
  entity: string,
  schema: S,
  orderBy: object = { name: "asc" },
) {
  const mutate = async <T>(fn: () => Promise<T>) => {
    try {
      return await fn();
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "P2002")
        throw new TRPCError({ code: "CONFLICT", message: `${entity} already exists` });
      if (code === "P2003")
        throw new TRPCError({ code: "CONFLICT", message: `${entity} is in use` });
      if (code === "P2025") throw new TRPCError({ code: "NOT_FOUND" });
      throw e;
    }
  };
  return {
    list: protectedProcedure
      .meta({ permission: "org:read" })
      .query(
        ({ ctx }) =>
          delegate(forTenant(ctx.db, ctx.auth.tenantId), key).findMany({ orderBy }) as Promise<
            (z.infer<S> & { id: string })[]
          >,
      ),
    create: protectedProcedure
      .meta({ permission: "org:manage" })
      .input(schema)
      .mutation(({ ctx, input }) =>
        mutate(() =>
          withTenant(ctx.db, ctx.auth.tenantId, async tx => {
            const row = await delegate(tx, key).create({ data: input });
            await audit(tx, ctx, {
              action: `${key}.created`,
              entity,
              entityId: row.id,
              meta: input,
            });
            return row;
          }),
        ),
      ),
    update: protectedProcedure
      .meta({ permission: "org:manage" })
      .input(z.object({ id: z.uuid(), data: schema.partial() }))
      .mutation(({ ctx, input }) =>
        mutate(() =>
          withTenant(ctx.db, ctx.auth.tenantId, async tx => {
            const row = await delegate(tx, key).update({
              where: { id: input.id },
              data: input.data,
            });
            await audit(tx, ctx, {
              action: `${key}.updated`,
              entity,
              entityId: row.id,
              meta: input.data,
            });
            return row;
          }),
        ),
      ),
    delete: protectedProcedure
      .meta({ permission: "org:manage" })
      .input(z.object({ id: z.uuid() }))
      .mutation(({ ctx, input }) =>
        mutate(() =>
          withTenant(ctx.db, ctx.auth.tenantId, async tx => {
            await delegate(tx, key).delete({ where: { id: input.id } });
            await audit(tx, ctx, { action: `${key}.deleted`, entity, entityId: input.id });
          }),
        ),
      ),
  };
}

const department = crud(
  "department",
  "Department",
  z.object({ name, parentId: z.uuid().nullable().optional() }),
);

export const orgRouter = router({
  company: crud(
    "company",
    "Company",
    z.object({
      name,
      country: z.string().length(2),
      currency: z.string().length(3),
      timezone: z.string().min(1),
    }),
  ),
  location: crud(
    "location",
    "Location",
    z.object({
      name,
      city: z.string().nullable().optional(),
      country: z.string().nullable().optional(),
    }),
  ),
  designation: crud("designation", "Designation", z.object({ name })),
  grade: crud("grade", "Grade", z.object({ name, level: z.number().int().min(0) }), {
    level: "asc",
  }),
  department: router({
    ...department,
    // Reparenting must not create a cycle: walk up from the new parent looking for the node itself.
    update: protectedProcedure
      .meta({ permission: "org:manage" })
      .input(
        z.object({
          id: z.uuid(),
          data: z.object({ name: name.optional(), parentId: z.uuid().nullable().optional() }),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const { id, data } = input;
        return withTenant(ctx.db, ctx.auth.tenantId, async tx => {
          for (let p = data.parentId; p;) {
            if (p === id)
              throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Department cannot be its own ancestor",
              });
            p = (await tx.department.findUnique({ where: { id: p } }))?.parentId;
          }
          const row = await tx.department
            .update({ where: { id }, data })
            .catch((e: { code?: string }) => {
              throw e.code === "P2025" ? new TRPCError({ code: "NOT_FOUND" }) : e;
            });
          await audit(tx, ctx, {
            action: "department.updated",
            entity: "Department",
            entityId: id,
            meta: data,
          });
          return row;
        });
      }),
  }),
});
