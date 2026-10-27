import { z } from "zod";

/** One validated env per app: fail fast at boot with every problem listed. */
export function parseEnv<T extends z.ZodRawShape>(shape: T, source = process.env) {
  const result = z.object(shape).safeParse(source);
  if (!result.success) {
    const issues = result.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("\n  ");
    throw new Error(`Invalid environment:\n  ${issues}`);
  }
  return result.data;
}
