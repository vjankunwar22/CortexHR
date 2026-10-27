import { protectedProcedure } from "../../../../../procedures";

export const auditReadProcedure = protectedProcedure.meta({ permission: "audit:read" });
