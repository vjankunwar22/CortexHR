import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { LoginService } from "../../../../../../services/auth/login.service";
import type { IHandlerPropsWithoutAuth } from "../../../../../../types/handler";
import type { LoginInput } from "../schemas/login.schema";

export const loginHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithoutAuth<LoginInput>) => {
    return LoginService.execute({ ctx, input });
  },
);
