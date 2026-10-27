import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { ListAuditLogsService } from "../../../../../../services/audit-logs/list-audit-logs.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { ListAuditLogsInput } from "../schemas/list-audit-logs.schema";

export const listAuditLogsHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<ListAuditLogsInput>) => {
    return ListAuditLogsService.execute({ ctx, input });
  },
);
