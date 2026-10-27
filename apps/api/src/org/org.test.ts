import { forTenant, getDb } from "@repo/db";
import { describe, expect, it } from "vitest";
import { hashPassword } from "../auth/crypto";
import { env } from "../env";
import { createContextFactory } from "../trpc/context";
import { createCaller } from "../trpc/router";

const deps = { db: getDb(env.DATABASE_URL, "test"), jwtSecret: env.JWT_SECRET };
const call = async (token?: string) =>
  createCaller(
    await createContextFactory(deps)({
      req: { headers: token ? { authorization: `Bearer ${token}` } : {} },
    } as never),
  );

describe("org", () => {
  it("manages the department tree, guards cycles and duplicates, and enforces org:manage", async () => {
    const slug = `o-${Date.now()}`;
    const password = "correct-horse-battery";
    const admin = await call(
      (await (await call()).auth.register({ tenantName: "Acme", slug, email: "a@x.io", password }))
        .accessToken,
    );

    expect((await admin.org.company.list()).map(c => c.name)).toEqual(["Acme"]);

    const eng = await admin.org.department.create({ name: "Engineering" });
    const web = await admin.org.department.create({ name: "Web", parentId: eng.id });
    await expect(admin.org.department.create({ name: "Web" })).rejects.toThrow(
      "Department already exists",
    );
    // Engineering under its own child would loop
    await expect(
      admin.org.department.update({ id: eng.id, data: { parentId: web.id } }),
    ).rejects.toThrow("ancestor");
    // parent with children can't be deleted
    await expect(admin.org.department.delete({ id: eng.id })).rejects.toThrow("in use");
    await admin.org.department.delete({ id: web.id });

    await admin.org.grade.create({ name: "G2", level: 2 });
    await admin.org.grade.create({ name: "G1", level: 1 });
    expect((await admin.org.grade.list()).map(g => g.name)).toEqual(["G1", "G2"]);

    // an Employee can read org data but not change it
    const me = await admin.auth.me();
    const emp = await forTenant(deps.db, me.tenantId).user.create({
      data: { email: "e@x.io", passwordHash: await hashPassword(password) },
    });
    const roles = await admin.rbac.roles();
    await admin.rbac.assignRole({
      userId: emp.id,
      roleId: roles.find(r => r.name === "Employee")?.id ?? "",
    });
    const empApi = await call(
      (await (await call()).auth.login({ slug, email: "e@x.io", password })).accessToken,
    );
    expect(await empApi.org.department.list()).toHaveLength(1);
    await expect(empApi.org.department.create({ name: "Nope" })).rejects.toThrow(
      "Missing permission org:manage",
    );

    expect((await admin.audit.list({ limit: 200 })).map(a => a.action)).toContain(
      "department.deleted",
    );
  });
});
