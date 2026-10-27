import { z } from "zod";
import { emailSchema, slugSchema } from "../../../../../../schemas/common.schema";

export const loginSchema = z.object({ slug: slugSchema, email: emailSchema, password: z.string() });

export type LoginInput = z.infer<typeof loginSchema>;
