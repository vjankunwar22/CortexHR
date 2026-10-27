import { router } from "../../../../lib";
import { protectedProcedure } from "../../../../procedures";
import { getMeHandler } from "./handlers/get-me.handler";
import { getMyPermissionsHandler } from "./handlers/get-my-permissions.handler";

export const commonRouter = router({
  me: protectedProcedure.query(({ ctx }) => getMeHandler({ ctx, input: undefined })),
  myPermissions: protectedProcedure.query(({ ctx }) =>
    getMyPermissionsHandler({ ctx, input: undefined }),
  ),
});
