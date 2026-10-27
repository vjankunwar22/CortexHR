import type { z } from "zod";
import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { OrgCrudService } from "../../../../../../services/org/org-crud.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";

/** Handlers for one org entity; `S` is its create schema, used only to type list results. */
export function orgCrudHandlers<S extends z.ZodObject>(
  target: { key: string; entity: string },
  orderBy: object = { name: "asc" },
) {
  return {
    list: tryCatchTrpc(
      async ({ ctx }: IHandlerPropsWithAuth<void>) =>
        (await OrgCrudService.list(ctx, target, orderBy)) as (z.infer<S> & { id: string })[],
    ),
    create: tryCatchTrpc(async ({ ctx, input }: IHandlerPropsWithAuth<object>) =>
      OrgCrudService.create(ctx, target, input),
    ),
    update: tryCatchTrpc(
      async ({ ctx, input }: IHandlerPropsWithAuth<{ id: string; data: object }>) =>
        OrgCrudService.update(ctx, target, input.id, input.data),
    ),
    delete: tryCatchTrpc(async ({ ctx, input }: IHandlerPropsWithAuth<{ id: string }>) =>
      OrgCrudService.delete(ctx, target, input.id),
    ),
  };
}
