import { z } from "zod";

export const refreshSchema = z.object({ refreshToken: z.string() });

export type RefreshInput = z.infer<typeof refreshSchema>;
