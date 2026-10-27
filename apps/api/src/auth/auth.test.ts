import { getDb } from "@repo/db";
import { describe, expect, it } from "vitest";
import { env } from "../env";
import { createContextFactory } from "../trpc/context";
import { createCaller } from "../trpc/router";

// Integration test: real Postgres (as the RLS-bound app role), real context parsing.
const deps = { db: getDb(env.DATABASE_URL, "test"), jwtSecret: env.JWT_SECRET };
const ctxFor = (token?: string) =>
  createContextFactory(deps)({
    req: { headers: token ? { authorization: `Bearer ${token}` } : {} },
  } as never);
const call = async (token?: string) => createCaller(await ctxFor(token));

const slug = `t-${Date.now()}`;
const creds = { slug, email: "boss@x.io", password: "correct-horse-battery" };

describe("auth", () => {
  it("registers, resolves me, rotates refresh tokens, detects reuse, and locks out", async () => {
    const s1 = await (await call()).auth.register({ tenantName: "Acme", ...creds });
    expect((await (await call(s1.accessToken)).auth.me()).email).toBe(creds.email);
    await expect((await call()).auth.me()).rejects.toThrow("UNAUTHORIZED");

    const s2 = await (await call()).auth.refresh({ refreshToken: s1.refreshToken });
    // reusing the rotated token fails and revokes the whole family, including s2
    await expect((await call()).auth.refresh({ refreshToken: s1.refreshToken })).rejects.toThrow(
      "Invalid credentials",
    );
    await expect((await call()).auth.refresh({ refreshToken: s2.refreshToken })).rejects.toThrow(
      "Invalid credentials",
    );

    await expect((await call()).auth.register({ tenantName: "Acme", ...creds })).rejects.toThrow(
      "Slug already taken",
    );

    for (let i = 0; i < 5; i++) {
      await expect(
        (await call()).auth.login({ ...creds, password: "wrong-wrong-wrong" }),
      ).rejects.toThrow("Invalid credentials");
    }
    // locked: even the right password is refused
    await expect((await call()).auth.login(creds)).rejects.toThrow("Invalid credentials");
  });
});
