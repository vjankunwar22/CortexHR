import { z } from "zod";

export const pingSchema = z.object({ name: z.string().default("world") }).optional();

export type PingInput = z.infer<typeof pingSchema>;
