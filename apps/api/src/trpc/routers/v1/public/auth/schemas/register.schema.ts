import { z } from "zod";
import { emailSchema, passwordSchema, slugSchema } from "../../../../../../schemas/common.schema";

export const registerSchema = z.object({
  tenantName: z.string().min(2),
  slug: slugSchema,
  email: emailSchema,
  password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
