import { z } from "zod";

export const slugSchema = z.string().regex(/^[a-z0-9-]{2,40}$/);
export const emailSchema = z.email().transform(e => e.toLowerCase());
export const passwordSchema = z.string().min(10).max(200);
export const nameSchema = z.string().trim().min(1).max(120);
