import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { ChangeJobService } from "../../../../../../services/employee/change-job.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { ChangeJobInput } from "../schemas/employee.schema";

export const changeJobHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<ChangeJobInput>) => {
    return ChangeJobService.execute({ ctx, input });
  },
);
