import { z } from "zod";
import { nameSchema } from "../../../../../../schemas/common.schema";

export const companySchema = z.object({
  name: nameSchema,
  country: z.string().length(2),
  currency: z.string().length(3),
  timezone: z.string().min(1),
});
