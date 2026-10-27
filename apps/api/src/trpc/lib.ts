import { initTRPC } from "@trpc/server";
import superjson from "superjson";
import type { Context } from "./context";

/** `permission`: when set, protectedProcedure requires it and exposes the widest granted `ctx.scope`. */
export type Meta = { permission?: string };

export const t = initTRPC.context<Context>().meta<Meta>().create({ transformer: superjson });

export const router = t.router;
export const createCallerFactory = t.createCallerFactory;
