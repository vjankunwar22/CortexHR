import { z } from "zod";

export const MAX_IMPORT_ROWS = 2000;

export const importEmployeesSchema = z.object({
  csv: z.string().min(1).max(2_000_000),
  /** Validate and report without writing anything. */
  dryRun: z.boolean().default(false),
});
export type ImportEmployeesInput = z.infer<typeof importEmployeesSchema>;

/** One CSV row. Org references are by *name*, the manager by employee number. */
export const importRowSchema = z.object({
  employeeNo: z.string().min(1).max(40),
  firstName: z.string().min(1).max(120),
  lastName: z.string().min(1).max(120),
  workEmail: z.email().or(z.literal("")),
  phone: z.string().max(40),
  dateOfBirth: z.iso.date().or(z.literal("")),
  joinDate: z.iso.date(),
  company: z.string(),
  department: z.string(),
  designation: z.string(),
  grade: z.string(),
  location: z.string(),
  managerEmployeeNo: z.string(),
});
