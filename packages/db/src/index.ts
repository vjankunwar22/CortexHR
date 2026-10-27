import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

export { PrismaClient } from "./generated/prisma/client";

export function getDb(connectionString: string, nodeEnv = process.env.NODE_ENV) {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: nodeEnv === "development" ? ["warn", "error"] : ["error"],
  });
}
