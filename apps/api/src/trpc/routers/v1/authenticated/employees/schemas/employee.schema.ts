import { z } from "zod";
import { emailSchema, nameSchema } from "../../../../../../schemas/common.schema";

const date = z.iso.date();
const optionalId = z.uuid().nullable().optional();

const jobRefs = {
  companyId: optionalId,
  departmentId: optionalId,
  designationId: optionalId,
  gradeId: optionalId,
  locationId: optionalId,
  managerId: optionalId,
};

const profile = {
  employeeNo: z.string().trim().min(1).max(40),
  firstName: nameSchema,
  lastName: nameSchema,
  workEmail: emailSchema.nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  dateOfBirth: date.nullable().optional(),
  userId: z.uuid().nullable().optional(),
};

export const createEmployeeSchema = z.object({ ...profile, joinDate: date, ...jobRefs });
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = z.object({
  id: z.uuid(),
  data: z.object({ ...profile, status: z.enum(["ACTIVE", "ON_LEAVE", "TERMINATED"]) }).partial(),
});
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

export const changeJobSchema = z.object({ employeeId: z.uuid(), effectiveFrom: date, ...jobRefs });
export type ChangeJobInput = z.infer<typeof changeJobSchema>;

export const idSchema = z.object({ id: z.uuid() });
export type IdInput = z.infer<typeof idSchema>;

export const listEmployeesSchema = z
  .object({
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(20),
    search: z.string().trim().optional(),
    departmentId: z.uuid().optional(),
    managerId: z.uuid().optional(),
    status: z.enum(["ACTIVE", "ON_LEAVE", "TERMINATED"]).optional(),
  })
  .default({ page: 1, limit: 20 });
export type ListEmployeesInput = z.infer<typeof listEmployeesSchema>;
