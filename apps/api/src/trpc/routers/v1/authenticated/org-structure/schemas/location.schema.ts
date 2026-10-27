import { z } from "zod";
import { nameSchema } from "../../../../../../schemas/common.schema";

export const locationSchema = z.object({
  name: nameSchema,
  city: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
});
