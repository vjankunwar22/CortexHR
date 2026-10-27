import { z } from "zod";
import { nameSchema } from "../../../../../../schemas/common.schema";

export const gradeSchema = z.object({ name: nameSchema, level: z.number().int().min(0) });
