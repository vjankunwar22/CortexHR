import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { CreateEmployeeService } from "../../../../../../services/employee/create-employee.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { CreateEmployeeInput } from "../schemas/employee.schema";

export const createEmployeeHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<CreateEmployeeInput>) => {
    return CreateEmployeeService.execute({ ctx, input });
  },
);
