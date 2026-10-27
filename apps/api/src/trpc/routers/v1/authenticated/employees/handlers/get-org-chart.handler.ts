import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { GetOrgChartService } from "../../../../../../services/employee/get-org-chart.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";

export const getOrgChartHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<void>) => {
    return GetOrgChartService.execute({ ctx, input });
  },
);
