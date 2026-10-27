import { protectedProcedure } from "../../../../../procedures";

export const roleManageProcedure = protectedProcedure.meta({ permission: "role:manage" });
