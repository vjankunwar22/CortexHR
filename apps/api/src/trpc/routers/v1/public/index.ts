import { router } from "../../../lib";
import { authRouter } from "./auth";
import { systemRouter } from "./system";

export const publicRouter = router({
  system: systemRouter,
  auth: authRouter,
});
