import { z } from "zod";
import { nameSchema } from "../../../../../../schemas/common.schema";

export const departmentSchema = z.object({
  name: nameSchema,
  parentId: z.uuid().nullable().optional(),
});

export const updateDepartmentSchema = z.object({ id: z.uuid(), data: departmentSchema.partial() });

export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;
