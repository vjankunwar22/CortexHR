import { describe, expect, it } from "vitest";
import { call } from "../../../../test-utils";

const slug = `t-${Date.now()}`;
const creds = { slug, email: "boss@x.io", password: "correct-horse-battery" };

describe("auth", () => {
  it("registers, resolves me, rotates refresh tokens, detects reuse, and locks out", async () => {
    const anon = await call();
    const s1 = await anon.public.auth.register({ tenantName: "Acme", ...creds });
    const authed = await call(s1.accessToken);
    expect((await authed.authenticated.common.me()).email).toBe(creds.email);
    await expect(anon.authenticated.common.me()).rejects.toThrow("UNAUTHORIZED");

    const s2 = await anon.public.auth.refresh({ refreshToken: s1.refreshToken });
    // reusing the rotated token fails and revokes the whole family, including s2
    await expect(anon.public.auth.refresh({ refreshToken: s1.refreshToken })).rejects.toThrow(
      "Invalid credentials",
    );
    await expect(anon.public.auth.refresh({ refreshToken: s2.refreshToken })).rejects.toThrow(
      "Invalid credentials",
    );

    await expect(anon.public.auth.register({ tenantName: "Acme", ...creds })).rejects.toThrow(
      "Slug already taken",
    );

    for (let i = 0; i < 5; i++) {
      await expect(
        anon.public.auth.login({ ...creds, password: "wrong-wrong-wrong" }),
      ).rejects.toThrow("Invalid credentials");
    }
    // locked: even the right password is refused
    await expect(anon.public.auth.login(creds)).rejects.toThrow("Invalid credentials");
  });
});
