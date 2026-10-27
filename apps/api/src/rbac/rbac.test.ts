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

describe("rbac", () => {
  it("first user is Super Admin; a plain Employee is forbidden from managing roles", async () => {
    const slug = `r-${Date.now()}`;
    const admin = await (
      await call()
    ).auth.register({
      tenantName: "Acme",
      slug,
      email: "a@x.io",
      password: "correct-horse-battery",
    });
    const adminApi = await call(admin.accessToken);
    expect((await adminApi.rbac.myPermissions()).length).toBeGreaterThan(5);

    const roles = await adminApi.rbac.roles();
    expect(roles.map(r => r.name).sort()).toEqual([
      "Employee",
      "HR Admin",
      "Manager",
      "Super Admin",
    ]);

    // a second user (employee creation lands with the employee module, so insert directly)
    const me = await adminApi.auth.me();
    const db = forTenant(deps.db, me.tenantId);
    const emp = await db.user.create({
      data: { email: "e@x.io", passwordHash: await hashPassword("correct-horse-battery") },
    });
    const employeeRole = roles.find(r => r.name === "Employee");
    await adminApi.rbac.assignRole({ userId: emp.id, roleId: employeeRole?.id ?? "" });

    // the assignment was audited; Employee can't read the log, and the app role can't rewrite it
    expect((await adminApi.audit.list()).map(a => a.action)).toEqual([
      "role.assigned",
      "tenant.registered",
    ]);
    await expect(db.auditLog.updateMany({ data: { action: "x" } })).rejects.toThrow();

    const empSession = await (
      await call()
    ).auth.login({ slug, email: "e@x.io", password: "correct-horse-battery" });
    const empApi = await call(empSession.accessToken);
    expect(await empApi.rbac.myPermissions()).toContainEqual({
      permission: "employee:read",
      scope: "OWN",
    });
    await expect(empApi.audit.list()).rejects.toThrow("Missing permission audit:read");
    await expect(empApi.rbac.roles()).rejects.toThrow("Missing permission role:manage");
  });
});
