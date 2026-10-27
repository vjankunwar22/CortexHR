import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { jwtVerify, SignJWT } from "jose";

const scrypt = promisify(scryptCb);

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${((await scrypt(password, salt, 64)) as Buffer).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const expected = Buffer.from(hash ?? "", "hex");
  const actual = (await scrypt(password, Buffer.from(salt ?? "", "hex"), 64)) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export type AuthClaims = { userId: string; tenantId: string };

const key = (secret: string) => new TextEncoder().encode(secret);

export const signAccessToken = (secret: string, c: AuthClaims) =>
  new SignJWT({ tid: c.tenantId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(c.userId)
    .setExpirationTime("15m")
    .sign(key(secret));

export async function verifyAccessToken(secret: string, token: string): Promise<AuthClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"] });
    return payload.sub && typeof payload.tid === "string"
      ? { userId: payload.sub, tenantId: payload.tid }
      : null;
  } catch {
    return null;
  }
}

/** Refresh token = `<tenantId>.<random>`; the tenant prefix lets us pick the RLS scope before lookup. */
export const newRefreshToken = (tenantId: string) =>
  `${tenantId}.${randomBytes(32).toString("base64url")}`;
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
