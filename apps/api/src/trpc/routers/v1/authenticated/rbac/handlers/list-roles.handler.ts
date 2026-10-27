import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { ListRolesService } from "../../../../../../services/rbac/list-roles.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";

export const listRolesHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<void>) => {
    return ListRolesService.execute({ ctx, input });
  },
);
