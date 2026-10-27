import { z } from "zod";

export const idSchema = z.object({ id: z.uuid() });

/** `{ id, data }` update input for an entity whose create schema is `schema`. */
export const updateSchema = <S extends z.ZodObject>(schema: S) =>
  z.object({ id: z.uuid(), data: schema.partial() });
