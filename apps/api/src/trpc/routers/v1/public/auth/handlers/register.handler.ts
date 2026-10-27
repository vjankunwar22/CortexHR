import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { RegisterService } from "../../../../../../services/auth/register.service";
import type { IHandlerPropsWithoutAuth } from "../../../../../../types/handler";
import type { RegisterInput } from "../schemas/register.schema";

export const registerHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithoutAuth<RegisterInput>) => {
    return RegisterService.execute({ ctx, input });
  },
);
