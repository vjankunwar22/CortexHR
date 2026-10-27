import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { GetEmployeeService } from "../../../../../../services/employee/get-employee.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { IdInput } from "../schemas/employee.schema";

export const getEmployeeHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<IdInput>) => {
    return GetEmployeeService.execute({ ctx, input });
  },
);
