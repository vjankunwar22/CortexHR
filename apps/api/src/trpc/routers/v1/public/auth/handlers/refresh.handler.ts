import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { RefreshService } from "../../../../../../services/auth/refresh.service";
import type { IHandlerPropsWithoutAuth } from "../../../../../../types/handler";
import type { RefreshInput } from "../schemas/refresh.schema";

export const refreshHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithoutAuth<RefreshInput>) => {
    return RefreshService.execute({ ctx, input });
  },
);
