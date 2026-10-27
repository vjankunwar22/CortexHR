import type { z } from "zod";
import { router } from "../../../../lib";
import { orgCrudHandlers } from "./handlers/org-crud.handler";
import { orgManageProcedure, orgReadProcedure } from "./procedure";
import { idSchema, updateSchema } from "./schemas/org-crud.schema";

/** list/create/update/delete router for one org entity. */
export function orgCrudRouter<S extends z.ZodObject>(
  schema: S,
  target: { key: string; entity: string },
  orderBy?: object,
) {
  const h = orgCrudHandlers<S>(target, orderBy);
  return router({
    list: orgReadProcedure.query(({ ctx }) => h.list({ ctx, input: undefined })),
    create: orgManageProcedure.input(schema).mutation(({ ctx, input }) => h.create({ ctx, input })),
    update: orgManageProcedure
      .input(updateSchema(schema))
      .mutation(({ ctx, input }) => h.update({ ctx, input })),
    delete: orgManageProcedure
      .input(idSchema)
      .mutation(({ ctx, input }) => h.delete({ ctx, input })),
  });
}
