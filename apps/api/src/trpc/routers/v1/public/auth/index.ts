import { router } from "../../../../lib";
import { publicProcedure } from "../../../../procedures";
import { loginHandler } from "./handlers/login.handler";
import { refreshHandler } from "./handlers/refresh.handler";
import { registerHandler } from "./handlers/register.handler";
import { loginSchema } from "./schemas/login.schema";
import { refreshSchema } from "./schemas/refresh.schema";
import { registerSchema } from "./schemas/register.schema";

export const authRouter = router({
  register: publicProcedure
    .input(registerSchema)
    .mutation(({ ctx, input }) => registerHandler({ ctx, input })),
  login: publicProcedure
    .input(loginSchema)
    .mutation(({ ctx, input }) => loginHandler({ ctx, input })),
  refresh: publicProcedure
    .input(refreshSchema)
    .mutation(({ ctx, input }) => refreshHandler({ ctx, input })),
});
