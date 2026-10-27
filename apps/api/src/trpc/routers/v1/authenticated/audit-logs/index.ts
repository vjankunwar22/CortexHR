import { router } from "../../../../lib";
import { listAuditLogsHandler } from "./handlers/list-audit-logs.handler";
import { auditReadProcedure } from "./procedure";
import { listAuditLogsSchema } from "./schemas/list-audit-logs.schema";

export const auditLogsRouter = router({
  list: auditReadProcedure
    .input(listAuditLogsSchema)
    .query(({ ctx, input }) => listAuditLogsHandler({ ctx, input })),
});
