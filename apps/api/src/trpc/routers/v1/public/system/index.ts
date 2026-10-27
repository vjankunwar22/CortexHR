import { router } from "../../../../lib";
import { publicProcedure } from "../../../../procedures";
import { pingHandler } from "./handlers/ping.handler";
import { pingSchema } from "./schemas/ping.schema";

export const systemRouter = router({
  ping: publicProcedure.input(pingSchema).query(({ ctx, input }) => pingHandler({ ctx, input })),
});
