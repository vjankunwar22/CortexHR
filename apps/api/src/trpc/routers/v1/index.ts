import { router } from "../../lib";
import { authenticatedRouter } from "./authenticated";
import { publicRouter } from "./public";

export const v1Router = router({
  public: publicRouter,
  authenticated: authenticatedRouter,
});
