import { createCallerFactory, router } from "../lib";
import { v1Router } from "./v1";

export const appRouter = router({ v1: v1Router });

export const createCaller = createCallerFactory(appRouter);
export type AppRouter = typeof appRouter;
