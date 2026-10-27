import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { ImportEmployeesService } from "../../../../../../services/employee/import-employees.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { ImportEmployeesInput } from "../schemas/import.schema";

export const importEmployeesHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<ImportEmployeesInput>) => {
    return ImportEmployeesService.execute({ ctx, input });
  },
);
