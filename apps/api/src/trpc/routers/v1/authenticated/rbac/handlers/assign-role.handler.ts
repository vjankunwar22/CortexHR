import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { AssignRoleService } from "../../../../../../services/rbac/assign-role.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { AssignRoleInput } from "../schemas/assign-role.schema";

export const assignRoleHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<AssignRoleInput>) => {
    return AssignRoleService.execute({ ctx, input });
  },
);
