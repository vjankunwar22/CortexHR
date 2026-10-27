import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { GetMeService } from "../../../../../../services/auth/get-me.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";

export const getMeHandler = tryCatchTrpc(async ({ ctx, input }: IHandlerPropsWithAuth<void>) => {
  return GetMeService.execute({ ctx, input });
});
