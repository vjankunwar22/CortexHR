import { z } from "zod";

export const listAuditLogsSchema = z
  .object({ limit: z.number().int().min(1).max(200).default(50) })
  .default({ limit: 50 });

export type ListAuditLogsInput = z.infer<typeof listAuditLogsSchema>;
