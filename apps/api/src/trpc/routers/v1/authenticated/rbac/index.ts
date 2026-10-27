import { router } from "../../../../lib";
import { assignRoleHandler } from "./handlers/assign-role.handler";
import { listRolesHandler } from "./handlers/list-roles.handler";
import { roleManageProcedure } from "./procedure";
import { assignRoleSchema } from "./schemas/assign-role.schema";

export const rbacRouter = router({
  roles: roleManageProcedure.query(({ ctx }) => listRolesHandler({ ctx, input: undefined })),
  assignRole: roleManageProcedure
    .input(assignRoleSchema)
    .mutation(({ ctx, input }) => assignRoleHandler({ ctx, input })),
});
