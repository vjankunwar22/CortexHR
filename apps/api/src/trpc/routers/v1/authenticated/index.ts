import { router } from "../../../lib";
import { auditLogsRouter } from "./audit-logs";
import { commonRouter } from "./common";
import { orgStructureRouter } from "./org-structure";
import { rbacRouter } from "./rbac";

export const authenticatedRouter = router({
  common: commonRouter,
  rbac: rbacRouter,
  orgStructure: orgStructureRouter,
  auditLogs: auditLogsRouter,
});
