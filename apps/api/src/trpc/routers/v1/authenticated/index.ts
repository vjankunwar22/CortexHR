import { router } from "../../../lib";
import { auditLogsRouter } from "./audit-logs";
import { commonRouter } from "./common";
import { employeesRouter } from "./employees";
import { orgStructureRouter } from "./org-structure";
import { rbacRouter } from "./rbac";

export const authenticatedRouter = router({
  common: commonRouter,
  rbac: rbacRouter,
  orgStructure: orgStructureRouter,
  employees: employeesRouter,
  auditLogs: auditLogsRouter,
});
