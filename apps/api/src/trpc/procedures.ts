import { initTRPC } from "@trpc/server";
import superjson from "superjson";
import type { Context } from "./context";

/** `permission` is enforced by protectedProcedure in Phase 1 (authorize()). */
export type Meta = { permission?: string };

const t = initTRPC.context<Context>().meta<Meta>().create({ transformer: superjson });

export const router = t.router;
export const publicProcedure = t.procedure;
