import { z } from "zod";

export const emergencyContactSchema = z.object({
  employeeId: z.uuid(),
  name: z.string().trim().min(1).max(120),
  relationship: z.string().trim().min(1).max(60),
  phone: z.string().trim().min(3).max(40),
});
export type EmergencyContactInput = z.infer<typeof emergencyContactSchema>;

export const removeEmergencyContactSchema = z.object({ id: z.uuid() });
export type RemoveEmergencyContactInput = z.infer<typeof removeEmergencyContactSchema>;

export const bankAccountSchema = z.object({
  employeeId: z.uuid(),
  bankName: z.string().trim().min(1).max(120),
  accountName: z.string().trim().min(1).max(120),
  accountNumber: z.string().trim().min(4).max(40),
  branchCode: z.string().trim().max(40).nullable().optional(),
});
export type BankAccountInput = z.infer<typeof bankAccountSchema>;
