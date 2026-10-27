import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { ListEmployeesService } from "../../../../../../services/employee/list-employees.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { ListEmployeesInput } from "../schemas/employee.schema";

export const listEmployeesHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<ListEmployeesInput>) => {
    return ListEmployeesService.execute({ ctx, input });
  },
);
