import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { GetBankAccountService } from "../../../../../../services/employee/get-bank-account.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { IdInput } from "../schemas/employee.schema";

export const getBankAccountHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<IdInput>) => {
    return GetBankAccountService.execute({ ctx, input });
  },
);
