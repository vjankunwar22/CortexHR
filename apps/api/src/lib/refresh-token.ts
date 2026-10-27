import { createHash, randomBytes } from "node:crypto";

/** Refresh token = `<tenantId>.<random>`; the tenant prefix lets us pick the RLS scope before lookup. */
export const newRefreshToken = (tenantId: string) =>
  `${tenantId}.${randomBytes(32).toString("base64url")}`;
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
