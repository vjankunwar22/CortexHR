import { z } from "zod";
import { nameSchema } from "../../../../../../schemas/common.schema";

export const designationSchema = z.object({ name: nameSchema });
