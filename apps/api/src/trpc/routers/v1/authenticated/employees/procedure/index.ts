import { protectedProcedure } from "../../../../../procedures";

export const employeeReadProcedure = protectedProcedure.meta({ permission: "employee:read" });
export const employeeWriteProcedure = protectedProcedure.meta({ permission: "employee:write" });
