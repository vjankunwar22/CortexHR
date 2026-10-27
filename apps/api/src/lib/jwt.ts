import { jwtVerify, SignJWT } from "jose";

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
