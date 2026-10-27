import { tryCatchTrpc } from "../../../../../../lib/trycatch";
import type { IHandlerPropsWithoutAuth } from "../../../../../../types/handler";
import type { PingInput } from "../schemas/ping.schema";

export const pingHandler = tryCatchTrpc(
  async ({ ctx, input }: IHandlerPropsWithoutAuth<PingInput>) => ({
    message: `hello ${input?.name ?? "world"}`,
    requestId: ctx.requestId,
    serverTime: new Date(),
  }),
);
