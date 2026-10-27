import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { UpdateEmployeeService } from "../../../../../../services/employee/update-employee.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { UpdateEmployeeInput } from "../schemas/employee.schema";

export const updateEmployeeHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<UpdateEmployeeInput>) => {
    return UpdateEmployeeService.execute({ ctx, input });
  },
);
