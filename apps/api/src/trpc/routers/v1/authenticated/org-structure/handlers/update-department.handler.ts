import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { UpdateDepartmentService } from "../../../../../../services/org/update-department.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { UpdateDepartmentInput } from "../schemas/department.schema";

export const updateDepartmentHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<UpdateDepartmentInput>) => {
    return UpdateDepartmentService.execute({ ctx, input });
  },
);
