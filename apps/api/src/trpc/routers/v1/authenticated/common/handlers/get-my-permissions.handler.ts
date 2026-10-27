import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import { GetMyPermissionsService } from "../../../../../../services/rbac/get-my-permissions.service";
import type { IHandlerPropsWithAuth } from "../../../../../../types/handler";

export const getMyPermissionsHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithAuth<void>) => {
    return GetMyPermissionsService.execute({ ctx, input });
  },
);
