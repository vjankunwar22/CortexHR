import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { UpsertBankAccountService } from "../../../../../../services/employee/upsert-bank-account.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";
import type { BankAccountInput } from "../schemas/contact.schema";

export const upsertBankAccountHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<BankAccountInput>) => {
    return UpsertBankAccountService.execute({ ctx, input });
  },
);
