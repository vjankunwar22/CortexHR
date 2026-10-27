import { protectedProcedure } from "../../../../../procedures";

export const orgReadProcedure = protectedProcedure.meta({ permission: "org:read" });
export const orgManageProcedure = protectedProcedure.meta({ permission: "org:manage" });
