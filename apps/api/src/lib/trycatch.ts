import { TRPCError } from "@trpc/server";
import { logger } from "../logger";

/** Wrap a tRPC handler: TRPCErrors pass through, anything unexpected is logged and masked. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const tryCatchTrpc = <T, Args extends any[]>(
  fn: (...args: Args) => Promise<T>,
): ((...args: Args) => Promise<T>) => {
  return async (...args: Args): Promise<T> => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      logger.error({ err: error }, "unhandled error in tRPC handler");
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Internal server error" });
    }
  };
};
